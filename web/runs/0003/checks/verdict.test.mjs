import assert from 'node:assert/strict'
import {test} from 'node:test'
import {groups} from '../frozen/bench/decision.mjs'
import {translate,table,evaluate} from './verdict.mjs'

function record(){
  return Object.fromEntries(groups.map(id=>[id,{
    A:{working:true,graphic:true},B:{working:true,graphic:true},
    judges:[390,1440].flatMap(width=>['A','B'].map((first,i)=>({
      id:id[0]+id.at(-1)+'x'+(i+(width===390?1:3)),first,width,
      clarity:'A',craft:'A',taste:'tie',A:[true,true,true],B:[null,true,false]
    })))
  }]))
}

test('sealed votes, answers and technical checks swap together, while order and ties survive',()=>{
  const input=record()
  assert.equal(table(input)[0],'| theatre1 | t1x1 | A | 390 | A | A | 동률 | ○○○ | ?○× |')
  const one=evaluate(input,['before','after'])
  assert.equal(one.primary.verdict,'keep')
  assert.deepEqual(one.sequence.clarity,{first:8,second:8,other:0})
  assert.equal(one.sequence.taste.other,16)
  assert.deepEqual(one.primary.results.fair2.answers.after,[0,4,0])
  const reverse=['after','before']
  assert.equal(evaluate(input,reverse).primary.verdict,'adopt')
  input.fair2.A.working=false
  const review=evaluate(input,reverse)
  assert.equal(review.primary.verdict,'keep')
  assert.equal(review.inPageOnly.verdict,'adopt')
  assert.equal(input.fair2.A.working,false)
})

test('reject repeated reviewers, invalid options and unbalanced first widths',()=>{
  const order=['after','before']
  for(const change of [
    p=>p[1].id=p[2].id,
    p=>p[0].first='tie',
    p=>p[0].clarity='after',
    p=>p[0].width=1440,
    p=>p[0].B[0]='unknown'
  ]){
    const input=record()
    change(input.theatre1.judges)
    assert.throws(()=>evaluate(input,order))
  }
  assert.throws(()=>translate(record(),['before','before']))
})
