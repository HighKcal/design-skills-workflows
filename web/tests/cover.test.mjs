import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {coverPlan} from '../research/framing/cover.js'

test('a point may be visible but a complete subject may require a different shape',()=>{
  const subject=[1500,1000]
  const a=coverPlan(subject,[4,5],[100,80,750,800])
  assert.deepEqual(a.visible,[350,0,1150,1000])
  assert.equal(a.inside,false)
  assert.equal(a.possible,true)
  assert.equal(a.axis,'x')
  assert.equal(a.ranges[0][0],0)
  assert.ok(Math.abs(a.ranges[0][1]-100/7)<1e-12)
  assert.deepEqual(a.ranges[1],[0,100])
  assert.equal(coverPlan(subject,[4,5],[100,80,750,800],a.midpoint).inside,true)
  const b=coverPlan(subject,[4,5],[100,80,1300,800])
  assert.equal(b.possible,false)
  assert.equal(b.midpoint,null)
  assert.deepEqual(b.ranges,[null,[0,100]])
  assert.ok(coverPlan(subject,[4,5],[700,300,710,350]).inside)
})

test('same ratio, exact fits, subpixel dimensions and the vertical axis',()=>{
  const all=coverPlan([700,900],[3.5,4.5],[0,0,700,900],[0,100])
  assert.deepEqual(all.visible,[0,0,700,900])
  assert.equal(all.axis,null)
  const exact=coverPlan([700,900],[3.5,2.25],[0,120,700,570])
  assert.ok(exact.possible)
  assert.equal(exact.axis,'y')
  assert.deepEqual(exact.ranges[1],[120/450*100,120/450*100])
  assert.ok(coverPlan([700,900],[3.5,2.25],[0,120,700,570],exact.midpoint).inside)
  assert.equal(coverPlan([700,900],[3.5,2.25],[0,120,700,570.001]).possible,false)
  assert.ok(coverPlan([1300,897],[1300,897],[0,0,1300,897]).inside)
  assert.equal(coverPlan([1300,897],[325,897/4],[0,0,1300,897]).axis,null)
})

test('reject invalid, incomplete and off-source inputs explicitly',()=>{
  const good=[[800,600],[2,3],[30,20,90,90],[10,90]]
  for(const [index,values] of [
    [0,[[0,40],[2,Infinity],[-1,2],[],[10,10,2]]],
    [1,[[4,NaN],[0,1],Array(2),[3,'4']]],
    [2,[[0,0,1],[30,20,10,90],[20,20,20,20],[-1,0,10,10],[0,0,801,600],[0,0,800,601],Array(4)]],
    [3,[[-0.1,45],[80,101],[90],Array(2),null]]
  ])for(const value of values)assert.throws(()=>coverPlan(...good.with(index,value)),TypeError)
})

test('percentage bounds agree with an independent projection across shapes and placements',()=>{
  let checked=0
  for(const [w,h] of [[9,5],[5,9],[300,300],[1300,889],[943,1300]])
    for(const [a,b] of [[4,5],[1,1],[16,9],[9,16],[3,1],[w,h],[125.5,441.25]])
      for(const [l,t,r,bottom] of [[0,0,1,1],[0,0,.12,.19],[.52,.33,.81,.45],[.7,.8,1,1],[.1,.15,.6,.88]]){
        const keep=[w*l,h*t,w*r,h*bottom]
        for(let x=0;x<=100;x+=5){
          const y=100-x
          const plan=coverPlan([w,h],[a,b],keep,[x,y])
          // Compute displayed widths from the binding edge, then map both endpoints.
          const imageWidth=Math.max(a,b*w/h),imageHeight=Math.max(b,a*h/w)
          const left=(a-imageWidth)*x/100, top=(b-imageHeight)*y/100
          const expected=left+l*imageWidth>=-1e-8&&left+r*imageWidth<=a+1e-8&&
            top+t*imageHeight>=-1e-8&&top+bottom*imageHeight<=b+1e-8
          assert.equal(plan.inside,expected)
          assert.equal(plan.possible,(r-l)*imageWidth<=a+1e-8&&(bottom-t)*imageHeight<=b+1e-8)
          if(plan.possible){
            const [p,q]=plan.ranges
            for(const xy of [[p[0],q[0]],plan.midpoint,[p[1],q[1]]]){
              assert.ok(coverPlan([w,h],[a,b],keep,xy).inside)
            }
          }
          checked++
        }
      }
  assert.equal(checked,3675)
})

test('standalone CLI accepts an optional current position and reports bad input',()=>{
  const run=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../research/framing/cover.js',import.meta.url)),...args],{encoding:'utf8'})
  const ob=run('1500,1000','4,5','100,80,750,800','10,50')
  assert.equal(ob.status,0,ob.stderr)
  assert.equal(JSON.parse(ob.stdout).inside,true)
  assert.equal(JSON.parse(run('1500,1000','4,5','100,80,750,800').stdout).inside,false)
  for(const args of [[],['12,','4,5','1,2,3,4'],['20,10','4,5','1,2,3,4','','4']])
    assert.equal(run(...args).status,1)
})

test('numerical edge cases do not make the current view contradict the recommendation',()=>{
  const source=[320,120]
  const cases=[
    [[179.999999999998,120],[70,12,250,108]],
    [[137.99999999999886,120],[118,10,256,90]]
  ]
  for(const [box,area] of cases){
    const state=coverPlan(source,box,area)
    assert.equal(state.possible,!!state.midpoint)
    if(state.inside)assert.ok(state.possible)
    if(state.possible)assert.ok(coverPlan(source,box,area,state.midpoint).inside)
  }
})

test('rounding the position can cut off a narrow target on a wide source',()=>{
  const args=[[4096,120],[180,120],[3699,12,3875,108]]
  const chosen=coverPlan(...args)
  assert.ok(chosen.possible)
  assert.ok(coverPlan(...args,chosen.midpoint).inside)
  for(const i of [94,95])assert.equal(coverPlan(...args,[i,50]).inside,false)
})
