// Report observed differences, never convert silhouette height into design votes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {matchConditions} from '../../../research/coverage.mjs'
import {theatre} from '../frozen/bench/reference.mjs'

const trace=readFileSync(0,'utf8').trim().split(/\n/).filter(Boolean).map(line=>JSON.parse(line))
const plan=[]
for(const id of ['theatre1','theatre2'])for(const side of ['before','after'])
  for(const engine of ['chromium','firefox','webkit'])for(const width of [1440,390,768,320])
    for(const distance of [100,80,50,60])plan.push({id,side,engine,width,distance})
const visited=matchConditions(['id','side','engine','width','distance'],plan,trace)
const levels=[1,16,32,64,128]
const read=(o,min)=>min===1?o:o.levels.find(v=>v.min===min).extent
const spread=v=>Math.max(...v)-Math.min(...v)
for(const id of ['theatre1','theatre2'])for(const side of ['before','after']){
  const rows=visited.filter(row=>row.id===id&&row.side===side)
  const out={id,side,scenes:rows.length,retries:0,unresolvedMarkers:0,results:[]}
  for(const {distance,expected,ink,lines} of rows){
    assert.equal(ink.length,3)
    assert.equal(lines.length,id==='theatre2'?3:0)
    assert.deepEqual(expected,theatre(distance).rows.map(r=>r.height))
    for(const item of [...ink,...lines]){
      assert.ok([1,2,3].includes(item.attempt))
      out.retries+=item.attempt-1
    }
    for(const item of ink)assert.equal(item.status,'pixels-changed')
    out.unresolvedMarkers+=lines.filter(v=>v.status!=='pixels-changed').length
  }
  for(const min of levels){
    const result={min,extentAbsent:0,weakMarkers:0,feet:0,residual:0,tie:0,order:0}
    for(const {ink,expected,lines} of rows){
      result.weakMarkers+=lines.filter(x=>x.status==='pixels-changed'&&!read(x,min)).length
      const extents=ink.map(x=>read(x,min))
      if(extents.some(x=>!x)){result.extentAbsent++;continue}
      const heights=extents.map(x=>x.height)
      const scale=heights.reduce((a,b)=>a+b)/expected.reduce((a,b)=>a+b)
      const residual=Math.max(...heights.map((h,i)=>Math.abs(h-scale*expected[i])))
      result.residual=Math.max(residual,result.residual)
      result.feet=Math.max(result.feet,spread(extents.map(x=>x.bottom)))
      let reversed=false
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        if(expected[i]===expected[j])result.tie=Math.max(result.tie,Math.abs(heights[i]-heights[j]))
        if(expected[i]>expected[j]&&heights[i]<=heights[j])reversed=true
      }
      if(reversed)result.order++
    }
    out.results.push(result)
  }
  console.log(JSON.stringify(out))
}
