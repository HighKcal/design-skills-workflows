import {test} from 'node:test'
import assert from 'node:assert/strict'
import {matchConditions} from '../../../research/coverage.mjs'
import {engines, goals, lookup} from './facts.mjs'
import {expectedVisits,verifyReturn} from './summarize.mjs'

test('both desktop and mobile returns must be present, with the correct engine',()=>{
  const visits = engines.flatMap(e=>expectedVisits('y1','after',e))
  assert.equal(visits.length,41)
  assert.equal(visits.filter(v=>v.mode==='return').length,6)
  assert.equal(visits.filter(v=>v.mode==='touch').length,1)
  const keys = ['pair','side','engine','mode','width']
  matchConditions(keys, visits, visits.toReversed())
  const incomplete = visits.map(row => row.mode==='return' ? {...row,width:390} : row)
  assert.throws(()=>matchConditions(keys,visits,incomplete))
})

test('matching totals do not excuse an earlier curtain or an earlier file',()=>{
  const old = lookup('x1',['물수제비',70])
  const now = lookup('x1',['물장구',70])
  assert.deepEqual(old.counts,now.counts)
  const result = {key:now.key,received:{key:now.key},count:old.counts,fish:old.fish,
    matches:[old.key],agreement:false}
  assert.deepEqual(verifyReturn('x1',result),['물장구/70','물수제비/70','물장구/70'])
  assert.throws(()=>verifyReturn('x1',{...result,matches:[now.key]}))
  assert.throws(()=>verifyReturn('x1',{...result,agreement:true}))
  // Detect the reverse discrepancy, even with an updated display.
  const view = {...result,matches:[now.key],fish:now.fish,received:{key:old.key}}
  assert.throws(()=>verifyReturn('x1',{...view,agreement:true}))
})

test('independent restoration and preview check including both dimensions and side',()=>{
  const selected = goals('y2').handoff
  const {checks,first} = lookup('y2',selected)
  const r = {key:selected,metrics:{checks,first},received:{key:selected},matches:[selected],agreement:true}
  assert.deepEqual(verifyReturn('y2',r),Array(3).fill('F27/left'))
  for(const metrics of [{checks:[108,...checks.slice(1)],first},{checks,first:'left'}])
    assert.throws(()=>verifyReturn('y2',{...r,metrics}))
  assert.throws(()=>verifyReturn('y2',{...r,received:{key:goals('y2').flow}}))
})
