import assert from 'node:assert/strict'
import {durations,fair,sessions,starts,time} from '../frozen/bench/reference.mjs'

// One checkbox changes at a time within each duration. The first state is the default.
export const combinations=durations.flatMap(duration=>
  Array.from({length:16},(_,i)=>({duration,mask:15^(i^(i>>1))})))

export function snapshot(duration,mask){
  const target=fair(duration,mask)
  if(!mask)return {duration,names:[],best:[],prompt:true}
  return target
}

// Tables and charts may represent excluded cells differently. Check each counted
// session, including a value of zero. Inspect exclusions and the prompt separately.
export function comparable(read){
  const {duration,names,best,prompt,rows}=read
  if(!names.length)return {duration,names,best,prompt}
  return {duration,names,best,rows}
}

export function keyForNames(names){
  const known=sessions.map(([name])=>name)
  assert.ok(new Set(names).size===names.length && names.every(name=>known.includes(name)))
  return names.reduce((mask,name)=>mask|(1<<known.indexOf(name)),0)
}

export function diagram(read,expected){
  assert.equal(read.columns.length,4)
  const {columns}=read
  const scale=read.scale
  assert.ok(Number.isFinite(scale)&&scale>0)
  const deviations=[]
  const alignments=[]
  const partErrors=[]
  for(const [i,column] of columns.entries()){
    assert.equal(column.time,time(starts[i]))
    const {total,parts}=expected.rows[i]
    deviations.push(Math.abs(column.length-total*scale))
    alignments.push(Math.abs(column.offset))
    for(const [name] of sessions){
      const value=column.segments[name]??0
      const expectedPart=parts[name]??0
      partErrors.push(Math.abs(value-scale*expectedPart))
    }
  }
  const max=values=>{
    assert.ok(values.every(Number.isFinite))
    return Math.max(...values)
  }
  return {total:max(deviations),part:max(partErrors),offset:max(alignments)}
}
