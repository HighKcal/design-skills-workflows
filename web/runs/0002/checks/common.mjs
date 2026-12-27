import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { focusSample,layout,audit } from '../../../research/signals.mjs'
import { captureRoot } from '../../../research/outputs.mjs'
import { scene } from '../../../research/scene.mjs'

const args=process.argv.slice(2)
export const run=new URL('../',import.meta.url)
export const file=(id,side)=>fileURLToPath(new URL(side+'/out/'+id+'/',run))
export const btn=(parent,name)=>parent.getByRole('button',{name,exact:typeof name==='string'})
export const focused=target=>target.evaluate(el=>el===document.activeElement)
export const normalized=text=>text.replace(/\s+/g,' ').trim()
export async function reach(page,target,backwards=false) {
  for(let steps=0;steps<=72;steps++){
    if(await focused(target)){
      await settle(page)
      return steps
    }
    await page.keyboard.press(backwards?'Shift+Tab':'Tab')
  }
  throw Error('Unreached keyboard destination '+target)
}

export async function nextKey(page,opener){
  await settle(page)
  const returned=(await opener.count()===1)&&await focused(opener)
  const before=await focusSample(page)
  await page.keyboard.press('Tab')
  await settle(page)
  return {returned,before,next:await focusSample(page)}
}

export function identifiers(task) {
  const selected=args.filter(item=>/^(journal|stock)[12]$/.test(item))
  const ids=[task+'1',task+'2'].filter(id=>!selected.length||selected.includes(id))
  if (!ids.length) throw Error('Wrong product for this test')
  return ids
}

export async function journeys(task,explore){
  const quick=args.includes('--quick')
  const output=await captureRoot(run,args)
  let failures=0
  for(const engine of (quick?['chromium']:['chromium','firefox','webkit'])) await withBrowser(engine,async browser=>{
    const cases=(quick?[screens[1]]:screens).map(viewport=>({viewport,options:{}}))
    if(!quick) cases.push({viewport:screens[1],options:{hasTouch:true,reducedMotion:'no-preference'}})
    for (const id of identifiers(task)) for(const {viewport,options} of cases) for(const side of ['before','after']){
      const touch=!!options.hasTouch
      const row={id,side,engine,width:viewport.width,touch,observations:{},layout:{},audit:{}}
      try {
        await visit(browser,file(id,side),viewport,async(page,issues)=>{
          const act=target=>touch?target.tap():target.click()
          const inspect=async (name,expected,observe)=>{
            const out=output && engine==='chromium' && !touch && viewport.width===390 ?
              join(output,side,'views',id):undefined
            await scene(page,{name,expected,observe,out})
            row.layout[name]=await layout(page)
            if(engine==='chromium' && !touch && args.includes('--audit') && [390,1440].includes(viewport.width)){
              row.audit[name]=await audit(page)
            }
          }
          await explore({page,act,inspect,engine,id,side,width:viewport.width,touch,notes:row.observations})
          assert.deepEqual(issues,[])
        },options)
        row.done=true
      }catch(error){
        failures++
        row.done=false
        row.error=error.message.slice(0,420)
      }
      console.log(JSON.stringify(row))
    }
  })
  if(failures) throw Error(failures+' unfinished '+task+' traces. Inspect before judging.')
}
