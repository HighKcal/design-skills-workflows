// Combine completed runs only. No decision threshold or reader votes here.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sources } from './sources.mjs'
import { outputFolder } from '../../../research/browser.mjs'
import { matchConditions } from '../../../research/coverage.mjs'
import { cases, choices, circuit, detours, engines, goals, kind, lookup, pairs, same } from './facts.mjs'
import { digest, validateReceipt } from './receipts.mjs'
import { readFish } from './curtains.mjs'

const read = async path => {
  assert.equal(await realpath(path),resolve(path))
  return readFile(path)
}
const json = async path => JSON.parse(await read(path))
const tagged = (pair,side) => pair+'-'+side
const id = key => key.join('/')
const unique = data => [...new Set(data)].sort()
const validateKey = (pair, key, recorded) => {
  lookup(pair,key)
  assert.deepEqual(recorded.key,key)
  assert.ok(Number.isInteger(recorded.bytes) && recorded.bytes > 0)
  assert.match(recorded.sha256,/^[a-f0-9]{64}$/)
}

// Use independent cells, so that an extra sample cannot cover a missing one.
export function expectedVisits(pair,side,engine) {
  const steps = []
  for (const width of [1440,390,768,320]) {
    const modes = ['default']
    if ([1440,390].includes(width)) modes.push('keys','direct','return','change')
    if (engine==='chromium') {
      modes.push('labels')
      if (width===390) modes.push('touch')
    }
    for (const mode of modes) steps.push({pair,side,engine,width,mode})
  }
  return steps
}

function profile() {
  return { overflow:0, cut:[], changed:[], focus:[], names:[], violations:[], pending:[],
    matrix:0, access:0, extraFiles:0, returns:[], downloads:new Map(), repeated:0, lost:0 }
}

function measured(p,g) {
  assert.ok(Number.isFinite(g.overflow) && Array.isArray(g.cut))
  p.overflow = Math.max(p.overflow,g.overflow)
  p.cut.push(...g.cut.map(({tag})=>tag))
}

async function receipt(pair,key,record,path) {
  validateKey(pair,key,record)
  // The original extension was checked at receipt. Check the saved bytes again.
  const bytes = await read(path)
  assert.deepEqual(record,validateReceipt(pair,key,{name:'again.txt',bytes}))
}

function displayed(pair, observed) {
  const fact = lookup(pair,observed.key)
  if (kind(pair)==='x') {
    assert.deepEqual(fact.counts,observed.counts)
    assert.deepEqual(fact.fish,readFish(observed.rows))
  } else {
    assert.equal(fact.first,observed.metrics.first)
    assert.deepEqual(fact.checks,observed.metrics.checks)
  }
}

export function verifyReturn(pair,report) {
  lookup(pair,report.key)
  const matches = cases[kind(pair)].filter(row => {
    const sameValues = (a,b)=>JSON.stringify(a)===JSON.stringify(b)
    if (kind(pair)==='x')
      return sameValues(row.counts,report.count) && sameValues(row.fish,report.fish)
    return sameValues(row.checks,report.metrics.checks) && row.first===report.metrics.first
  }).map(row=>row.key)
  assert.deepEqual(report.matches,matches)
  const consistent = matches.some(k=>same(report.key,k)) && same(report.key,report.received.key)
  assert.equal(report.agreement,consistent)
  return [id(report.key),matches.map(id).join('|'),id(report.received.key)]
}

export async function combine(selected,paths,{root,labels}=sources([])) {
  assert.ok(selected.length && selected.every(p=>pairs.includes(p)))
  const versions = {}, matrix = [], access = []
  const profiles = new Map(), canonical = new Map()
  const expectedM = [], expectedA = []
  const checks = []
  for (const pair of selected) for (const side of labels) {
    const tag = tagged(pair,side)
    profiles.set(tag,profile())
    for (const engine of engines) {
      expectedA.push(...expectedVisits(pair,side,engine))
      for (const width of [390,1440]) expectedM.push({pair,side,engine,width})
    }
    const path = join(root,side,'out',pair,'index.html')
    const identity = digest(await read(path))
    assert.ok(!canonical.has(identity))
    canonical.set(identity,{pair,side})
  }
  assert.equal(profiles.size,selected.length*2)
  const notes = []
  for (const base of paths) {
    const [,source] = /^work\/0005\/(access|matrix|notes)-[\w-]+$/.exec(base) ?? []
    assert.ok(source,base)
    if (source==='notes') { notes.push(base); continue }
    const data = await json(join(base,source+'.json'))
    const {engine,version} = data
    assert.ok(engines.includes(engine) && version)
    versions[engine] ??= version
    assert.equal(versions[engine],version)
    if (source==='matrix') {
      assert.ok(!data.reverseGuides,'Do not pool diagnostics with the initial visit')
      for (const row of data.trials) {
        const {pair,side,width,states} = row
        const p = profiles.get(tagged(pair,side))
        assert.ok(p)
        matrix.push({pair,side,width,engine})
        assert.deepEqual(states.map(s=>s.observed.key),circuit(pair,states[0].observed.key))
        assert.deepEqual(row.detours,detours(pair))
        for (const [i,{observed,receipt:file}] of states.entries()) {
          const key = observed.key
          const path = join(base,[pair,side,width].join('-'),String(i+1).padStart(2,'0'))
          displayed(pair,observed)
          measured(p,observed.geometry)
          await receipt(pair,key,file,path+'.txt')
          const png = await read(path+'.png')
          assert.equal(png.readUInt32BE(16),width)
          const hashes = p.downloads.get(id(key)) ?? new Set()
          p.downloads.set(id(key),hashes.add(file.sha256))
          p.matrix++
        }
      }
    } else {
      assert.deepEqual(data.only,[])
      for (const row of data.rows) {
        const {pair,side,width,mode} = row
        const p = profiles.get(tagged(pair,side))
        assert.ok(p)
        access.push({pair,side,width,engine,mode})
        p.access++
        const target = goals(pair)
        measured(p,row.initial)
        const folder = join(base,[pair,side,width,mode].join('-'))
        const line = engine+'-'+width
        const file = (expected,record) => {
          validateKey(pair,expected,record)
          checks.push({p,record,origin:line+'-'+mode})
          p.extraFiles++
        }
        if (mode==='return') {
          assert.deepEqual(row.before.key,target.handoff)
          measured(p,row.before.geometry)
          const events = []
          for (const [what,name] of [['returned','returned'],['repeated','reselected']]) {
            const result = row[what]
            events.push(verifyReturn(pair,result))
            const r = result.received
            await receipt(pair,r.key,r,join(folder,name+'.txt'))
            file(r.key,r)
          }
          file(target.handoff,row.changed)
          p.returns.push({route:line,events})
          if (!row.returned.agreement) p.lost++
          if (!row.repeated.agreement) p.repeated++
        } else if (mode==='labels') {
          assert.deepEqual(row.controls.map(c=>c.key),[...choices(pair).flat(),'download'])
          for (const c of row.controls) if (c.ignored || !c.name.trim()) p.names.push([width,c.key])
          for (const a of [row.first,row.selection]) {
            p.violations.push(...a.violations.map(i=>i.id))
            p.pending.push(...a.incomplete.map(i=>i.id))
          }
        } else if (mode==='change') {
          assert.deepEqual(row.stops.map(s=>s.width),[320,768,width===390?1440:390,width])
          for (const stage of row.stops) {
            measured(p,stage.geometry)
            if (!stage.focus || !same(stage.key,target.handoff))
              p.changed.push([line,stage.width,stage.focus,stage.key])
          }
          file(row.stops.at(-1).key,row.file)
        } else if (mode==='keys') {
          const group = row.focus.events
          assert.equal(group.length,3)
          assert.deepEqual(row.focus.expected, group.slice(0,2).map(f=>f.next))
          for (const [i,event] of group.entries()) {
            if (i!==2) {
              assert.notEqual(event.next,event.value)
              assert.ok(event.entry && event.tree)
            }
            const signals = []
            if (event.hasFocus===false) signals.push('lost')
            for (const part of ['entry','visible']) {
              if (!event[part]) continue
              const region = event[part]
              for (const prop of ['focusVisible','centre','area'])
                if (!region[prop]) signals.push(part+'-'+prop)
            }
            if (signals.length) p.focus.push([line,i,...signals])
          }
          file(row.focus.expected,row.file)
        } else {
          assert.deepEqual(row.restore.key,target.flow)
          assert.deepEqual(row.final.key,target.handoff)
          measured(p,row.restore.geometry)
          measured(p,row.final.geometry)
          file(target.handoff,row.file)
        }
      }
    }
  }
  matchConditions(['pair','side','width','engine'],expectedM,matrix)
  matchConditions(['pair','side','width','engine','mode'],expectedA,access)
  const standard = new Set()
  for (const base of notes) {
    for (const [identity,{pair,side}] of canonical) {
      const name = join(base,identity)
      const record = await json(name+'.json')
      assert.equal(record.id,identity)
      assert.ok(!standard.has(identity))
      standard.add(identity)
      const p = profiles.get(tagged(pair,side))
      for (const role of ['flow','handoff']) {
        const {width,...entry} = record.notes[role]
        assert.equal(width,kind(pair)==='x'?390:1440)
        await receipt(pair,goals(pair)[role],entry,name+'-'+role+'.txt')
        checks.push({p,record:entry,origin:role})
      }
    }
  }
  assert.equal(standard.size,canonical.size)
  for (const {p,record,origin} of checks)
    assert.ok(p.downloads.get(id(record.key))?.has(record.sha256),'Different bytes need inspection '+origin+' '+record.key)
  const summary = {}
  for (const [tag,p] of profiles) {
    const all = [...p.downloads.values()]
    const distinct = new Set(all.flatMap(x=>[...x]))
    assert.equal(all.length*6,p.matrix)
    assert.equal(distinct.size,all.length,'Check variable or duplicated receipts')
    assert.equal(p.access,41)
    assert.equal(p.extraFiles,49)
    assert.equal(p.returns.length,6)
    p.cut=unique(p.cut)
    p.violations=unique(p.violations)
    p.pending=unique(p.pending)
    p.returns.sort((a,b)=>a.route.localeCompare(b.route))
    p.focus.sort()
    summary[tag]={...p,downloads:distinct.size}
  }
  return {versions,summary}
}

if (process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  const context = sources(process.argv.slice(2))
  const chosen = context.args
  const selection = chosen.filter(x=>pairs.includes(x))
  const result = await combine(selection.length?selection:pairs,chosen.filter(x=>!pairs.includes(x)),context)
  const out = await mkdtemp(join(await outputFolder('work/0005'),'proof-'))
  console.log('Evidence',relative(process.cwd(),out))
  await writeFile(join(out,'summary.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  console.table(Object.entries(result.summary).map(([site,p])=>({
    site, matrix:p.matrix, distinct:p.downloads, visits:p.access, other:p.extraFiles,
    lost:p.lost, repeated:p.repeated, overflow:p.overflow, focus:p.focus.length,
    changed:p.changed.length, names:p.names.length, axe:p.violations.length, incomplete:p.pending.length
  })))
}
