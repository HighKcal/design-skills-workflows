// Compare the original content, not the new controls. Different pixels require inspection.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'

const sides=['before','after']
const requested=process.argv.slice(2).filter(s=>!s.startsWith('--'))
const dryRun=process.argv.includes('--self')
const tasks=['journal','stock']
const reasons=[]
const shot=locator=>locator.screenshot({animations:'disabled',caret:'hide'})
async function observe(browser,folder,task,viewport){
  return visit(browser,folder,viewport,async(page,issues)=>{
    const frames={}
    const content={}
    frames.header=await shot(page.locator('body > header'))
    if (task==='journal') {
      for (const id of ['037','036','035','034','033','032']) {
        if (id!=='037') {
          await page.locator('.index a[href="#read-'+id+'"]').first().click()
          await page.waitForURL('**/#read-'+id)
          await settle(page)
        }
        const article=page.locator('main > article').first()
        content[id]=await article.innerText()
        frames[id]=await shot(article)
      }
    } else {
      frames.overview=await shot(page.locator('.overview'))
      frames.sample=await shot(page.locator('#results .swatch').first())
      content.rows=await page.locator('#results tr').evaluateAll(rows=>rows.map(row=>
        ['.roll-id','.name','.colour','.location','.quantity','.status'].map(key=>row.querySelector(key).textContent.trim())))
    }
    assert.deepEqual(issues,[])
    return {frames,content}
  })
}
const dir=path=>fileURLToPath(new URL('../'+path,import.meta.url))
for(const arg of requested) assert.match(arg,/^(?:journal|stock)[12]$/)
for(const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
  for (const task of tasks) for(const viewport of screens) {
    const targets=[task+'1',task+'2'].filter(id=>!requested.length||requested.includes(id))
    if(!targets.length) continue
    const base=dir('frozen/brief/'+task)
    const expected=await observe(browser,base,task,viewport)
    const cases=dryRun?['reference']:targets.flatMap(id=>sides.map(side=>side+'/out/'+id))
    for (const name of cases) {
      const evidence={name,engine,task,width:viewport.width}
      try {
        const result=await observe(browser,dryRun?base:dir(name),task,viewport)
        evidence.sameContent=isDeepStrictEqual(expected.content,result.content)
        evidence.samples=Object.keys(expected.frames).length
        evidence.changed=Object.keys(expected.frames).filter(k=>!result.frames[k]?.equals(expected.frames[k]))
        if(!evidence.sameContent || (dryRun && evidence.changed.length)) reasons.push(evidence)
      } catch(error) {
        evidence.problem=error.message.slice(0,250)
        reasons.push(evidence)
      }
      console.log(JSON.stringify(evidence))
    }
  }
})
if(reasons.length) throw Error('Inspect '+reasons.length+' incomplete or inconsistent original observations')
