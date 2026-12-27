import {test} from 'node:test'
import assert from 'node:assert/strict'
import {coverPlan} from '../research/framing/cover.js'
import {regression} from '../research/framing/pixels/geometry.mjs'
import {marker,sheets} from '../research/framing/pixels/scenes.mjs'
import {inspect} from '../research/framing/pixels/measure.mjs'

test('cover boundaries and visibility agree with independent integer projections',()=>{
  const r=regression(coverPlan)
  assert.equal(r.crossProducts,20000)
  assert.equal(r.nearCoincident,10000)
  assert.ok(r.maxDiff<1e-8)
  assert.ok(0<r.insideN&&r.insideN<r.possibleN&&r.possibleN<r.crossProducts)
})

const trial=sheets[0].tests[0]
const [width,height]=trial.source
const testCase={...trial,origin:[0,0],cell:[0,0,width,height]}
const data={sheet:{name:'sample',viewport:{width,height},tests:[testCase]},engine:'fixture',dpr:1,key:'local'}
const frame={layout:[{rect:[0,0,width,height],rendering:'auto',position:'13% 94%',padding:[0,0]}]}
const png=marker(trial)
const read=bytes=>inspect(coverPlan,data,frame,bytes)[0]

test('the synthetic mask can distinguish a shift even when area is unchanged',()=>{
  const clean=read(png)
  assert.deepEqual(clean.observed,trial.keep)
  assert.equal(clean.count,clean.expected)
  assert.equal(clean.diff,0)
  const shifted=trial.keep.map((n,i)=>i%2?n:n+2)
  const wrong=read(marker({...trial,keep:shifted}))
  assert.equal(wrong.count,clean.count)
  assert.deepEqual(wrong.observed,shifted)
  assert.equal(wrong.diff,4*(trial.keep[3]-trial.keep[1]))
  assert.equal(wrong.error,2)
})

test('an incomplete, corrupt or differently scaled screenshot cannot stand in for the scene',()=>{
  const broken=Buffer.from(png)
  broken[44]^=1
  assert.throws(()=>read(broken))
  assert.throws(()=>read(png.subarray(0,png.length-12)))
  assert.throws(()=>inspect(coverPlan,{...data,dpr:2},frame,png),/DPR or viewport/)
})
