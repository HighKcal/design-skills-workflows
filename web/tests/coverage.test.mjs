import assert from 'node:assert/strict'
import test from 'node:test'
import { matchConditions,requireObservations } from '../research/coverage.mjs'

const keys=['engine','width','touch']
const a={engine:'chrome',width:390,touch:false}
const b={...a,touch:true}
const c={...a,engine:'firefox'}
const plan=[a,b,c]
const check=rows=>matchConditions(keys,plan,rows)

test('allows reordered records and preserves failed observations',()=>{
  const rows=[c,{...a,done:false},b]
  assert.deepEqual(check(rows),rows)
})
test('a duplicate cannot replace the missing touch run',()=>{
  assert.throws(()=>check([c,a,{...a}]),/Repeated trace/)
  assert.throws(()=>check([a,c]),/Missing 1/)
  assert.throws(()=>check([a,c,b,{...a,width:320}]),/Unplanned trace/)
})
test('false and zero differ, as do numbers and strings',()=>{
  assert.throws(()=>check([a,{...b,touch:0},c]),/Unplanned/)
  assert.throws(()=>check([a,b,{...c,width:'390'}]),/Unplanned/)
  assert.throws(()=>check([a,b,{...c,engine:null}]),/invalid condition/)
})
test('reject empty or ambiguous plans',()=>{
  assert.throws(()=>matchConditions(keys,[],[]),/Empty/)
  assert.throws(()=>matchConditions(keys,[a,a],[a]),/Repeated planned/)
  assert.throws(()=>matchConditions(['width'],plan,plan),/Repeated planned/)
})
test('a missing audit is different from an audit with no violations',()=>{
  requireObservations({view:{violations:[]}},['view'],'audit')
  assert.throws(()=>requireObservations({},['view'],'audit'),/audit/)
  assert.throws(()=>requireObservations({view:null},['view'],'audit'),/audit view/)
})
