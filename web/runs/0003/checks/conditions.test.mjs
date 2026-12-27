import assert from 'node:assert/strict'
import test from 'node:test'
import {conditions,fields,ids,select} from './conditions.mjs'
import {matchConditions} from '../../../research/coverage.mjs'

test('each width gets keyboard and mouse, phone gets touch and file',()=>{
  for(const id of ids){
    const plan=conditions(id)
    const count=id.startsWith('fair')?72:60
    assert.equal(plan.length,count)
    assert.equal(matchConditions(fields,plan,plan.toReversed()).length,count)
    for(const mode of ['mouse','keyboard'])assert.equal(plan.filter(c=>c.mode===mode).length,24)
    for(const mode of ['touch','file'])assert.equal(plan.filter(c=>c.mode===mode&&c.width===390).length,6)
  }
})

test('quick captures and the larger matrix use the same task, width and input mode',()=>{
  for(const id of ids){
    const task=id.slice(0,-1)
    const full=conditions(id)
    const pair=select(task,[id,'--quick','--capture'])
    assert.equal(pair.length,2)
    assert.deepEqual(pair,full.filter(c=>c.engine==='chromium'&&c.width===390&&c.mode==='mouse'))
    assert.deepEqual(pair.map(c=>c.side).sort(),['after','before'])
    assert.throws(()=>select(task,['--quick','keyboard']))
  }
  assert.throws(()=>select('theatre',['fair2']))
  assert.throws(()=>select('theatre',['refusal']))
})

test('replacing a missing phone interaction with the opposite input is detected',()=>{
  const plan=conditions('fair1')
  const altered=plan.map(item=>item.mode==='touch'?{...item,mode:'mouse'}:item)
  assert.throws(()=>matchConditions(fields,plan,altered))
})
