import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {groups, includes, summarize, times, together} from '../research/continuity/at-save/positions.mjs'
import {decode} from '../runs/0006/checks/retrace.mjs'

test('integer scroll positions must fit the whole line at both edges',()=>{
  const top={top:80,bottom:100},bottom={top:122,bottom:180}
  assert.deepEqual(together([top,bottom],100,105),[80,80])
  assert.equal(together([top,bottom],100,79),null)
  assert.equal(together([top,{...bottom,bottom:180.01}],100,105),null)
  assert.equal(together([{top:79.9,bottom:179.1}],100,85),null)
  assert.equal(includes(null,0),false)
  assert.ok(includes([0,20],0)&&includes([0,20],20))
  assert.throws(()=>together([],100,0))
  assert.throws(()=>together([{top:0,bottom:0}],100,0))
})

test('a control in normal flow can be too far above, a fixed footer can cover text',()=>{
  const plan={meeting:{top:90,bottom:110},shows:{top:142,bottom:180}}
  const save={top:24,bottom:48}
  assert.deepEqual(groups({height:100,max:90,flow:{...plan,save},fixed:false}).plan,
    {read:[80,90],withSave:null})
  assert.deepEqual(groups({height:100,max:90,flow:plan,fixed:true}).plan,
    {read:[80,90],withSave:[80,90]})
  assert.deepEqual(groups({height:86,max:90,flow:plan,fixed:true}).plan,
    {read:null,withSave:null})
})

test('the frame for an answer can differ from the frame before the save input',async()=>{
  const all=decode(await readFile('runs/0006/paths.tsv','utf8'))
  const visit=id=>times(all.find(r=>r.id===id))
  assert.deepEqual(visit('u01'),{explain:268,take:0,next:0})
  assert.deepEqual(visit('u31'),{explain:527,take:527,next:542})
  const shifted=all.filter(r=>times(r).explain!==times(r).take)
  assert.equal(shifted.length,10)
  assert.ok(shifted.every(r=>r.width===390))
  assert.deepEqual(all.filter(r=>times(r).take!==times(r).next).map(r=>r.id),['u18','u31'])
})

test('count reading separately from the first opportunity and the actual save',()=>{
  const view={first:0,name:'y2A-390',ranges:{A31:{read:[8,33],withSave:[16,24]}},
    samples:[{explain:9,take:0,next:0},{explain:9,take:24,next:18}]}
  const r=summarize([view,{...view,name:'y2A-1440'}],390)
  assert.deepEqual(r.changes,{visits:2,explainTake:2,firstTake:1,takeNext:1})
  assert.deepEqual(r.counts.A31,{visits:2,first:0,explain:2,take:1,possible:2})
})
