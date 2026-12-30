import assert from 'node:assert/strict'
import { test } from 'node:test'
import { selectCase } from './gallery-controls.mjs'
import { screens, settle, withBrowser } from '../research/browser.mjs'

const home=new URL('../gallery/index.html',import.meta.url)
const cases=[
  {key:'journal',run:'0002',round:2,start:'#index-037',version:0},
  {key:'fair',run:'0003',round:2,start:'',version:0},
  {key:'stock',run:'0002',round:1,start:'',version:2},
  {key:'theatre',run:'0003',round:1,start:'',version:1},
  {key:'story',run:'0004',round:2,start:'',version:1},
  {key:'objects',run:'0004',round:1,start:'',version:0},
  {key:'x',run:'0005',round:2,start:'',version:1},
  {key:'festival',source:'x',run:'0006',round:2,start:'',version:1},
  {key:'y',run:'0005',round:1,start:'',version:0},
  {key:'fenloop',source:'y',run:'0006',round:1,start:'',version:0}
]
for(const [key,source] of [['bags','x'],['booths','y']]){
  for(const round of [1,2])for(const version of [0,1]){
    cases.push({key,source,run:'0007',round,start:'',version})
  }
}
for(const engine of ['chromium','firefox','webkit']){
  test(engine+' gallery controls and loaded page agree on return',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:screens[1],reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',event=>errors.push(event.message))
      page.setDefaultTimeout(5000)
      await page.goto(home.href)
      for(const {key,source=key,run,round,start,version} of cases){
        const path=version===2?'frozen/brief/'+key:(version?'after':'before')+'/out/'+source+round
        const expected=new URL('../runs/'+run+'/'+path+'/index.html'+start,home).href
        await selectCase(page,key)
        await page.locator('#round').selectOption(String(round))
        if(key==='journal')await page.locator('#start').selectOption(start)
        await page.locator('#editions [value="'+version+'"]').click()
        const device=round===1?'mobile':'desktop'
        await page.locator('#'+device).click()
        async function check(when){
          await settle(page)
          const actual=await page.evaluate(()=>{
            const get=selector=>document.querySelector(selector)
            return {
              key:get('#cases [aria-pressed=true]').dataset.id,
              run:get('#series span').textContent,
              round:Number(get('#round').value),
              start:get('#start').hidden?'':get('#start').value,
              version:Number(get('#editions [aria-pressed=true]').value),
              device:get('#devices [aria-pressed=true]').id,
              direct:get('#open').href,source:get('iframe').src
            }
          })
          assert.deepEqual(actual,{key,run,round,start,version,device,direct:expected,source:expected},when+' '+key+' '+round+' '+version)
          const name=await page.locator('#cases [aria-pressed=true] strong').innerText()
          assert.equal(await page.locator('#name').innerText(),name)
          assert.equal(await page.locator('#trial-context').innerText(),name+' · '+(round===1?'첫':'두')+' 번째 비교')
          const frame=await (await page.locator('iframe').elementHandle()).contentFrame()
          await frame.waitForURL(expected)
          await settle(frame)
          assert.equal(await frame.evaluate(()=>innerWidth),device==='mobile'?390:1440)
        }
        await check('first')
        await page.goto('about:blank')
        await page.goBack()
        await check('back')
        await page.reload()
        await check('reload')
      }
      assert.deepEqual(errors,[])
      await page.close()
    })
  })
}

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' findings anchor keeps the matching trial across history entries',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:screens[0],reducedMotion:'reduce'})
      page.setDefaultTimeout(5000)
      const errors=[]
      page.on('pageerror',event=>errors.push(event.message))
      const expectTrial=async(key,path)=>{
        await settle(page)
        const expected=new URL('../runs/'+path+'/index.html',home).href
        assert.equal(await page.locator('#cases [aria-pressed=true]').getAttribute('data-id'),key)
        assert.equal(await page.locator('#round').inputValue(),'2')
        assert.equal(await page.locator('#open').evaluate(a=>a.href),expected)
        const frame=await (await page.locator('iframe').elementHandle()).contentFrame()
        await frame.waitForURL(expected)
      }
      await page.goto(home.href)
      await selectCase(page,'fair')
      await page.locator('#round').selectOption('2')
      await page.locator('a[href="#findings"]').click()
      await page.waitForURL(home.href+'#findings')
      await expectTrial('fair','0003/after/out/fair2')
      await page.goto('about:blank')
      await page.goBack()
      await expectTrial('fair','0003/after/out/fair2')
      await selectCase(page,'theatre')
      await page.locator('#editions [value="0"]').click()
      await expectTrial('theatre','0003/before/out/theatre2')
      await page.goBack()
      await expectTrial('fair','0003/after/out/fair2')
      await page.goForward()
      await expectTrial('theatre','0003/before/out/theatre2')
      assert.deepEqual(errors,[])
      await page.close()
    })
  })
}

test('a denied history write still leaves a coherent launch and preview',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage({viewport:screens[1],reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',event=>errors.push(event.message))
    await page.addInitScript(()=>{
      history.replaceState=()=>{throw new DOMException('Entry write disabled in this fixture','SecurityError')}
    })
    await page.goto(home.href+'?case=journal')
    await page.locator('#round').selectOption('2')
    await page.locator('#start').selectOption('#index-037')
    await settle(page)
    assert.match(await page.locator('#open').getAttribute('href'),/journal2\/index.html#index-037$/)
    await page.goto('about:blank')
    await page.goBack()
    await settle(page)
    const expected=new URL('../runs/0002/after/out/journal1/index.html',home).href
    assert.equal(await page.locator('#round').inputValue(),'1')
    assert.equal(await page.locator('#start').inputValue(),'')
    assert.equal(await page.locator('#open').evaluate(a=>a.href),expected)
    const frame=await (await page.locator('iframe').elementHandle()).contentFrame()
    await frame.waitForURL(expected)
    assert.deepEqual(errors,[])
    await page.close()
  })
})
