// Decode the submitted one-line formats without consulting their current state.
// An unrecognized style needs inspection. The fixed rules allow equivalent formatting.
import assert from 'node:assert/strict'
import { sessions } from '../frozen/bench/reference.mjs'

export function readCopy(source) {
  assert.equal(typeof source,'string')
  assert.ok(source.trim() && !/[\r\n\u2028\u2029]/.test(source),'Expected exactly one nonempty line')
  const line=source.normalize('NFKC').replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').toLowerCase()
  const clocks=[...line.matchAll(/\b(1[0-2])[:.](\d\d)\b(?:\s*([ap])\.?m\.?)?/g)]
  assert.equal(clocks.length,2,'Inspect clock notation')
  const [start,end]=clocks.map(([,hour,minute,period])=>{
    if(period)assert.equal(period,hour==='12'?'p':'a','Wrong half day for this programme')
    assert.ok(Number(minute)<60,'Minute out of range')
    return hour+':'+minute
  })
  assert.match(line,/\bmarbling in motion\b/,'Missing demo name')
  const withoutTimes=clocks.reduce((s,m)=>s.replace(m[0],' '),line)
  const amounts=[...withoutTimes.matchAll(/\b\d+\b/g)].map(m=>Number(m[0]))
  assert.equal(amounts.length,1,'Inspect total minutes')
  const names=[]
  for(const [name] of sessions){
    const found=[...line.matchAll(new RegExp('\\b'+name.toLowerCase()+'\\b','g'))]
    assert.ok(found.length<=1,'Repeated session name')
    if(found.length)names.push(name)
  }
  return {start,end,total:amounts[0],names}
}

export function checkCopy(line,expected,index) {
  assert.ok(expected.names.length>0)
  const {start,end,total}=expected.rows[index]
  const actual=readCopy(line)
  assert.deepEqual(actual,{start,end,total,names:expected.names})
  return actual
}
