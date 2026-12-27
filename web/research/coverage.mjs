// Check the identity of each planned trace. A second run of one condition
// cannot stand in for a missing condition, even when both files have N rows.
import assert from 'node:assert/strict'

function composite(fields,row){
  return JSON.stringify(fields.map(name=>{
    const value=row[name]
    assert.ok(typeof value==='boolean'||typeof value==='string'||Number.isFinite(value),
      'Missing or invalid condition '+name)
    return value
  }))
}

export function matchConditions(fields,plan,observed){
  assert.ok(fields.length && new Set(fields).size===fields.length,'Invalid key fields')
  const waiting=new Set()
  for(const condition of plan){
    const id=composite(fields,condition)
    if(waiting.has(id))throw Error('Repeated planned condition '+id)
    waiting.add(id)
  }
  assert.ok(waiting.size,'Empty plan')
  const matched=new Map()
  for(const row of observed){
    const id=composite(fields,row)
    if(matched.has(id))throw Error('Repeated trace '+id)
    if(!waiting.delete(id))throw Error('Unplanned trace '+id)
    matched.set(id,row)
  }
  if(waiting.size)throw Error('Missing '+waiting.size+' traces, including '+waiting.values().next().value)
  return [...matched.values()]
}

export function requireObservations(actual,expected,context){
  assert.ok(actual && typeof actual==='object' && !Array.isArray(actual),context)
  assert.deepEqual(Object.keys(actual).sort(),[...expected].sort(),context)
  for(const key of expected)assert.ok(actual[key]!==undefined && actual[key]!==null,context+' '+key)
}
