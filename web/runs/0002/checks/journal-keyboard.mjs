import assert from 'node:assert/strict'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { textBounds } from '../../../research/text-visibility.mjs'
import { focusSample } from '../../../research/signals.mjs'
import { btn,file,identifiers,nextKey,reach } from './common.mjs'
import { large,menu,opener,panel,row,selected,reader } from './journal-data.mjs'

const quick=process.argv.includes('--quick')
let failures=0
for(const engine of (quick?['chromium']:['chromium','firefox','webkit'])) await withBrowser(engine,async browser=>{
  for(const id of identifiers('journal')) for(const side of ['before','after']){
    for(const viewport of (quick?[screens[3]]:[screens[0],screens[3]])){
      for(const jump of [false,true]) for(const exit of ['Escape','close','Back']){
        const trace={engine,id,side,width:viewport.width,jump,exit}
        try {
          await visit(browser,file(id,side),viewport,async (page,issues)=>{
            const key=name=>page.keyboard.press(name)
            const enter=async target=>{await reach(page,target);await key('Enter')}
            await enter(large(page))
            if(jump) {
              await enter(menu(page))
              await page.waitForURL('**/#index-037')
            } else await key('End')
            const prior=page.url()
            const entry=opener(page,'034')
            await reach(page,entry)
            await settle(page)
            trace.at=await focusSample(page)
            await key('Enter')
            const detail=panel(page)
            await detail.waitFor()
            await settle(page)
            assert.equal(await reader(page).getAttribute('href'),'#read-034')
            trace.inPanel=await detail.evaluate(d=>d.contains(document.activeElement))
            if(exit==='Back')await page.goBack()
            else if(exit==='Escape')await key('Escape')
            else await enter(btn(detail,/닫기/))
            await detail.waitFor({state:'hidden'})
            trace.leave=await nextKey(page,entry)
            trace.neighbor=await row(page,'033').evaluate(el=>el.contains(document.activeElement))
            if(trace.neighbor){
              const title=row(page,'033').locator('a strong').first()
              trace.nextTitle=await textBounds(title)
              if(!trace.nextTitle.inside) {
                // Only a secondary observation after the normal settling check.
                await page.waitForTimeout(600)
                trace.confirm=await textBounds(title)
              }
            }
            assert.equal(page.url(),prior)
            assert.equal(await selected(page),'#read-037')
            assert.equal(await large(page).getAttribute('aria-pressed'),'true')
            assert.deepEqual(issues,[])
          })
          trace.done=true
        }catch(error){trace.done=false;trace.error=error.message.slice(0,300);failures++}
        console.log(JSON.stringify(trace))
      }
    }
  }
})
if(failures)throw Error(failures+' unfinished keyboard traces')
