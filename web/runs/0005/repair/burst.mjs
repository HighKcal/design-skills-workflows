// This is an artificial burst, not an estimate of typical keyboard use.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'
import {watchDownloads} from '../../../research/downloads.mjs'
import {connect} from '../checks/sites.mjs'
import {reach} from '../checks/keys.mjs'
import {sites,workspace} from './workspace.mjs'
import {guides} from './sync.mjs'
import {open,useEngine,listen,travel} from './passage.mjs'
import {capture,references} from './jobs.mjs'
import {paced} from './pending.mjs'

export const methods=['eager','timer','flush']
export const pauses=[0,600]
export const length=121
export const wanted=(site,initial)=>initial.with(0,guides[site]?'F18':'물장구')

export async function stress(context,delay) {
  const {page,ui,site}=context
  const target=wanted(site,ui.initial)
  await listen(page)
  await reach(ui.control(0,ui.initial[0]))
  const raw=await Promise.all([ui.initial,target].map(k=>ui.control(0,k[0]).inputValue()))
  await page.evaluate(()=>{
    const changes=[]
    window.addEventListener('change',e=>{
      changes.push({value:e.target.value,ms:performance.now(),trusted:e.isTrusted,
        saved:history.state?.workshop?.values[0]??null})
    })
    window.addEventListener('pagehide',()=>{
      const departure={changes,at:performance.now(),saved:history.state?.workshop??null}
      sessionStorage.setItem('burst-check',JSON.stringify(departure))
    })
  })
  for (let i=0;i<length;i++) await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight')
  if (delay) await wait(delay)
  assert.deepEqual(await ui.read(),target)
  const trip=await travel(page)
  const events=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('burst-check')))
  assert.equal(events.changes.length,length)
  events.changes.forEach((event,i)=>{
    assert.ok(event.trusted)
    assert.equal(event.value,raw[1-i%2])
  })
  const late=await capture(context,'late')
  return {raw,target,events,trip,late}
}

export async function run(engine,subset=sites) {
  const {make,folder,finish}=await workspace('burst')
  const records=[],refs={}
  await useEngine(engine,'normal',async browser=>{
    for (const site of subset) for (const method of methods) {
      const source=await make(site,method,paced(method))
      refs[site]??=await references(browser,source,'normal',site)
      for (const pause of pauses) {
        const id=[site,method,pause].join('-')
        const dir=join(folder,id)
        await mkdir(dir)
        const row=await open(browser,source,'normal',async(page,issues)=>{
          const errors=[]
          page.on('pageerror',error=>errors.push({name:error.name,message:error.message}))
          const ui=await connect(page,source,site.slice(1))
          const tracker=watchDownloads(page)
          try {
            const data=await stress({page,ui,site,dir,ref:refs[site],tracker},pause)
            assert.deepEqual(issues,errors.map(e=>e.message))
            return {...data,errors}
          } finally {tracker.close()}
        })
        records.push({site,method,pause,id,...row})
        console.log(id,row.errors.length,row.events.saved?.values[0],row.late.key[0])
      }
    }
    await finish({engine,version:browser.version(),records,refs})
  })
  return folder
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [engine,...filter]=process.argv.slice(2)
  await run(engine,filter.length?filter:sites)
}
