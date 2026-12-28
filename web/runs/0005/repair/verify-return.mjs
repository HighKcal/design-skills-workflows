// Re-read every TXT independently of the displayed job. Do not classify restored
// values by the last departure alone, since a partial pair may never have existed.
import assert from 'node:assert/strict'
import {readFile,readdir,realpath} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases,engines,lookup,same} from '../checks/facts.mjs'
import {digest} from '../checks/receipts.mjs'
import {modes} from './passage.mjs'
import {inventory,confirmCopy,sites} from './workspace.mjs'
import {agreement,classification,identify} from './jobs.mjs'
import {sync,guides} from './sync.mjs'
import {orders,plan,target,alternative} from './return.mjs'
import {methods,pauses,length,wanted} from './burst.mjs'
import {paced} from './pending.mjs'

async function bytes(file) {
  assert.equal(await realpath(file),file)
  return readFile(file)
}

export function navigation(trip) {
  const {before,after,persisted}=trip
  for (const mark of [before,after]) {
    assert.equal(mark.phase,'complete')
    assert.ok(Number.isFinite(mark.start))
    assert.ok(mark.returns.every(v=>typeof v==='boolean'))
  }
  if (!persisted) assert.ok(after.start>before.start)
  assert.equal(persisted,after.start===before.start)
  assert.deepEqual(after.returns,persisted?[...before.returns,true]:[false])
}

export function view(site,ref,row) {
  const pair=site.slice(1)
  lookup(pair,row.key)
  assert.ok(Array.isArray(row.key) && Array.isArray(row.shown))
  const actual=lookup(pair,row.shown)
  if (guides[site]) {
    assert.deepEqual(row.readings,actual.checks)
    assert.equal(row.first,actual.first)
    assert.ok(ref.lids[row.paint])
    assert.deepEqual(ref.lids[row.paint],row.art)
    assert.equal(typeof row.checked,'boolean')
    assert.equal(typeof row.lines,'boolean')
  } else {
    assert.equal(row.checked,undefined)
    assert.equal(row.lines,undefined)
    assert.deepEqual(row.count,actual.counts)
    assert.deepEqual(row.fish,actual.fish)
    assert.deepEqual(row.art,row.shown)
  }
}

export function journey(mode,r) {
  assert.ok(orders.includes(r.order))
  const end=target(r.site)
  const first=guides[r.site]?['F17','right']:['물수제비',r.site==='bx1'?50:70]
  const i=Number(r.order[0])
  assert.deepEqual(r.steps,[first,first.with(i,end[i]),end])
  assert.deepEqual(r.departure.key,end)
  assert.ok(agreement(r.departure).display && agreement(r.departure).guide)
  if (guides[r.site]) assert.equal(r.departure.checked,r.site!=='by1')
  assert.deepEqual(r.first.before.returns,[])
  navigation(r.first)
  assert.deepEqual(r.late.stamp,r.first.after)
  if (mode==='paused') {
    for (const name of ['repeat','changed','second','final']) assert.equal(r[name],undefined)
    const pending=r.first.pending
    assert.equal(pending.stamp.phase,'interactive')
    assert.deepEqual(pending.stamp.returns,[])
    assert.equal(pending.stamp.start,r.first.after.start)
    return {early:pending,late:r.late}
  }
  assert.equal(r.first.pending,undefined)
  navigation(r.second)
  assert.deepEqual(r.final.stamp,r.second.after)
  assert.equal(r.first.after.start,r.second.before.start)
  assert.deepEqual(r.first.after.returns,r.second.before.returns)
  if (mode==='loop') {
    assert.equal(r.repeat,undefined)
    assert.equal(r.changed,undefined)
    assert.deepEqual(r.late.stamp,r.second.before)
    return {late:r.late,final:r.final}
  }
  assert.deepEqual(r.repeat.stamp,r.late.stamp)
  assert.deepEqual(r.repeat.key,r.late.key)
  assert.deepEqual(r.changed.key,alternative(r.site,r.late.key))
  assert.deepEqual(r.changed.stamp,r.second.before)
  return {late:r.late,repeat:r.repeat,changed:r.changed,final:r.final}
}

async function inspect(folder,mode,r,ref) {
  const dir=join(folder,r.id)
  const expected=[]
  view(r.site,ref,r.departure)
  const jobs=journey(mode,r)
  for (const [id,row] of Object.entries(jobs)) {
    assert.equal(row.id,id)
    view(r.site,ref,row)
    const name=id+'.txt'
    const data=await bytes(join(dir,name))
    assert.deepEqual(identify(r.site.slice(1),{bytes:data,name:row.file.name}),row.file)
    expected.push(name)
    if (r.order==='01' && (id==='late' || (id==='final' && mode==='loop'))) {
      assert.equal(digest(await bytes(join(dir,id+'.png'))),row.screen)
      expected.push(id+'.png')
    } else assert.equal(row.screen,undefined)
  }
  assert.deepEqual((await readdir(dir)).sort(),expected.sort())
  return Object.keys(jobs).length
}

const count=(xs,f)=>xs.filter(f).length
// "Repeat" asks for the checked job after return. A deliberate edit has a new
// target. Using the initial departure for either would classify valid edits as loss.
export function expected(r,id) {
  if (id==='early' || id==='late') return {steps:r.steps,checked:r.departure.checked}
  const steps=[...r.steps,r.late.key]
  if (id==='repeat') return {steps,checked:r.late.checked}
  if (id==='changed') return {
    steps:[...steps,alternative(r.site,r.late.key)],checked:r.late.checked
  }
  assert.equal(id,'final')
  if (r.changed) steps.push(r.changed.key)
  return {steps,checked:(r.changed??r.late).checked}
}

export function analyse(rows) {
  const summary={}
  for (const id of ['early','late','repeat','changed','final']) {
    const items=rows.map(r=>[id==='early'?r.first.pending:r[id],r]).filter(([job])=>job)
    if (!items.length) continue
    const labels=items.map(([job,r])=>classification(job.key,expected(r,id).steps))
    const list=items.map(([j])=>j)
    const gu=items.filter(([,r])=>guides[r.site])
    summary[id]={
      total:list.length,
      order:['last','initial','earlier','unvisited'].map(tag=>count(labels,value=>value===tag)),
      display:count(list,j=>agreement(j).display),file:count(list,j=>agreement(j).file),
      guide:[count(gu,([j])=>agreement(j).guide),gu.length],
      keptGuide:count(gu,([j,r])=>j.checked===expected(r,id).checked),
      agree:count(list,j=>Object.values(agreement(j)).every(Boolean))
    }
  }
  const first=count(rows,r=>r.first.persisted)
  const second=count(rows,r=>r.second?.persisted)
  const reloadedThenRestored=count(rows,r=>!r.first.persisted && r.second?.persisted)
  const once=count(rows,r=>r.requests?.filter(u=>u==='/index.html').length===1)
  return {first,second,reloadedThenRestored,once,...summary}
}

export function sequence(r) {
  const {changes,at}=r.events
  assert.equal(changes.length,length)
  assert.equal(r.raw.length,2)
  assert.notEqual(r.raw[0],r.raw[1])
  let prev=0
  for (const [i,e] of changes.entries()) {
    assert.equal(e.trusted,true)
    assert.equal(e.value,r.raw[1-i%2])
    assert.ok(prev<=e.ms && e.ms<=at)
    prev=e.ms
  }
  return at-prev
}

// Independently decode the two values used by the alternating sequence.
// Never count a job with another product, second field or ruler setting as saved.
export function lastEntry(r) {
  const {site,raw,events,trip}=r
  const expected=guides[site]?['F17','F18']:site==='bx1'?['0','1']:['물수제비','물장구']
  assert.deepEqual(raw,expected)
  const other=guides[site]?(site==='ay2'?'Right':'right'):(site==='bx1'?'50':'70')
  const value=events.saved
  assert.deepEqual(trip.after.saved,value,'Inspect the entry before and after navigation separately')
  if (value===null) return false
  const first=value.values[0]
  assert.ok(expected.includes(first))
  assert.deepEqual(value,{site,values:[first,other],guides:guides[site]?site==='by1':null})
  return first===expected[1]
}

function referenceSet(subset,refs) {
  assert.deepEqual(Object.keys(refs).sort(),subset.toSorted())
  for (const site of subset) if (guides[site]) {
    const images=refs[site].lids
    assert.ok(Object.keys(images).every(s=>/^[0-9a-f]{64}$/.test(s)))
    assert.deepEqual(Object.values(images),cases.y.map(r=>r.key))
  }
}

async function burst(root,d) {
  const {engine,version,refs,records}=d
  const ids=sites.flatMap(s=>methods.flatMap(m=>pauses.map(p=>[s,m,p].join('-'))))
  assert.deepEqual(records.map(r=>r.id),ids)
  referenceSet(sites,refs)
  for (const s of sites) for (const m of methods) await confirmCopy(root,s,m,paced(m))
  for (const r of records) {
    assert.equal(r.id,[r.site,r.method,r.pause].join('-'))
    const start=guides[r.site]?['F17','right']:['물수제비',r.site==='bx1'?50:70]
    assert.deepEqual(r.target,wanted(r.site,start))
    sequence(r)
    assert.ok(r.errors.every(e=>e.name==='SecurityError' && /replaceState/i.test(e.message)))
    assert.deepEqual(r.trip.before.returns,[])
    navigation(r.trip)
    assert.equal(r.late.id,'late')
    assert.deepEqual(await readdir(join(root,r.id)),['late.txt'])
    assert.deepEqual(r.late.stamp,r.trip.after)
    view(r.site,refs[r.site],r.late)
    const data=await bytes(join(root,r.id,'late.txt'))
    assert.deepEqual(identify(r.site.slice(1),{bytes:data,name:r.late.file.name}),r.late.file)
  }
  const results={}
  for (const m of methods) for (const p of pauses) {
    const list=records.filter(r=>r.method===m && r.pause===p)
    const delta=list.map(sequence)
    results[m+p]={
      range:[Math.min(...delta),Math.max(...delta)],
      elapsedMax:Math.max(...list.map(r=>r.events.at-r.events.changes[0].ms)),
      recorded:count(list,lastEntry),
      firstDifference:list.map(r=>r.events.changes.findIndex(e=>e.value!==e.saved)+1 || null),
      agree:count(list,r=>Object.values(agreement(r.late)).every(Boolean)),
      restored:count(list,r=>same(r.target,r.late.key)),
      exact:count(list,r=>same(r.target,r.late.key) && Object.values(agreement(r.late)).every(Boolean)),
      errors:count(list,r=>r.errors.length>0)
    }
  }
  return {engine,version,mode:'burst',visits:ids.length,files:ids.length,results}
}

export async function verify(folder) {
  assert.match(folder,/^work\/0005\/(back|burst)-[\w-]+$/)
  const root=resolve(folder)
  const d=JSON.parse(await bytes(join(root,'results.json')))
  const {mode,engine,version,refs,records}=d
  assert.ok(engines.includes(engine) && version)
  assert.deepEqual(d.baseline,await inventory())
  if (folder.startsWith('work/0005/burst-')) return burst(root,d)
  assert.ok(modes.includes(mode))
  if (['enabled','disabled','loop'].includes(mode)) assert.equal(engine,'chromium')
  const {subset,arms}=plan(mode)
  referenceSet(subset,refs)
  for (const site of subset) {
    for (const arm of arms) await confirmCopy(root,site,arm,sync(arm,mode==='paused'))
  }
  const ids=subset.flatMap(s=>arms.flatMap(a=>orders.map(o=>[s,a,o].join('-'))))
  assert.deepEqual(records.map(r=>r.id),ids)
  let files=0
  for (const r of records) {
    assert.equal(r.id,[r.site,r.arm,r.order].join('-'))
    if (['enabled','disabled','loop'].includes(mode)) {
      for (const path of ['/index.html','/style.css','/main.js','/away.html'])
        assert.ok(r.requests.includes(path))
      if (mode==='loop') assert.ok(count(r.requests,v=>v==='/away.html')>=9)
    } else assert.equal(r.requests,undefined)
    files+=await inspect(root,mode,r,refs[r.site])
  }
  const results=Object.fromEntries(arms.map(a=>[a,analyse(records.filter(r=>r.arm===a))]))
  return {engine,version,mode,visits:records.length,files,results}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  assert.ok(process.argv.length>2)
  for (const folder of process.argv.slice(2)) console.log(JSON.stringify(await verify(folder)))
}
