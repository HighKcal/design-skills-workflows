import assert from 'node:assert/strict'
import { readFile, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { routes } from './run.mjs'

const modes=['lab','file','plain','noStore']
const engines=['chromium','firefox','webkit']
const key=({mode,wrapper,layout,policy,order,placement='end'})=>
  [mode,wrapper,layout[0],layout[1],policy,order,placement].join(' ')
const jobs=new Set(routes().flatMap(r=>modes.map(mode=>key({...r,mode}))))
assert.equal(jobs.size,448)

// Decode the physical choice from raw values again, independently of run.mjs.
export function code(pair) {
  const [cut,paper]=pair
  assert.equal(pair.length,2)
  assert.ok(cut==='circle'||cut==='triangle')
  assert.ok(paper==='ivory'||paper==='mint')
  return (cut==='circle'?'0':'1')+(paper==='ivory'?'0':'1')
}

export function checkTrial(r) {
  const {before,prior,order,after}=r
  assert.ok(jobs.has(key(r)),key(r))
  assert.equal(code(before.pair),'11')
  const middle=order==='01'?'10':'01'
  assert.equal(code(prior),middle)
  assert.deepEqual(before.trace.filter(t=>t.event==='change').map(t=>code(t.values)),[middle,'11'])
  assert.equal(code(before.trace.find(t=>t.event==='rendered').values),'00')
  assert.equal(before.summary,'triangle / mint')
  const last=after.trace.findLast(t=>t.event==='show')
  assert.ok(last)
  assert.equal(last.navigation,r.navigation)
  assert.equal(last.persisted,r.persisted)
  const rendered=after.trace.findLast(t=>t.event==='rendered')
  assert.deepEqual(rendered.values,after.pair)
  assert.equal(rendered.summary,after.summary)
  const actual=code(after.pair)
  assert.equal(after.summary,after.pair.join(' / '))
  assert.equal(r.file,after.summary)
  assert.equal(r.match,true)
  if(r.policy==='render') assert.equal(actual,code(last.values))
  if(r.policy==='history') assert.equal(actual,'11')
  if(r.policy==='reset') assert.equal(actual,'00')
  const expected={'11':'last','00':'initial',[middle]:'middle'}[actual]??'new'
  assert.equal(r.status,expected)
  return actual
}

export function checkBatch(rows) {
  const remaining=new Set(jobs)
  const {engine,version}=rows[0]
  assert.ok(engines.includes(engine))
  assert.ok(version)
  for(const r of rows){
    assert.equal(r.engine,engine)
    assert.equal(r.version,version)
    assert.ok(remaining.delete(key(r)),key(r))
    checkTrial(r)
  }
  assert.equal(remaining.size,0)
  return engine
}

// Show all four classes. A consistent receipt alone cannot establish restoration.
function report(rows) {
  const by={}
  for(const r of rows){
    const bucket=[r.engine,r.mode,r.wrapper,r.placement??'end',r.policy].join(' ')
    const line=by[bucket]??={initial:0,middle:0,new:0,last:0}
    line[r.status]++
  }
  console.log('engine transport wrapper placement policy | initial middle new last')
  for(const bucket of Object.keys(by).sort()) console.log(bucket,'|',...Object.values(by[bucket]))
  console.log('pageshow.persisted',rows.filter(r=>r.persisted).length,
    'different time origin',rows.filter(r=>r.recreated).length,'of',rows.length)
  for(const placement of ['end','inside','outside']){
    const filtered=rows.filter(r=>(r.placement??'end')===placement)
    for (const policy of ['render','history','reset']){
      const group=filtered.filter(r=>r.policy===policy)
      if(!group.length)continue
      console.log(placement,policy,group.length,
        ...['initial','middle','new','last'].map(x=>x+'='+group.filter(r=>r.status===x).length))
    }
  }
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const rows=[]
  const remaining=new Set(engines)
  for(const folder of process.argv.slice(2)){
    assert.match(folder,/^work\/multiple-return\/trial-[\w-]+$/)
    const file=join(folder,'results.json')
    assert.equal(await realpath(file),resolve(file))
    const data=JSON.parse(await readFile(file,'utf8'))
    assert.ok(remaining.delete(checkBatch(data)))
    rows.push(...data)
  }
  assert.equal(remaining.size,0)
  report(rows)
}
