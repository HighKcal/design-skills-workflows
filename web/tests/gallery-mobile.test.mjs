import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser, settle } from '../research/browser.mjs'

const home=new URL('../gallery/index.html',import.meta.url)
const routes=[
  ['cinema','파랑극장','0001/after/out/cinema'],
  ['print','두겹인쇄소','0001/after/out/print'],
  ['journal','사잇길','0002/after/out/journal2'],
  ['stock','Boltroom','0002/after/out/stock2'],
  ['theatre','토요일의 서랍','0003/after/out/theatre2'],
  ['fair','Little Fold','0003/after/out/fair2'],
  ['story','손가락으로 걷는 저녁','0004/after/out/story2'],
  ['objects','Saturday paper cuts','0004/after/out/objects2'],
  ['x','헤엄집','0005/after/out/x2'],
  ['y','Hushwell Cases','0005/after/out/y2'],
  ['festival','빨랫줄 바다','0006/after/out/x2'],
  ['fenloop','Fenloop','0006/after/out/y2'],
  ['bags','들참','0007/after/out/x2'],
  ['booths','Heel Tap','0007/after/out/y2']
]
async function current(page,key){
  const i=routes.findIndex(route=>route[0]===key)
  const [,name,site]=routes[i]
  const path=new URL('../runs/'+site+'/index.html',home).href
  assert.equal(await page.locator('#case-count').textContent(),(i+1)+' / '+routes.length)
  assert.equal(await page.locator('#name').innerText(),name)
  assert.equal(await page.locator('#cases [aria-pressed="true"]').getAttribute('data-id'),key)
  assert.equal(await page.locator('#open').evaluate(el=>el.href),path)
  assert.ok((await page.locator('#case-notice').innerText()).includes(name))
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
      await current(page,'objects')
      assert.equal(await list.isVisible(),false)
      const visible=await page.locator('#viewport').evaluate(el=>innerHeight-el.getBoundingClientRect().top)
      assert.ok(visible>=150,engine+' preview height '+visible)
      await menu.press('Enter')
      assert.equal(await menu.getAttribute('aria-expanded'),'true')
      assert.equal(await page.locator('#cases button:visible').count(),routes.length)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
      await entry('objects').press('Escape')
      assert.equal(await menu.getAttribute('aria-expanded'),'false')
      assert.ok(await focused(menu))
      // Cross the wrap in both directions and retain round two through single-round entries.
      let index=routes.findIndex(route=>route[0]==='objects')
      for(const [step,label] of [[1,'다음'],[-1,'이전']]){
        for(let n=0;n<routes.length;n++){
          index=(index+step+routes.length)%routes.length
          const [key,name]=routes[index]
          const arrow=page.getByRole('button',{name:label+' 실험 · '+name,exact:true})
          await arrow.press('Enter')
          await current(page,key)
          assert.ok(await focused(page.locator(step===1?'#case-next':'#case-prev')))
        }
      }
      await menu.press('Enter')
      await entry('story').press('Enter')
      await current(page,'story')
      assert.ok(await focused(menu))
      await page.setViewportSize({width:761,height:860})
      await list.waitFor({state:'visible'})
      await current(page,'story')
      await entry('fair').focus()
      await page.setViewportSize({width:760,height:860})
      await menu.waitFor()
      await settle(page)
      assert.equal(await menu.getAttribute('aria-expanded'),'true')
      assert.ok(await focused(entry('fair')))
      await page.keyboard.press('Enter')
      await current(page,'fair')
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
      await current(page,'objects')
      assert.equal(await page.locator('#devices [aria-pressed="true"]').getAttribute('id'),'mobile')
      assert.equal(await page.locator('iframe').getAttribute('width'),'390')
      assert.deepEqual(errors,[])
      await page.close()
    })
  })
}
