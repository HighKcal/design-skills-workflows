import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decide } from './decision.mjs'

const neutral={required:true,continuity:true}
const pair=(a='tie',b='tie')=>({
  before:{...neutral},after:{...neutral},ease:[a,'tie',a],fit:[b,b,'tie']
})
const fixture=()=>({journal1:pair('after'),journal2:pair(),stock1:pair(),stock2:pair('after')})
const check=(values,verdict)=>assert.equal(decide(values).verdict,verdict)

test('corroboration across products supports a scoped adoption',()=>check(fixture(),'adopt'))
test('replicating only one task is insufficient even with a strong visual fit',()=>{
  const p=fixture()
  p.journal2=pair('after','after')
  p.stock2=pair('tie','after')
  check(p,'hold')
  assert.equal(decide(p).results.stock2,'neutral')
})
test('pure technical gains cannot stand in for a visible benefit',()=>{
  const p=fixture()
  for(const row of Object.values(p)){
    row.before.continuity=false
    row.ease=['tie','before','after']
  }
  check(p,'hold')
})
test('one experienced regression cannot be offset by three gains',()=>{
  for(const key of ['required','continuity']){
    const p=fixture()
    for(const k of Object.keys(p))p[k]=pair('after','after')
    p.stock1.after[key]=false
    check(p,'keep')
  }
  const p=fixture()
  p.journal1=pair('after','before')
  check(p,'keep')
})
test('missing evidence, both weak or both failing requires clarification',()=>{
  for(const choice of ['weak','unknown']){
    const p=fixture()
    p.journal2=pair(choice)
    check(p,'hold')
  }
  for(const value of [false,null]){
    const p=fixture()
    p.stock1.before.required=p.stock1.after.required=value
    check(p,'hold')
  }
})
test('a repaired failure can support the second task when the first has a user-facing gain',()=>{
  const p=fixture()
  p.stock2=pair()
  p.stock2.before.continuity=false
  check(p,'adopt')
})
test('do not quietly drop repetitions or substitute a preference count',()=>{
  const p=fixture()
  delete p.stock1
  assert.throws(()=>decide(p))
  const invalid=fixture()
  invalid.stock2.ease=['after','after']
  assert.throws(()=>decide(invalid))
})
