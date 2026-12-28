// Follow-up probes. Do not pool these with the original 15 runs.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {heldFrames} from '../../../research/frame.mjs'
import {watchDownloads} from '../../../research/downloads.mjs'
import {connect} from '../checks/sites.mjs'
import {receive,digest} from '../checks/receipts.mjs'
import {workspace} from './workspace.mjs'
import {sync,guides} from './sync.mjs'
import {paced} from './pending.mjs'
import {listen,open,stamp,travel,useEngine} from './passage.mjs'
import {identify,references,capture,snapshot} from './jobs.mjs'
import {target} from './return.mjs'
import {stress} from './burst.mjs'

export const trials=[
  ...['ay1','bx2'].flatMap(site=>['timer','flush'].flatMap(method=>
    ['fresh','prior','ready'].map(condition=>[site,method,condition]))),
  ['ay1','eager','passive'],['ay1','eager','counted'],
  ['ay2','original','paint'],['ay2','show','paint'],['ay2','eager','paint']
]

export function copy(method,condition) {
  return condition==='paint'?sync(method,true):paced(method)
}

async function previous(context,condition) {
  const {page,site,ui,ref}=context
  await listen(page)
  await page.evaluate(()=>{
    const actions=[]
    window.addEventListener('change',e=>{
      actions.push({name:e.target.name||e.target.id,value:e.target.value,
        checked:e.target.checked,trusted:e.isTrusted,ms:performance.now()})
    })
    window.addEventListener('pagehide',()=>{
      sessionStorage.setItem('previous',JSON.stringify({
        actions,saved:history.state?.workshop??null,at:performance.now()
      }))
    })
  })
  const first=guides[site]?'F18':'여울'
  const last=target(site)
  const waitForEntry=value=>page.waitForFunction(first=>
    history.state?.workshop?.values[0]===first,value)
  await ui.option(0,first).click()
  if (condition!=='fresh') await waitForEntry(first)
  const initial=await stamp(page)
  await ui.option(0,last[0]).click()
  await ui.option(1,last[1]).click()
  if (guides[site]) await page.locator('label').filter({has:ui.guides}).click()
  if (condition==='ready') await waitForEntry(last[0])
  const departure=await snapshot(page,ui,site,ref)
  const trip=await travel(page)
  const hide=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('previous')))
  const late=await capture(context,'late',true)
  return {initial,departure,trip,hide,late}
}

// Count the actual calls with a transparent application-level observer only in
// one fresh context. Rethrow so the error still reaches the browser.
async function boundary(context,condition) {
  const {page}=context
  await page.evaluate(counted=>{
    const calls=[],errors=[]
    window.addEventListener('error',e=>errors.push({name:e.error?.name,message:e.message}))
    if (counted) {
      const write=history.replaceState
      history.replaceState=function(...args) {
        const entry={value:args[0]?.workshop?.values[0],failure:null}
        calls.push(entry)
        try {return Reflect.apply(write,this,args)}
        catch (e) {entry.failure=e.name;throw e}
      }
    }
    window.addEventListener('pagehide',()=>{
      sessionStorage.setItem('attempts',JSON.stringify({calls,errors}))
    })
  },condition==='counted')
  const result=await stress(context,0)
  const attempts=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('attempts')))
  return {...result,...attempts}
}

// Read what's present without opening a blank canvas context. An incomplete
// screen can be saved even when the normal measurement reader cannot parse it.
async function paint(context,gate) {
  const {page,site,ui,dir,tracker}=context
  await listen(page)
  await ui.option(0,'F27').click()
  await ui.option(1,'left').click()
  await page.locator('label').filter({has:ui.guides}).click()
  const departure=await snapshot(page,ui,site,context.ref)
  async function read() {
    return page.evaluate(()=>({
      sleeve:document.querySelector('input[name=sleeve]:checked').value,
      edge:document.querySelector('input[name=edge]:checked').value.toLowerCase(),
      heading:document.querySelector('#chosen-sleeve').innerText,
      label:document.querySelector('#lid').getAttribute('aria-label'),
      checked:document.querySelector('#show').checked,
      lines:!document.querySelector('.overlay').hidden,
      numbers:Array.from(document.querySelectorAll('.checks dd span'),el=>el.innerText)
    }))
  }
  const trip=await travel(page,gate,async()=>{
    const before=await read()
    const status=await stamp(page)
    const {first,last,count,elapsed}=await heldFrames(page)
    assert.deepEqual(await read(),before)
    assert.deepEqual(await stamp(page),status)
    const file=await receive(tracker,()=>ui.save.click({noWaitAfter:true}))
    await writeFile(join(dir,'first.jpg'),first,{flag:'wx'})
    await writeFile(join(dir,'early.jpg'),last,{flag:'wx'})
    await writeFile(join(dir,'early.txt'),file.bytes,{flag:'wx'})
    return {before,after:await read(),status,first:digest(first),count,elapsed,
      screen:digest(last),file:identify('y2',file)}
  })
  const late=await capture(context,'late',true)
  return {departure,trip,late}
}

export async function run(engine,only) {
  const {make,folder,finish}=await workspace('previous')
  const records=[],refs={},copies=new Map()
  await useEngine(engine,'normal',async browser=>{
    for (const [site,method,condition] of trials) {
      if (only && only!==condition) continue
      const mode=condition==='paint'?'paused':'normal'
      const key=site+'-'+method
      if (!copies.has(key)) copies.set(key,await make(site,method,copy(method,condition)))
      const source=copies.get(key)
      refs[site]??=await references(browser,source,mode,site)
      const id=key+'-'+condition
      const dir=join(folder,id)
      await mkdir(dir)
      const row=await open(browser,source,mode,async(page,issues,gate)=>{
        const errors=[]
        page.on('pageerror',e=>errors.push({name:e.name,message:e.message}))
        const ui=await connect(page,source,site.slice(1))
        const tracker=watchDownloads(page)
        const context={page,ui,site,dir,tracker,ref:refs[site]}
        try {
          const result=gate?await paint(context,gate):
            method==='eager'?await boundary(context,condition):await previous(context,condition)
          assert.deepEqual(issues,errors.map(e=>e.message))
          if (method!=='eager' || gate) assert.deepEqual(errors,[])
          return {...result,driver:errors}
        } finally { tracker.close() }
      })
      records.push({id,site,method,condition,...row})
      console.log(id,row.late.key.join('/'),row.late.file.key.join('/'),
        row.trip.pending?.before.numbers.join('/')??row.hide?.saved?.values.join('/')??
        row.calls?.filter(c=>c.failure).length??'-')
    }
    await finish({engine,version:browser.version(),refs,records})
  })
  return folder
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  await run(...process.argv.slice(2))
