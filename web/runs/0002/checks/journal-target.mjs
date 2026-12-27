// A secondary usability probe for designs that offer adjacent navigation. The brief does not require it.
// Reuse the first tap coordinate after waiting long enough to avoid a browser double-tap.
import assert from 'node:assert/strict'
import { screens,visit,settle,withBrowser } from '../../../research/browser.mjs'
import { file,identifiers,btn } from './common.mjs'
import { large,menu,opener,panel,reader } from './journal-data.mjs'

for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  for(const id of identifiers('journal'))for(const side of ['before','after']){
    for(const viewport of [screens[1],screens[3]])for(const enlarged of [true,false])
    for(const direction of ['이전','다음']){
      const result={id,side,engine,width:viewport.width,enlarged,direction}
      await visit(browser,file(id,side),viewport,async(page,issues)=>{
        if(enlarged)await large(page).tap()
        await menu(page).tap()
        await opener(page,'034').tap()
        const detail=panel(page)
        await detail.waitFor()
        await settle(page)
        const next=btn(detail,new RegExp(direction))
        if(!await next.count()){
          result.status='no-adjacent-control'
        }else{
          const box=await next.boundingBox()
          const x=Math.round(box.x+box.width/2)
          const y=Math.round(box.y+box.height/2)
          const tap=async()=>{
            await page.touchscreen.tap(x,y)
            await page.waitForTimeout(600)
            await settle(page)
            return await detail.isVisible()?await reader(page).getAttribute('href'):'closed'
          }
          result.origin=[x,y]
          result.step1=await tap()
          if(result.step1===(direction==='이전'?'#read-035':'#read-033')){
            const moved=await next.boundingBox()
            result.dy=moved.y-box.y
            result.inside=await next.evaluate((el,[x,y])=>el.contains(document.elementFromPoint(x,y)),[x,y])
            result.step2=await tap()
          }
          result.status=result.step2===(direction==='이전'?'#read-036':'#read-032')?'same-coordinate':'inspect'
        }
        assert.deepEqual(issues,[])
      },{hasTouch:true,reducedMotion:'no-preference'})
      console.log(JSON.stringify(result))
    }
  }
})
