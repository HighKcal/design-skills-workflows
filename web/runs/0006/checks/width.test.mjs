import assert from 'node:assert/strict'
import test from 'node:test'
import {bands} from './width.mjs'

test('a fractional edge and a lost name are different', () => {
  const viewport = (top,bottom,...text) => bands({top,bottom,text,height:640})
  assert.deepEqual(viewport(534,640.42,['A',584,611],['B',611,631]),{box:'part',words:'in'})
  assert.deepEqual(viewport(624,730,['A',674,700],['B',700,720]),{box:'part',words:'out'})
  assert.deepEqual(viewport(596,676,['A',613,637],['B',642,661]),{box:'part',words:'part'})
  assert.deepEqual(viewport(590,660,['A',635,645]),{box:'part',words:'part'})
})

test('touching the outside edge is not visible. A missing range is unresolved', () => {
  const item = (top,bottom) => bands({top,bottom,text:[['Label',top,bottom]],height:640})
  assert.deepEqual(item(-50,0), {box:'out',words:'out'})
  assert.deepEqual(item(640,690), {box:'out',words:'out'})
  assert.deepEqual(item(0,640), {box:'in',words:'in'})
  assert.deepEqual(bands({top:1,bottom:2,height:20,text:[]}),{box:'in',words:'unknown'})
  assert.throws(() => item(0,0))
  assert.throws(() => item(-2,Infinity))
})
