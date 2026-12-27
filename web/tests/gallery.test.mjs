import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { realpath,stat } from 'node:fs/promises'
import { screens,settle,withBrowser } from '../research/browser.mjs'
import { textIntersections } from '../research/text-intersection.mjs'
import { layout } from '../research/signals.mjs'

const web=fileURLToPath(new URL('../',import.meta.url))
const gallery=new URL('../gallery/index.html',import.meta.url)
const devices=[['desktop',1440,900],['mobile',390,844]]
const tasks=[
  ['cinema','0001',1],['print','0001',1],['journal','0002',2],['stock','0002',2]
]

async function checkLinks(page) {
  for(const href of await page.locator('a[href]').evaluateAll(links=>links.map(a=>a.href))){
    const filename=fileURLToPath(new URL(href))
    assert.ok(filename.startsWith(web),href)
    assert.equal(await realpath(filename),filename)
    assert.ok((await stat(filename)).isFile())
  }
}

async function loaded(page){
  await page.locator('iframe').waitFor({state:'visible'})
  const expected=await page.locator('#open').evaluate(a=>a.href)
  const preview=await page.locator('iframe').elementHandle().then(el=>el.contentFrame())
  await preview.waitForURL(expected)
  await preview.waitForLoadState()
  await settle(preview)
  return preview
}

async function launch(page){
  const open=page.waitForEvent('popup')
  await page.locator('#open').click()
  const real=await open
  await real.waitForLoadState()
  assert.equal(real.url(),await page.locator('#open').evaluate(link=>link.href))
  assert.ok(await real.title())
  return real
}

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' gallery, previews and original launches',async()=>{
    await withBrowser(engine,async browser=>{
      for(const viewport of screens){
        const context=await browser.newContext({viewport,reducedMotion:'reduce',locale:'ko-KR'})
        const faults=[]
        try {
          const page=await context.newPage()
          page.setDefaultTimeout(5000)
          context.on('weberror',error=>faults.push(error.error().message))
          context.on('request',request=>{
            if(!/^(?:file|data|about):/.test(request.url())) faults.push(request.url())
          })
          await page.goto(gallery.href)
          const method=page.locator('#about')
          await method.press('Enter')
          await page.getByRole('dialog').waitFor()
          await page.keyboard.press('Escape')
          assert.ok(await method.evaluate(node=>node===document.activeElement))
          assert.deepEqual(await page.locator('#cases button').evaluateAll(rows=>rows.map(b=>b.dataset.id)),tasks.map(t=>t[0]))
          for (const [key,id,repeats] of tasks) {
            const row=page.locator('[data-id="'+key+'"]')
            await row.click()
            assert.equal(await row.getAttribute('aria-pressed'),'true')
            assert.equal(await page.locator('#round').isVisible(),repeats>1)
            assert.equal(await page.locator('#start').isVisible(),key==='journal')
            const editions=await page.locator('#editions button:visible').all()
            assert.equal(editions.length,repeats>1?3:2)
            const paths=new Set()
            for(let n=1;n<=repeats;n++){
              if(repeats>1)await page.locator('#round').selectOption(String(n))
              for(const button of editions){
                await button.click()
                assert.equal(await button.getAttribute('aria-pressed'),'true')
                assert.equal(await page.locator('#editions button[aria-pressed=true]').count(),1)
                const version=await button.getAttribute('value')
                const stem=version==='2'?'frozen/brief/'+key:
                  (version==='1'?'after':'before')+'/out/'+key+(repeats>1?n:'')
                const address=new URL('../runs/'+id+'/'+stem+'/index.html',gallery).href
                assert.equal(await page.locator('#open').evaluate(link=>link.href),address)
                paths.add(address)
                await checkLinks(page)
                for(const [device,w,h] of devices){
                  await page.locator('#'+device).click()
                  const preview=await loaded(page)
                  assert.deepEqual(await preview.evaluate(()=>[innerWidth,innerHeight]),[w,h])
                  assert.equal((await layout(page)).overflow,0)
                  assert.equal(await page.locator('#devices button[aria-pressed=true]').count(),1)
                  const frame=await page.locator('iframe').boundingBox()
                  assert.ok(frame.width>220 && frame.x+frame.width<=viewport.width+0.1)
                }
                // Exercise both local W2 products in a regular tab, beyond the inert preview.
                if(viewport.width===390){
                  const real=await launch(page)
                  if(key==='journal'){
                    await real.getByRole('link',{name:/기록 목록/}).first().click()
                    if(version!=='2'){
                      await real.getByRole('button',{name:/미리보기.*034|034.*미리보기/}).click()
                      await real.getByRole('dialog').waitFor()
                      await real.keyboard.press('Escape')
                      await real.getByRole('dialog').waitFor({state:'hidden'})
                    }
                  }
                  if(key==='stock'){
                    await real.getByRole('searchbox').fill('cotton')
                    assert.equal(await real.locator('#results .roll-id').count(),7)
                    if(version!=='2'){
                      await real.getByRole('button',{name:/Add all (?:\d+ )?available/i}).click()
                      await real.getByRole('button',{name:/^Pull list|^View pull list|^Open pull list/i}).first().click()
                      assert.match(await real.getByRole('dialog').innerText(),/68\.1\s*m/)
                    }
                  }
                  await real.close()
                }
              }
            }
            assert.equal(paths.size,repeats*2+(repeats>1?1:0))
          }
          assert.deepEqual(faults,[])
        } finally { await context.close() }
      }
    })
  })
  test(engine+' gallery can resize repeatedly without a resize feedback loop',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:screens[1],locale:'ko-KR'})
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      // Resize notifications can be reported to the window without a Playwright pageerror.
      await page.addInitScript(()=>{
        window.resizeWarnings=[]
        window.addEventListener('error',event=>{
          if(event.message?.includes('ResizeObserver'))window.resizeWarnings.push(event.message)
        })
      })
      await page.goto(gallery.href)
      for(const id of ['cinema','journal','stock']){
        await page.locator('[data-id="'+id+'"]').click()
        await loaded(page)
        for(const width of [320,1440,390,768,1024,380,760,761,390,521,519,964,1280,980,982,850,411]){
          await page.setViewportSize({width,height:740})
          await settle(page)
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())))
          const geometry=await page.evaluate(()=>{
            const board=document.querySelector('#stage')
            const frame=document.querySelector('iframe').getBoundingClientRect()
            const expected=Math.min(board.clientWidth/390,innerWidth<=760?1:680/844)
            return [frame.width,frame.height,expected]
          })
          const [w,h,k]=geometry
          assert.ok(Math.abs(w-390*k)<1 && Math.abs(h-844*k)<1,
            engine+' '+id+' '+width+' '+JSON.stringify(geometry))
        }
      }
      assert.deepEqual(await page.evaluate(()=>window.resizeWarnings),[])
      assert.deepEqual(errors,[])
      await page.close()
    })
  })
  test(engine+' titles leave room for the launch link when text grows',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:screens[3],reducedMotion:'reduce',locale:'ko-KR'})
      await page.goto(gallery.href)
      for(const [key] of tasks){
        await page.locator('[data-id="'+key+'"]').click()
        for(const factor of [1.25,1.5,2]){
          // Stress explicit font sizes. This does not emulate a device's text settings.
          const targets=page.locator('#name,#open,#purpose,#editions button:visible,#decision-title,#decision,#caption,#device-note')
          await targets.evaluateAll((nodes,scale)=>{
            const initial=nodes.map(el=>parseFloat(getComputedStyle(el).fontSize))
            nodes.forEach((el,i)=>el.style.fontSize=initial[i]*scale+'px')
          },factor)
          await settle(page)
          const trace=await textIntersections(targets)
          assert.equal(trace.blocks,key==='cinema'||key==='print'?9:10)
          assert.equal(trace.withText,trace.blocks)
          assert.deepEqual(trace.pairs,[],key+' '+factor+' '+JSON.stringify(trace))
          assert.equal((await layout(page)).overflow,0,key+' '+factor)
          const separate=await page.evaluate(()=>{
            const a=document.querySelector('#name').getBoundingClientRect()
            const b=document.querySelector('#open').getBoundingClientRect()
            return a.bottom<=b.top||a.right<=b.left
          })
          assert.ok(separate,key+' '+factor)
          await targets.evaluateAll(nodes=>nodes.forEach(el=>el.style.removeProperty('font-size')))
        }
      }
      await page.close()
    })
  })
  test(engine+' journal list preview stays in view without taking focus',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:screens[1],reducedMotion:'reduce'})
      page.setDefaultTimeout(5000)
      await page.goto(gallery.href)
      await page.locator('[data-id="journal"]').click()
      const scene=page.locator('#start')
      await scene.focus()
      const y=await page.evaluate(()=>scrollY)
      await scene.selectOption({label:'기록 목록'})
      await loaded(page)
      assert.ok(await scene.evaluate(s=>document.activeElement===s))
      assert.equal(await page.evaluate(()=>scrollY),y)
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(()=>document.activeElement.parentElement.id),'editions')
      for(const version of ['2','0','1']){
        const button=page.locator('#editions [value="'+version+'"]')
        await button.press('Enter')
        await loaded(page)
        assert.ok(await button.evaluate(el=>el===document.activeElement))
        for(const [device] of devices){
          const control=page.locator('#'+device)
          await control.press('Enter')
          const frame=await loaded(page)
          assert.ok(await control.evaluate(el=>el===document.activeElement))
          assert.equal(await page.evaluate(()=>scrollY),y)
          assert.ok(frame.url().endsWith('#index-037'))
          const first=await frame.locator('.index li').first().boundingBox()
          const last=await frame.locator('.index li').last().boundingBox()
          const box=await page.locator('iframe').boundingBox()
          assert.ok(first.y>=box.y-1 && last.y+last.height<=box.y+box.height+1,JSON.stringify({engine,version,device,first,last,box}))
        }
      }
      await page.evaluate(()=>{
        const picker=document.querySelector('#round')
        picker.value='2'
        picker.dispatchEvent(new Event('change'))
        document.querySelector('#about').focus()
      })
      await loaded(page)
      assert.equal(await page.evaluate(()=>document.activeElement.id),'about')
      const real=await launch(page)
      assert.ok(real.url().endsWith('journal2/index.html#index-037'))
      await real.close()
      await page.locator('[data-id="cinema"]').click()
      assert.ok((await loaded(page)).url().endsWith('cinema/index.html'))
      await page.close()
    })
  })
}
