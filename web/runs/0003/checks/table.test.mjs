import assert from 'node:assert/strict'
import test from 'node:test'
import {combinations,comparable,snapshot,keyForNames,diagram} from './table.mjs'
import {durations,fair} from '../frozen/bench/reference.mjs'

test('the planned walk visits all combinations with a single inclusion change',()=>{
  for(const duration of durations){
    const masks=combinations.filter(step=>step.duration===duration).map(step=>step.mask)
    assert.equal(masks[0],15)
    assert.deepEqual([...masks].sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i))
    for(let i=1;i<masks.length;i++)assert.ok([1,2,4,8].includes(masks[i]^masks[i-1]))
    for(const mask of masks)assert.equal(keyForNames(fair(duration,mask).names),mask)
  }
})

test('a prompt and no recommendation are both required with no included sessions',()=>{
  const state=fair(30,0)
  const target=snapshot(30,0)
  assert.deepEqual(comparable({...state,prompt:true}),target)
  assert.notDeepEqual(comparable({...state,prompt:false}),target)
  assert.notDeepEqual(comparable({...state,prompt:true,best:['12:00']}),target)
  assert.throws(()=>keyForNames(['unrecognized']))
})

test('equal bars may have the wrong components and wrong alignment',()=>{
  const sample=fair(40,15)
  const read={scale:2,columns:sample.rows.map(r=>({
    time:r.start,length:r.total*2,offset:0,
    segments:Object.fromEntries(Object.entries(r.parts).map(([name,n])=>[name,n*2]))
  }))}
  assert.deepEqual(diagram(read,sample),{total:0,part:0,offset:0})
  read.columns[1].segments['Stitch a Spine']-=10
  read.columns[1].segments['Ink from Acorns']+=10
  read.columns[2].offset=7
  assert.deepEqual(diagram(read,sample),{total:0,part:10,offset:7})
})
