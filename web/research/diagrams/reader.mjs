// Build two sets of anonymous reading exercises. Only the summary sentence differs.
// Keep the mapping in this script, out of the output folders shown to each reader.
import {mkdtemp,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {withBrowser,settle,outputFolder} from '../browser.mjs'
import {mount} from './fixture.mjs'
import {variants} from './variants.mjs'

const series=['bars','path'].flatMap(task=>variants(task).map(([renderer,upright,reversed,fault])=>({
  task,renderer,upright,reversed,fault
})))
const order=[6,16,0,13,1,9,17,5,15,4,3,10,8,14,11,2,12,7]
assert.deepEqual([...order].sort((a,b)=>a-b),series.map((_,i)=>i))
const folder=await mkdtemp(await outputFolder('work/diagram-checks')+'/reader-')
await withBrowser('chromium',async browser=>{
  const page=await browser.newPage({
    viewport:{width:320,height:480},deviceScaleFactor:1,locale:'ko-KR',offline:true,reducedMotion:'reduce'
  })
  await page.setContent('<!doctype html><html lang="ko"><body></body></html>')
  for(const group of ['P','Q'])await mkdir(join(folder,group))
  for(let i=0;i<order.length;i++){
    const state=series[order[i]]
    await page.evaluate(mount,state)
    const step=page.getByRole('button',{name:'II',exact:true})
    await step.click()
    await settle(page)
    assert.equal(await step.getAttribute('aria-pressed'),'true')
    const summary=page.locator('output')
    assert.equal(await summary.innerText(),state.task==='bars'?'A 70% · B 30%':'출구 B')
    const name=String(i+1).padStart(2,'0')+'.png'
    const boxes=[]
    for(const group of ['P','Q']){
      if(group==='Q')await summary.evaluate(el=>{el.style.visibility='hidden'})
      await settle(page)
      boxes.push(await page.locator('figure').boundingBox())
      await page.screenshot({path:join(folder,group,name),fullPage:true})
    }
    assert.deepEqual(boxes[0],boxes[1])
    console.log(name,state.task,state.renderer,state.fault)
  }
  await page.close()
})
console.log(folder)
