// Regression assertions for these measured engines. A mismatch calls for a new observation.
import { readdir, readFile, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = join(process.cwd(),'work/radio-return')
assert.equal(await realpath(root),root)
const engines = ['chromium','firefox','webkit']
const layouts = ['form','bare','defer','off','radioOff']
const modes = ['lab','file','plain','noStore','cached','disk','routed']
const methods = ['base','show','persisted','load','timer','frame','lazy','history','ready','pop','click']
const slices = {
  main: [engines,modes,methods,['form']],
  control: [engines,modes.slice(0,3),['base','show','history'],layouts],
  extra: [['chromiumCache','firefoxCache'],['plain','cached'],['base','show'],['form']]
}

function compare(record, key, report) {
  const {engine,mode,layout,method,initialEvents,returnEvents} = record
  assert.deepEqual(record.errors,[],key)
  assert.equal(record.navigation.type,'back_forward',key)
  const eventNames = events => events.map(r=>r.event)
  const formEvents = events => eventNames(events).filter(e=>['radioClick','input','change'].includes(e))
  assert.deepEqual(formEvents(initialEvents),['radioClick','input','change'],key)
  assert(eventNames(initialEvents).indexOf('pageshow') < eventNames(initialEvents).indexOf('radioClick'),key)
  for (const ev of initialEvents.filter(e=>['radioClick','input','change'].includes(e.event))) {
    assert(ev.trusted,key)
    assert.equal(ev.checked,'B',key)
  }
  const after = returnEvents.slice(eventNames(returnEvents).lastIndexOf('pagehide')+1)
  assert.deepEqual(formEvents(after),[],key)
  const milestones = after.filter(e=>['script','DOMContentLoaded','load','pageshow'].includes(e.event))
  assert.deepEqual(eventNames(milestones),['script','DOMContentLoaded','load','pageshow'],key)
  assert.equal(milestones.at(-1).persisted,false,key)
  assert(!eventNames(after).includes('popstate'),key)
  for (const name of ['microtask','frame','timer']) assert(eventNames(after).includes(name),key)
  if (method === 'show' || method === 'history') {
    const showIndex = eventNames(after).indexOf('pageshow')
    const sync = after[showIndex + 1]
    assert.equal(sync.event,'sync:pageshow',key)
    assert.equal(sync.checked,sync.shown,key)
    assert.equal(sync.file,sync.checked + '.txt',key)
  }
  const reset = ['off','radioOff'].includes(layout) ||
    (engine.startsWith('firefox') && ['lab','noStore'].includes(mode))
  const late = !reset && engine.startsWith('chromium')
  const expectedTiming = method === 'history' ?
    ((reset || late) ? 'ABBB' : 'BBBB') : reset ? 'AAAA' : late ? 'AAAB' : 'BBBB'
  assert.equal(milestones.map(e=>e.checked).join(''),expectedTiming,key)
  const expected = method === 'history' ? 'BBB' : reset ? 'AAA' :
    !late || ['show','frame','timer'].includes(method) ? 'BBB' : method === 'lazy' ? 'BAB' : 'BAA'
  const triple = state => state.checked + state.shown + state.value
  assert.equal(triple(record.returned),expected,key)
  const same = record.recheckEvents || record.reselectEvents
  assert.deepEqual(formEvents(same),['radioClick'],key)
  assert(same.find(e=>e.event==='radioClick').trusted,key)
  if (reset && method !== 'history') {
    assert.equal(triple(record.recheckDefault),'AAA',key)
    assert.deepEqual(formEvents(record.reselectEvents),['radioClick','input','change'],key)
  }
  const next = expected==='AAA' || method==='click' ? 'BBB' : expected
  assert.equal(triple(record.reselect),next,key)
  assert.equal(triple(record.opposite),'AAA',key)
  for (const state of [record.before,record.returned,record.recheckDefault,record.reselect,record.opposite]) {
    if (!state?.value) continue
    assert.equal(state.name,state.value+'.txt',key)
    ++report.downloads
  }
  ++report.rows
  report[expected] = (report[expected]||0)+1
  if (record.returned.checked === record.returned.shown && record.returned.shown === record.returned.value) ++report.aligned
}

const args = process.argv.slice(2)
assert(args.length,'Supply main=trial-XXXXXX, control=trial-XXXXXX or extra=trial-XXXXXX')
for (const arg of args) {
  assert.match(arg,/^(main|control|extra)=trial-[a-zA-Z0-9]{6}$/)
  const [slice,id] = arg.split('=')
  const dir = join(root,id)
  assert.equal(await realpath(dir),dir)
  const wanted = slices[slice].reduce((rows,choices)=>rows.flatMap(r=>choices.map(c=>[...r,c])),[[]])
  const expected = wanted.map(row=>row.join('-')+'.json')
  const found = (await readdir(dir)).filter(name=>name.endsWith('.json')).sort()
  assert.deepEqual(found,expected.sort())
  const report = {rows:0,downloads:0,aligned:0}
  for(const name of found) {
    const file = join(dir,name)
    assert.equal(await realpath(file),file)
    const record = JSON.parse(await readFile(file,'utf8'))
    assert.equal(name,[record.engine,record.mode,record.method,record.layout].join('-')+'.json')
    assert.equal(record.preDownload,slice!=='control',name)
    compare(record,name,report)
  }
  console.log(slice,report)
}
