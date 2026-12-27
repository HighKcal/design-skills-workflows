// Account for every delivery mode, engine, width, traversal and version.
// This is a diagnostic pairing, separate from the fixed, blinded design vote.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {matchConditions} from '../../../research/coverage.mjs'
import {ids,engines} from './conditions.mjs'

const sample=readFileSync(0,'utf8').trim().split(/\n/).filter(Boolean).map(line=>JSON.parse(line))
const plan=[]
for(const id of ids)for(const side of ['before','after'])for(const engine of engines)
  for(const width of [1440,390])for(const file of [false,true])
    for(const method of file?['blank','reload']:['blank','reload','back'])
      for(const repair of [false,true])plan.push({id,side,engine,width,file,method,repair})
const visited=matchConditions(Object.keys(plan[0]),plan,sample)
const steps=['initial','chosen','returned','repeated','recovered']
const describe=r=>Object.hasOwn(r,'distance')?[r.distance]:[r.duration,r.mask,r.selected]
const errors={}
const clean=()=>({count:0,returned:0,repeated:0,recovered:0,restored:0,reset:0,other:0})
const stats=[clean(),clean()]
let changedUnderRepair=0
const key=r=>JSON.stringify([r.id,r.side,r.engine,r.width,r.file,r.method])
const originals=new Map(visited.filter(r=>!r.repair).map(r=>[key(r),r]))
for(const row of visited){
  for(const key of steps)assert.equal(typeof row[key].consistent,'boolean')
  assert.ok(row.initial.consistent&&row.chosen.consistent)
  assert.deepEqual(describe(row.chosen),row.id.startsWith('fair')?[40,13,'12:00']:[50])
  const bucket=stats[Number(row.repair)]
  bucket.count++
  for(const key of steps.slice(2))if(!row[key].consistent){
    bucket[key]++
    const group=[row.repair?'study':'original',row.id,row.side,row.engine,row.file?'file':'http',row.method,key].join('/')
    errors[group]=(errors[group]??0)+1
  }
  const selected=JSON.stringify(describe(row.returned))
  if(selected===JSON.stringify(describe(row.initial)))bucket.reset++
  else if(selected===JSON.stringify(describe(row.chosen)))bucket.restored++
  else bucket.other++
  if(row.repair){
    const raw=originals.get(key(row))
    assert.ok(raw)
    assert.deepEqual(row.initial,raw.initial)
    assert.deepEqual(row.chosen,raw.chosen)
    if(selected!==JSON.stringify(describe(raw.returned)))changedUnderRepair++
  }
}
console.log(JSON.stringify({raw:stats[0],study:stats[1],changedUnderRepair,errors:Object.fromEntries(Object.entries(errors).sort())}))
