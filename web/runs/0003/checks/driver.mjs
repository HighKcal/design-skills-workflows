import assert from 'node:assert/strict'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {withBrowser,settle} from '../../../research/browser.mjs'
import {visitCopy} from '../../../research/clipboard.mjs'
import {visitFile} from '../../../research/local-file.mjs'
import {scene} from '../../../research/scene.mjs'
import {captureRoot} from '../../../research/outputs.mjs'
import {focusSample,layout,audit} from '../../../research/signals.mjs'
import {select,engines} from './conditions.mjs'

const run=new URL('../',import.meta.url)
export const site=(side,id)=>fileURLToPath(new URL(side+'/out/'+id+'/',run))
export const tidied=text=>text.replace(/\s+/g,' ').trim()
export const text=async locator=>tidied(await locator.innerText())
export const digits=s=>[...s.matchAll(/-?\d+/g)].map(m=>Number(m[0]))

// Keyboard journeys only use navigation keys. They don't move focus by script.
async function keyboard(page,target,entry){
  assert.equal(await target.count(),1,'One intended keyboard target')
  let steps=0
  while(steps<48){
    const action=await target.evaluate(el=>{
      const current=document.activeElement
      if(el===current){
        if(el.matches('input[type=radio]:checked'))return 'selected'
        return el.matches('a,summary')?'Enter':'Space'
      }
      if(current?.matches('input[type=radio]') && el.matches('input[type=radio]') &&
        current.name && el.name===current.name && el.form===current.form){
        // Some engines stop at the end of a radio group. Walk toward the target.
        return el.compareDocumentPosition(current)&Node.DOCUMENT_POSITION_FOLLOWING?
          'ArrowLeft':'ArrowRight'
      }
      return 'Tab'
    })
    if(['Tab','ArrowRight','ArrowLeft'].includes(action)){
      await page.keyboard.press(action)
      steps++
      continue
    }
    await settle(page)
    const sample=await focusSample(page)
    entry.push({steps,action,sample})
    if(action!=='selected')await page.keyboard.press(action)
    return
  }
  throw Error('Did not reach keyboard target '+target)
}

async function afterMotion(page){
  await settle(page)
  // Wait for finite transitions only. An endless decoration must not hold the test.
  await page.evaluate(async()=>{
    const animations=document.getAnimations().filter(item=>{
      const span=item.effect?.getComputedTiming().endTime
      return Number.isFinite(span)&&span>0&&span<=1800&&item.playState==='running'
    })
    if(animations.length)await Promise.race([
      Promise.allSettled(animations.map(item=>item.finished)),
      new Promise(resolve=>setTimeout(resolve,2000))
    ])
  })
}

export async function journeys(task,exercise){
  const args=process.argv.slice(2)
  const plan=select(task,args)
  const destination=await captureRoot(run,args)
  const failures=[]
  for(const engine of engines){
    const conditions=plan.filter(row=>row.engine===engine)
    if(!conditions.length)continue
    await withBrowser(engine,async browser=>{
      for(const condition of conditions){
        const {mode,id,side,width,height}=condition
        const dir=site(side,id)
        const viewport={width,height}
        const touch=mode==='touch',keys=mode==='keyboard'
        const row={...condition,done:false,states:[],layout:{},audit:{},keylog:[],notes:{}}
        const use=async(page,issues,lines)=>{
          const act=async (control,hit=control)=>{
            if(keys)await keyboard(page,control,row.keylog)
            else if(touch)await hit.tap()
            else await hit.click()
            if(touch)await afterMotion(page)
          }
          const inspect=async (name,expected,observe)=>{
            const snapshot=/^0[567]-/.test(name)&&engine==='chromium'&&mode==='mouse'&&width===390
            const out=destination&&snapshot?join(destination,side,'views',id):undefined
            await scene(page,{name,expected,observe,out})
            row.states.push(name)
            row.layout[name]=await layout(page)
            if(args.includes('--audit') && mode==='mouse'&&engine==='chromium'&&[390,1440].includes(width)){
              row.audit[name]=await audit(page)
            }
          }
          await exercise({page,act,inspect,lines,condition,notes:row.notes})
          assert.deepEqual(issues,[],'Unexpected page or asset error '+JSON.stringify(issues))
          row.done=true
        }
        try{
          if(mode==='file')await visitFile(browser,dir,viewport,use)
          else await visitCopy(browser,dir,viewport,use,
            touch?{hasTouch:true,reducedMotion:'no-preference'}:{},mode==='refusal'?'denied':'memory')
        }catch(error){
          row.error=error.message.slice(0,700)
          failures.push([id,engine,width,side,mode].join('/'))
        }
        console.log(JSON.stringify(row))
      }
    })
  }
  if(failures.length)throw Error('Inspect '+failures.length+' incomplete tests. First '+failures[0])
}
