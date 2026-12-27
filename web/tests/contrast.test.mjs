import assert from 'node:assert/strict'
import test from 'node:test'
import {contrast,luminance,opaqueRGB} from '../research/contrast.mjs'

test('only opaque sRGB triplets qualify for the simple calculation',()=>{
  for(const rgb of [['0',0,0],[1,2],[],new Array(3),[-1,0,1],[0,0,.5],[0,0,256],[0,0,0,1]])
    assert.throws(()=>luminance(rgb),/opaque/)
  for(const css of ['rgba(0,0,0,0.5)','rgb(45%, 0%, 0%)','rgb(0,345,0)','red','transparent','color(display-p3 1 0 0)'])
    assert.throws(()=>opaqueRGB(css),TypeError)
  assert.deepEqual(opaqueRGB('rgb(0, 240, 7)'),[0,240,7])
})

test('include the linear branch and compare before rounding',()=>{
  const white=[255,255,255],black=[0,0,0]
  assert.equal(luminance(black),0)
  assert.equal(luminance(white),1)
  assert.equal(luminance([255,0,0]),.2126)
  assert.ok(Math.abs(luminance([10,10,10])-10/255/12.92)<1e-12)
  assert.ok(Math.abs(luminance([11,11,11])-0.003346535763899161)<1e-12)
  assert.equal(contrast(white,black),21)
  assert.equal(contrast(black,white),21)
  assert.equal(contrast(black,black),1)
  assert.ok(contrast(white,[118,118,118])>4.5)
  const low=contrast(white,[119,119,119])
  assert.ok(low<4.5)
  assert.equal(low.toFixed(1),'4.5')
})
