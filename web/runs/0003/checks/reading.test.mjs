import assert from 'node:assert/strict'
import test from 'node:test'
import {expectedStage,stageValues,measures} from './reading.mjs'

const expected=expectedStage(60)
const boxes=expected.rows.map(({name,height,opening,delta})=>({
  figure:height*5,foot:320,base:opening*3,added:delta*3,crown:expected.leads.includes(name)
}))

test('different horizontal and vertical scales with two accurate leaders',()=>{
  assert.deepEqual(stageValues(60,expected.rows,'고양이와 병아리가 함께 거인이에요!'),expected)
  const {body,gauge,shape,first,gain,crowns,feet}=measures(60,boxes)
  assert.deepEqual([body,gauge,shape,first,gain,crowns,feet],[5,3,0,0,0,true,0])
})

test('identical totals can hide switched growth, a shifted foot and a missing crown',()=>{
  const altered=structuredClone(boxes)
  altered[1].base-=15
  altered[1].added+=15
  altered[1].foot+=3
  altered[2].crown=false
  const {shape,first,gain,crowns,feet}=measures(60,altered)
  assert.deepEqual([shape,first,gain,crowns,feet],[0,15,15,false,3])
})

test('an incomplete spoken verdict is visible even with correct numeric rows',()=>{
  assert.notDeepEqual(stageValues(60,expected.rows,'병아리가 거인이에요!'),expected)
  assert.throws(()=>stageValues(60,expected.rows,''))
})
