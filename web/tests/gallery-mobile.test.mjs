import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser, settle } from '../research/browser.mjs'

const home=new URL('../gallery/index.html',import.meta.url)
async function current(page,key,index,site){
  const path=new URL('../runs/'+site+'/index.html',home).href
  assert.equal(await page.locator('#case-count').textContent(),index+' / 8')
  assert.equal(await page.locator('#cases [aria-pressed="true"]').getAttribute('data-id'),key)
  assert.equal(await page.locator('#open').evaluate(el=>el.href),path)
  assert.ok((await page.locator('#case-notice').innerText()).includes(await page.locator('#name').innerText()))
  const frame=await (await page.locator('iframe').elementHandle()).contentFrame()
  await frame.waitForURL(path)
  await settle(frame)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
}
for(const engine of ['chromium','firefox','webkit']){
  test(engine+' small catalogue, keyboard return, wrap and always visible wide list',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:320,height:640},reducedMotion:'reduce',locale:'ko-KR'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(5000)
      await page.goto(home.href+'?case=objects&round=2')
      const menu=page.getByRole('button',{name:/실험 목록/})
      const list=page.locator('#cases')
      const entry=key=>page.locator('[data-id="'+key+'"]')
      const focused=locator=>locator.evaluate(el=>document.activeElement===el)
      await current(page,'objects',8,'0004/after/out/objects2')
      assert.equal(await list.isVisible(),false)
      const visible=await page.locator('#viewport').evaluate(el=>innerHeight-el.getBoundingClientRect().top)
      assert.ok(visible>=150,engine+' preview height '+visible)
      await menu.press('Enter')
      assert.equal(await menu.getAttribute('aria-expanded'),'true')
      assert.equal(await page.locator('#cases button:visible').count(),8)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
      await entry('objects').press('Escape')
      assert.equal(await menu.getAttribute('aria-expanded'),'false')
      assert.ok(await focused(menu))
      await page.getByRole('button',{name:/다음 실험.*파랑극장/}).press('Enter')
      await current(page,'cinema',1,'0001/after/out/cinema')
      await page.getByRole('button',{name:/이전 실험.*Saturday/}).press('Enter')
      await current(page,'objects',8,'0004/after/out/objects2')
      await menu.press('Enter')
      await entry('story').press('Enter')
      await current(page,'story',7,'0004/after/out/story2')
      assert.ok(await focused(menu))
      await page.setViewportSize({width:761,height:860})
      await list.waitFor({state:'visible'})
      await current(page,'story',7,'0004/after/out/story2')
      await entry('fair').focus()
      await page.setViewportSize({width:760,height:860})
      await menu.waitFor()
      await settle(page)
      assert.equal(await menu.getAttribute('aria-expanded'),'true')
      assert.ok(await focused(entry('fair')))
      await page.keyboard.press('Enter')
      await current(page,'fair',6,'0003/after/out/fair2')
      assert.equal(await list.isVisible(),false)
      assert.deepEqual(errors,[])
      await page.close()
    })
  })
  test(engine+' rapid preview changes keep the final setting and avoid redundant history writes',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.addInitScript(()=>{
        const replace=history.replaceState.bind(history)
        window.calls=[]
        history.replaceState=(...args)=>{
          window.calls.push(performance.now())
          return replace(...args)
        }
      })
      await page.goto(home.href+'?case=objects&round=2')
      const switchDevices=()=>page.evaluate(()=>{
        const desktop=document.querySelector('#desktop')
        const mobile=document.querySelector('#mobile')
        for(let i=0;i<135;i++)(i%2?mobile:desktop).click()
      })
      await switchDevices()
      await page.waitForFunction(()=>history.state?.gallery?.device==='desktop',null,{timeout:5000})
      assert.ok(await page.evaluate(()=>window.calls.length>0&&window.calls.length<40))
      const count=await page.evaluate(()=>window.calls.length)
      await page.evaluate(()=>{for(let i=0;i<120;i++)document.querySelector('#desktop').click()})
      assert.equal(await page.evaluate(()=>window.calls.length),count)
      await page.locator('#mobile').click()
      await switchDevices()
      await page.locator('#mobile').click()
      await page.goto('about:blank')
      await page.goBack()
      await current(page,'objects',8,'0004/after/out/objects2')
      assert.equal(await page.locator('#devices [aria-pressed="true"]').getAttribute('id'),'mobile')
      assert.equal(await page.locator('iframe').getAttribute('width'),'390')
      assert.deepEqual(errors,[])
      await page.close()
    })
  })
}
