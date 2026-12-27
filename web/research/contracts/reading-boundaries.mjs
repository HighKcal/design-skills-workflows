// Focus and return points in the existing product, including entry without using a jump link.
import { visit,withBrowser,settle } from '../browser.mjs'
import { focusSample } from '../signals.mjs'
import assert from 'node:assert/strict'

const site=process.argv[2]
if(!site) throw Error('reading-boundaries.mjs SITE_DIRECTORY')
const failures=[]
const check=(value,why)=>{ if (!value) failures.push(why) }

for(const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
  const wide={width:1440,height:900}
  await visit(browser,site,wide,async (page,issues)=>{
    const width=()=>page.locator('#copy').evaluate(b=>Math.round(b.getBoundingClientRect().width))
    const toggle=page.getByRole('button',{name:'넓게 읽기'})
    const large=page.getByRole('button',{name:'큰 글자'})
    const skip=page.getByRole('link',{name:'본문 바로가기'})
    await page.keyboard.press('Tab')
    const first=await skip.evaluate(el=>getComputedStyle(el).color)
    await skip.hover()
    check(first===await skip.evaluate(el=>getComputedStyle(el).color),engine+' skip changes colour')
    await toggle.click()
    await page.setViewportSize({width:860,height:900})
    await page.reload()
    await settle(page)
    check(await toggle.isVisible()&&await width()===774,engine+' wide has effect without control at 860px')
    if(await toggle.isVisible()) {
      await toggle.click()
      check(await width()===648,engine+' did not return to default width')
      for(const size of [720,721,768,860,861,880,881,895,896,1440]) {
        await page.setViewportSize({width:size,height:900})
        for(const enlarged of [false,true]) {
          if(enlarged) await large.click()
          const fits=await width()>=Math.floor(size*.9)
          if(!fits) {
            check(await toggle.isVisible(),engine+' hidden effective control '+size+' large='+enlarged)
            if(await toggle.isVisible()) {
              const start=await width()
              await toggle.click()
              check(await width()>start,engine+' ineffective width '+size)
              await toggle.click()
            }
          }
          if (enlarged) await large.click()
        }
      }
    }
    assert.deepEqual(issues,[])
  })

  for (const route of ['jump','scroll']) await visit(browser,site,{width:320,height:640},async (page,issues)=>{
    const key=k=>page.keyboard.press(k)
    const target=page.locator('.index a[href="#read-032"]')
    const returnFrom=route==='jump'?'#index-037':''
    if(route==='jump') await page.getByRole('link',{name:/기록 목록/}).first().click()
    await key('End')
    await target.click()
    await page.waitForURL('**/#read-032')
    await settle(page)
    await page.goBack()
    await settle(page)
    const hash=await page.evaluate(()=>location.hash)
    const focused=await target.evaluate(el=>el===document.activeElement)
    const sample=await focusSample(page)
    check(hash===returnFrom,engine+' unexpected address '+hash+' '+route)
    check(focused&&sample?.visiblePoints>0,engine+' unable to resume at 032 via '+route)
    await target.click()
    await page.waitForURL('**/#read-032')
    await settle(page)
    await key('End')
    await target.click()
    await settle(page)
    const atStart=await page.evaluate(()=>scrollY<2 && document.activeElement===document.querySelector('article'))
    check(atStart,engine+' same article remains below text')
    assert.deepEqual(issues,[])
    console.log(JSON.stringify({engine,route,hash,focused,atStart}))
  })
  if(engine==='chromium') await visit(browser,site,wide,async page=>{
    await page.getByRole('button',{name:'큰 글자'}).click()
    for(const selector of ['[aria-pressed="true"]','.index a[aria-current] span:first-child']) {
      const indicator=await page.locator(selector).first().evaluate(el=>{
        const css=getComputedStyle(el)
        return css.textDecorationLine!=='none' || css.outlineStyle!=='none' || parseFloat(css.borderBottomWidth)>0
      })
      check(indicator,'manual forced-colour review needed for '+selector)
    }
  },{forcedColors:'active'})
})
assert.deepEqual(failures,[])
