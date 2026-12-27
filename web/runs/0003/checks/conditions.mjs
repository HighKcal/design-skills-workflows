import assert from 'node:assert/strict'
import {screens} from '../../../research/browser.mjs'

export const engines=['chromium','firefox','webkit']
export const ids=['fair1','fair2','theatre1','theatre2']
export const modes=['mouse','touch','keyboard','file','all','refusal']
export const fields=['id','side','engine','width','height','mode']

// Plan separately from what ran. An audit is an observation within an ordinary visit.
export function conditions(id){
  assert.ok(ids.includes(id))
  const plan=[]
  for(const side of ['before','after'])for(const engine of engines){
    const add=(mode,viewport)=>plan.push({id,side,engine,mode,...viewport})
    for(const viewport of screens){
      add('mouse',viewport)
      add('keyboard',viewport)
    }
    add('touch',screens[1])
    add('file',screens[1])
    if(id.startsWith('fair')){
      add('refusal',screens[1])
      add('all',screens[1])
    }
  }
  return plan
}

export function select(task,args){
  const chosen=args.filter(v=>ids.includes(v))
  const quick=args.includes('--quick')
  const requested=args.filter(v=>modes.includes(v))
  assert.ok(requested.length===0||!quick)
  const plan=ids.filter(id=>id.startsWith(task)&&(!chosen.length||chosen.includes(id)))
    .flatMap(conditions).filter(({engine,mode,width})=>quick?
      engine==='chromium' && mode==='mouse' && width===390 :
      (!requested.length||requested.includes(mode)))
  assert.ok(plan.length,'No matching task or mode')
  return plan
}
