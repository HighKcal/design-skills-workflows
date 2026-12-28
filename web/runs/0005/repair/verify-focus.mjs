// Evidence checks precede the summaries. A changed outcome is not a malformed run.
import assert from 'node:assert/strict'
import {readFile,realpath} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {engines,lookup} from '../checks/facts.mjs'
import {digest} from '../checks/receipts.mjs'
import {condition,trials} from './intent.mjs'
import {course} from './focus.mjs'
import {radio,variants} from './radio.mjs'
import {sites,inventory,confirmCopy} from './workspace.mjs'

export function complete(actual,expected) {
  assert.equal(new Set(expected).size,expected.length)
  assert.deepEqual(actual.toSorted(),expected.toSorted())
}

function step(key,next,column) {
  assert.notEqual(next[column],key[column])
  assert.equal(next[1-column],key[1-column])
}

export function reading(row,width,height) {
  assert.deepEqual(row.viewport,[width,height])
  assert.equal(row.extra,0)
  assert.ok(row.words.length)
  assert.equal(row.text,row.words.every(w=>w.visible))
  assert.equal(row.ink,row.kind!=='none' && parseFloat(row.width)>=3)
  const [x,y,r,b]=row.face
  assert.equal(row.ring,row.ink && Math.min(x,y,width-r,height-b)>=row.bleed)
  for (const item of ['body','ink','text','ring']) assert.equal(typeof row[item],'boolean')
}

async function local(path) {
  assert.equal(await realpath(path),path)
  return readFile(path)
}

export async function picture(dir,name,hash,viewport) {
  assert.match(name,/^[\w-]+\.png$/)
  const raw=await local(join(dir,name))
  assert.equal(digest(raw),hash)
  assert.deepEqual([raw.readUInt32BE(16),raw.readUInt32BE(20)],viewport)
}

const count=(rows,filter)=>rows.filter(filter).length
const clear=row=>row?.text && row.body && row.ring
const metric=rows=>[rows.length,...['text','body','ink','ring'].map(k=>count(rows,r=>r[k])),count(rows,clear)]

export function checkRoute({states,site,column}) {
  const origin=states[0].key, next=states[2].key
  step(origin,next,column)
  const seq=[['start',1440,900],...course.flatMap(size=>['resize','right','back'].map(t=>[t,...size]))]
  assert.equal(states.length,seq.length)
  for (const [i,[tag,w,h]] of seq.entries()) {
    const row=states[i]
    reading(row,w,h)
    assert.equal(row.tag,tag)
    assert.deepEqual(row.key,tag==='right' ? next : origin)
    lookup(site.slice(1),row.key)
  }
}

async function focus(folder,rows) {
  const ids=sites.flatMap(s=>variants.flatMap(a=>[0,1].map(c=>s+a+c)))
  complete(rows.map(r=>r.site+r.arm+r.column),ids)
  const totals={}
  for (const r of rows) {
    checkRoute(r)
    const {site,arm,column}=r
    for (const row of r.states) {
      const width=row.viewport[0]
      if (width===568 || !row.text || !row.body || (row.ink && !row.ring)) {
        assert.equal(row.file,[site,arm,column,width,row.tag].join('-')+'.png')
        await picture(join(folder,'shots'),row.file,row.digest,row.viewport)
      } else assert.equal(row.file,undefined)
    }
  }
  for (const arm of variants) {
    const all=rows.filter(r=>r.arm===arm).flatMap(r=>r.states)
    totals[arm]={all:metric(all)}
    for (const tag of ['resize','right','back']) {
      totals[arm][tag]=metric(all.filter(row=>row.viewport[0]===568 && row.tag===tag))
    }
  }
  return totals
}

export function validatePair({site,paths,same}) {
  assert.deepEqual(paths.map(p=>p.column),[0,1])
  const [a,b]=paths
  assert.deepEqual(a.path.back.key,b.path.back.key)
  assert.notDeepEqual(a.path.next.key,b.path.next.key)
  assert.equal(same,a.shots.back.digest===b.shots.back.digest)
  for (const {column,path,shots,tabMatch} of paths) {
    assert.equal(tabMatch,shots.entry.digest===shots.back.digest)
    assert.deepEqual(path.entry.key,path.back.key)
    assert.deepEqual(path.other.key,path.next.key)
    step(path.back.key,path.next.key,column)
    for (const tag of ['entry','back','next']) {
      lookup(site.slice(1),path[tag].key)
      assert.equal(shots[tag].focusVisible,path[tag].ring)
      assert.deepEqual(shots[tag].scroll,path[tag].scroll)
    }
  }
}

async function targets(folder,rows) {
  const ids=sites.flatMap(s=>['original','follow'].flatMap(a=>[1440,390].map(w=>[s,a,w].join('-'))))
  complete(rows.map(r=>r.name),ids)
  for (const r of rows) {
    assert.equal(r.name,[r.site,r.arm,r.width].join('-'))
    validatePair(r)
    const path=join(folder,r.name)
    for (const {column,shots} of r.paths) for (const tag of ['entry','back','next']) {
      const row=shots[tag]
      reading(row,r.width,r.width===1440 ? 900 : 844)
      assert.equal(row.file,column+'-'+tag+'.png')
      await picture(path,row.file,row.digest,row.viewport)
      const p=row.probe
      if (tag==='back' && row.ink) {
        for (const kind of ['hidden','restored']) await picture(path,column+'-'+kind+'.png',p[kind],row.viewport)
        complete(Object.keys(p.sides),['left','right','top','bottom'])
        for (const side of Object.values(p.sides)) for (const x of [side.matches,side.unstable]) {
          assert.ok(Number.isInteger(x) && x>=0)
        }
      } else assert.equal(p,null)
    }
  }
  const totals={}
  for (const arm of ['original','follow']) {
    const set=rows.filter(r=>r.arm===arm)
    const paths=set.flatMap(r=>r.paths)
    const backs=paths.map(p=>p.shots.back)
    const probes=backs.filter(b=>b.probe)
    const sides=probes.flatMap(b=>Object.values(b.probe.sides))
    totals[arm]={same:count(set,r=>r.same),pairs:set.length,
      tabMatch:count(paths,p=>p.tabMatch),backs:metric(backs),probed:probes.length,
      stable:count(probes,b=>b.digest===b.probe.restored),
      four:count(probes,b=>Object.values(b.probe.sides).every(s=>s.matches>0)),
      min:sides.length ? Math.min(...sides.map(s=>s.matches)) : null}
  }
  return totals
}

export function elsewhere(r) {
  const {start,away}=r
  if (away.focusLost || Math.abs(away.scroll[1]-start.scroll[1])<=2) return false
  return away.label[3]<=0 || away.label[1]>=away.viewport[1]
}

export function kept(r) {
  return elsewhere(r) && !r.resized.focusLost && Math.abs(r.away.scroll[1]-r.resized.scroll[1])<=2
}

function intent(folder,rows) {
  const ids=sites.flatMap(s=>Object.entries(trials).flatMap(([a,tests])=>
    [0,1].flatMap(c=>tests.map(t=>s+a+c+t))))
  complete(rows.map(r=>r.site+r.arm+r.column+r.method),ids)
  for (const {site,column,start,away,resized,resumed,pointer,method} of rows) {
    lookup(site.slice(1),start.key)
    reading(start,390,320)
    for (const row of [away,resized]) {
      assert.deepEqual(row.key,start.key)
      if(!row.focusLost) reading(row,390,row===away ? 320 : 321)
    }
    if (away.focusLost || resized.focusLost) {
      assert.equal(resumed,undefined)
      continue
    }
    lookup(site.slice(1),resumed.key)
    step(start.key,resumed.key,column)
    if (!resumed.focusLost) reading(resumed,390,321)
    if (method==='wheel') for (const row of [pointer.clicked,pointer.left]) {
      assert.deepEqual(row.key,start.key)
      if (!row.focusLost) reading(row,390,321)
    }
  }
  const totals={}
  for (const [arm,tests] of Object.entries(trials)) {
    const set=rows.filter(r=>r.arm===arm)
    const results={}
    for (const method of tests) {
      const m=set.filter(r=>r.method===method)
      const left=m.filter(elsewhere)
      results[method]={total:m.length,start:count(m,r=>clear(r.start)),away:left.length,
        kept:count(left,kept),returned:count(left,r=>clear(r.resized)),resumed:count(left,r=>clear(r.resumed))}
      if (method==='wheel') {
        results.pointer=[count(m,r=>!!r.pointer),...['clicked','left'].flatMap(tag=>[
          count(m,r=>r.pointer?.[tag].focusLost),count(m,r=>r.pointer?.[tag].ink)])]
      }
    }
    totals[arm]=results
  }
  return totals
}

const analysis={focus,targets,intent}

export async function verify(relative) {
  assert.match(relative,/^work\/0005\/(focus|targets|intent)-[\w-]+$/)
  const kind=relative.split('/').pop().split('-')[0]
  const folder=resolve(relative)
  const d=JSON.parse(await local(join(folder,'results.json')))
  assert.ok(engines.includes(d.engine) && d.version)
  assert.deepEqual(d.baseline,await inventory())
  const arms=kind==='focus'?variants:kind==='targets'?['original','follow']:Object.keys(trials)
  for (const site of sites) for (const arm of arms) {
    await confirmCopy(folder,site,arm,kind==='intent'?condition(arm):radio(arm))
  }
  const result=await analysis[kind](folder,d.records)
  return {kind,engine:d.engine,version:d.version,result}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  assert.ok(process.argv.length>2)
  for (const name of process.argv.slice(2)) console.log(JSON.stringify(await verify(name)))
}
