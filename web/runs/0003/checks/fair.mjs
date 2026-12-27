import assert from 'node:assert/strict'
import {journeys,text} from './driver.mjs'
import {checkCopy} from './copy.mjs'
import {combinations,comparable,snapshot,keyForNames,diagram} from './table.mjs'
import {fair,sessions,starts,time} from '../frozen/bench/reference.mjs'
import {columns,choices,ledger,tickets,swatches,book,patterns,programme} from './columns.mjs'

export const views={
  'fair1/before':[ledger,tickets],
  'fair1/after':[columns,choices],
  'fair2/before':[swatches,book],
  'fair2/after':[patterns,programme]
}

export async function exercise({page,act,inspect,lines,condition,notes}){
  const {id,side,mode}=condition
  const [read,controls]=views[id+'/'+side]
  const ui=controls(page)
  const observe=async()=>comparable(await read(page))
  const step=async target=>act(target,ui.hit?ui.hit(target):target)
  const move=async(duration,mask)=>{
    const current=await read(page)
    if(current.duration!==duration)await step(ui.duration(duration))
    const previous=keyForNames((await read(page)).names)
    for(const [index,[name]] of sessions.entries()){
      if((previous^mask)&(1<<index))await step(ui.include(name))
    }
  }
  notes.results=[]
  let writes=0
  const copy=async(expected,i)=>{
    const desired=expected.rows[i].start
    if((await read(page)).selected!==desired)await step(ui.start(desired))
    assert.equal((await read(page)).selected,desired,'Check selected start')
    await step(ui.copy)
    await page.waitForFunction(n=>window.labCopiedLines.length>n,writes)
    const stored=await lines()
    assert.equal(stored.length,++writes)
    return checkCopy(stored.at(-1),expected,i)
  }
  const check=async(duration,mask,name)=>{
    const expected=fair(duration,mask)
    const target=snapshot(duration,mask)
    if(name)await inspect(name,target,observe)
    else assert.deepEqual(await observe(),target,'Inspect '+duration+' / '+mask)
    const state=await read(page)
    if(state.badges)assert.deepEqual(state.badges,expected.best,'Check highlighted starts')
    const info={duration,mask,selected:state.selected,parts:expected.names.length*4,
      graph:state.drawing?diagram(state.drawing,expected):null}
    notes.results.push(info)
    return expected
  }
  if(mode==='all'){
    for(const {duration,mask} of combinations){
      await move(duration,mask)
      const expected=await check(duration,mask)
      if(mask)for(const i of starts.keys())await copy(expected,i)
    }
    notes.copies=writes
    notes.sameTotals=[]
    for(const [duration,mask] of [[25,3],[40,2]]){
      await move(duration,mask)
      const expected=await check(duration,mask)
      notes.sameTotals.push(await copy(expected,0))
    }
    return
  }
  if(mode==='refusal'){
    await step(ui.copy)
    await page.waitForTimeout(250)
    assert.deepEqual(await lines(),[])
    notes.notice=await text(ui.failure)
    notes.button=await text(ui.copy)
    notes.focus=await page.evaluate(()=>document.activeElement?.tagName)
    return
  }
  await check(25,15,'00-opening')
  for(const [duration,mask,name] of [[30,15,'05-middle'],[40,15,'06-long'],[25,13,'07-subset']]){
    await move(duration,mask)
    await check(duration,mask,name)
  }
  notes.clash=await copy(fair(25,13),1)
  await move(25,0)
  await check(25,0,'08-empty')
  await move(25,15)
  await check(25,15,'09-restored')
  notes.nonMinimum=await copy(fair(25,15),2)
  notes.copies=writes
}

if(process.argv[1]?.endsWith('/fair.mjs'))await journeys('fair',exercise)
