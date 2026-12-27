import assert from 'node:assert/strict'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { focusSample } from '../../../research/signals.mjs'
import { btn,file,identifiers,nextKey,reach } from './common.mjs'
import {
  active,query,only,openList,bulk,remove,choose,resultIds,marked,
  cotton,originals,checkList
} from './stock-data.mjs'

const quick=process.argv.includes('--quick')
const stock=await originals()
let failures=0
for(const engine of (quick?['chromium']:['chromium','firefox','webkit'])) await withBrowser(engine,async browser=>{
  for(const id of identifiers('stock')) for(const side of ['before','after']){
    for(const viewport of (quick?[screens[3]]:[screens[0],screens[3]])){
      for(const last of [false,true]) for(const exit of ['Escape','close','return']){
        const trace={engine,id,side,width:viewport.width,last,exit}
        try{
          await visit(browser,file(id,side),viewport,async(page,issues)=>{
            const key=name=>page.keyboard.press(name)
            const press=async (target,name='Enter',reverse=false)=>{
              await reach(page,target,reverse)
              await key(name)
              await settle(page)
            }
            await reach(page,query(page))
            await page.keyboard.type('Cotton')
            await press(only(page),'Space')
            assert.deepEqual(await resultIds(page),cotton)
            const start=last?cotton.at(-1):cotton[0]
            await press(choose(page,start),'Space')
            assert.deepEqual(await marked(page),[start])
            trace.added=await focusSample(page)
            await press(bulk(page),'Enter',true)
            assert.deepEqual(await marked(page),[...cotton].sort())
            trace.bulk=await focusSample(page)
            const opener=openList(page)
            const panel=active(page)
            await reach(page,opener)
            const y=await page.evaluate(()=>scrollY)
            await key('Enter')
            await checkList(page,stock,cotton)
            trace.inside=await panel.evaluate(el=>el.contains(document.activeElement))
            await press(remove(page,start))
            const remaining=cotton.filter(id=>id!==start)
            await checkList(page,stock,remaining)
            trace.removed=await focusSample(page)
            if(exit==='Escape') await key('Escape')
            else if(exit==='close') await press(btn(panel,/^Close/i).first())
            else await press(btn(panel,/Back to results|Return to results/i).first())
            await panel.waitFor({state:'hidden'})
            await settle(page)
            trace.scrollChange=await page.evaluate(()=>scrollY)-y
            trace.leave=await nextKey(page,opener)
            trace.nextInResults=await page.locator('#results').evaluate(el=>el.contains(document.activeElement))
            assert.equal(await query(page).inputValue(),'Cotton')
            assert.ok(await only(page).isChecked())
            assert.deepEqual(await resultIds(page),cotton)
            assert.deepEqual(await marked(page),[...remaining].sort())
            // Continue using the returned selection, including the newly available row.
            await press(choose(page,start),'Space')
            await press(opener,'Enter',true)
            await checkList(page,stock,cotton)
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
