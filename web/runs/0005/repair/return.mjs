import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {settle} from '../../../research/browser.mjs'
import {watchDownloads} from '../../../research/downloads.mjs'
import {state} from '../checks/observe.mjs'
import {connect} from '../checks/sites.mjs'
import {sites,workspace} from './workspace.mjs'
import {sync,guides} from './sync.mjs'
import {agreement,classification,references,snapshot,capture} from './jobs.mjs'
import {open,useEngine,listen,travel} from './passage.mjs'

export const orders=['01','10']
export function plan(mode) {
  return {
    subset:sites.filter(s=>mode!=='file' || guides[s]),
    arms:mode==='paused'?['show','entry','eager']:['original','show','eager']
  }
}
export const target=site=>guides[site]?['F27','left']:['물장구',90]
export function alternative(site,current) {
  const change=guides[site]?'F18':current[0]==='물장구'?'물수제비':'물장구'
  assert.notEqual(change,current[0])
  return [change,current[1]]
}

async function follow(page,site,ui,order,save) {
  const pair=site.slice(1)
  const steps=[await ui.read()]
  assert.deepEqual(steps[0],ui.initial)
  for (const index of order) {
    const i=Number(index)
    const next=steps.at(-1).with(i,target(site)[i])
    assert.notEqual(steps.at(-1)[i],next[i])
    await ui.option(i,next[i]).click()
    await state(page,ui,pair,next)
    steps.push(next)
  }
  if (guides[site]) {
    const previous=await ui.guides.isChecked()
    await page.locator('label').filter({has:ui.guides}).click()
    await settle(page)
    assert.notEqual(await ui.guides.isChecked(),previous)
  }
  const departure=await save()
  assert.deepEqual(departure.key,target(site))
  assert.ok(agreement(departure).display && agreement(departure).guide)
  return {steps,departure}
}

async function exercise(context,order,gate) {
  const {page,site,ui,ref,mode}=context
  await listen(page)
  const read=()=>snapshot(page,ui,site,ref)
  const {steps,departure}=await follow(page,site,ui,order,read)
  const first=await travel(page,gate,()=>capture(context,'early'),mode==='loop'?'long':'single')
  const late=await capture(context,'late',order==='01')
  const row={order,steps,departure,first,late}
  if (gate) return row
  if (mode==='loop') {
    row.second=await travel(page,null,null,'forward')
    row.final=await capture(context,'final',order==='01')
    return row
  }
  // Ask for the same two values and save before starting the next job.
  for (const i of Array.from(order,Number)) {
    await ui.option(i,late.key[i]).click()
    await settle(page)
  }
  row.repeat=await capture(context,'repeat')
  assert.deepEqual(row.repeat.key,late.key)
  const next=alternative(site,late.key)
  await ui.option(0,next[0]).click()
  await state(page,ui,site.slice(1),next)
  row.changed=await capture(context,'changed')
  assert.deepEqual(row.changed.key,next)
  row.second=await travel(page)
  row.final=await capture(context,'final')
  return row
}

export async function run(engine,mode,filter=[],arms=plan(mode).arms) {
  const allowed=plan(mode).subset
  const subset=filter.length?filter:allowed
  assert.ok(subset.every(s=>allowed.includes(s)) && new Set(subset).size===subset.length)
  assert.ok(arms.every(a=>plan(mode).arms.includes(a)))
  const {make,folder,finish}=await workspace('back')
  const records=[],refs={}
  await useEngine(engine,mode,async browser=>{
    for (const site of subset) for (const arm of arms) {
      const source=await make(site,arm,sync(arm,mode==='paused'))
      refs[site]??=await references(browser,source,mode,site)
      for (const order of orders) {
        const id=[site,arm,order].join('-')
        const dir=join(folder,id)
        await mkdir(dir)
        const row=await open(browser,source,mode,async (page,issues,gate)=>{
          const ui=await connect(page,source,site.slice(1))
          const tracker=watchDownloads(page)
          try {
            const data=await exercise({page,site,ui,ref:refs[site],dir,tracker,mode},order,gate)
            assert.deepEqual(issues,[])
            return data
          } finally {tracker.close()}
        })
        records.push({site,arm,id,...row})
        const report=job=>job && [classification(job.key,row.steps),...Object.values(agreement(job))].join('/')
        console.log(id,row.first.persisted,report(row.first.pending)??'',report(row.late))
      }
    }
    await finish({engine,mode,version:browser.version(),refs,records})
  })
  return folder
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [engine,mode,...filter]=process.argv.slice(2)
  await run(engine,mode,filter)
}
