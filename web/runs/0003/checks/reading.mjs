import assert from 'node:assert/strict'
import {theatre} from '../frozen/bench/reference.mjs'

export const characters=theatre(100).rows.map(r=>r.name)

export function stageValues(distance,rows,speech){
  assert.ok(/거인/.test(speech),'Check the spoken verdict')
  return {distance,rows,leads:characters.filter(name=>speech.includes(name))}
}

export function expectedStage(distance){
  const state=theatre(distance)
  for(const row of state.rows)row.opening=row.height-row.delta
  return state
}

// Diagnostic residuals in CSS pixels. Derive scale anew from each rendered group.
// Never infer the reader's conclusion or a pass/fail verdict from these numbers.
export function measures(distance,observations){
  const {rows,leads}=theatre(distance)
  assert.equal(observations.length,rows.length)
  const scale=(field,value)=>{
    const pairs=observations.map((o,i)=>[field(o),value(rows[i])])
    assert.ok(pairs.every(pair=>pair.every(Number.isFinite)))
    return pairs.reduce((n,[a,b])=>n+a,0)/pairs.reduce((n,[a,b])=>n+b,0)
  }
  const body=scale(o=>o.figure,r=>r.height)
  const gauge=scale(o=>o.base+o.added,r=>r.height)
  const feet=observations.map(o=>o.foot)
  const error=(fn)=>Math.max(...observations.map((o,i)=>Math.abs(fn(o,rows[i]))))
  return {
    body,gauge,feet:Math.max(...feet)-Math.min(...feet),
    shape:error((o,r)=>o.figure-r.height*body),
    first:error((o,r)=>o.base-(r.height-r.delta)*gauge),
    gain:error((o,r)=>o.added-r.delta*gauge),
    crowns:observations.every((o,i)=>o.crown===leads.includes(rows[i].name)),
    boxes:observations
  }
}
