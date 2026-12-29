// How does a focus target move when columns stack or a fixed action returns to the header?
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {screens, settle} from '../../../research/browser.mjs'
import {save} from './journey.mjs'
import {arrive, focusInfo, move} from './keys.mjs'
import {probes} from './probe.mjs'

// Vertical intervals describe occupied space, not perceptual visibility.
// For example, a clipped target can still have every word inside the viewport.
export function bands({height, top, bottom, text}) {
  assert.ok(Number.isFinite(height) && height > 0)
  const status = ([a,b]) => {
    assert.ok(Number.isFinite(a) && Number.isFinite(b) && a < b)
    if (b <= 0 || a >= height) return 'out'
    if (a < 0 || b > height) return 'part'
    return 'in'
  }
  const spans = text.map(([,a,b]) => status([a,b]))
  const words = !spans.length ? 'unknown' : spans.every(t => t === 'in') ? 'in'
    : spans.every(t => t === 'out') ? 'out' : 'part'
  return {box:status([top,bottom]), words}
}

const readable = async item => item.evaluate(el => {
  const node = el.localName==='select' ? el : el.labels?.[0] || el
  const rect = node.getBoundingClientRect()
  const hit = document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)
  const center = !!hit && (node.contains(hit)||el.contains(hit))
  const text = []
  const reader = document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
  for (let word = reader.nextNode();word;word = reader.nextNode()) {
    if (!word.textContent.trim()) continue
    const range = new Range()
    range.selectNodeContents(word)
    for (const box of range.getClientRects()) {
      if (box.width && box.height) text.push([word.textContent.trim(),box.top,box.bottom])
    }
  }
  return {height:innerHeight,center,text}
})

export async function transition({page, ui, goals, capture, files, row}) {
  const key = goals.initial.slice()
  const starting = row.path === 'entry'
  const download = row.path === 'save' || row.path === 'end'
  const record = async label => {
    await wait(350)
    await settle(page)
    await ui.verify(key)
    const target = download ? ui.save : ui.control(1,key)
    const info = await focusInfo(target)
    row[label] = {...info,...await readable(target),key:key.slice(),file:(await capture(label)).file}
  }
  const press = async command => {
    await page.keyboard.press(command)
    await settle(page)
  }
  row.route = []
  if (starting && ui.start) {
    row.route.push(await arrive(ui.start),'Enter')
    await press('Enter')
  }
  for (const group of [0,1]) {
    row.route.push(await arrive(ui.control(group,key)),await move(ui,key,group,1))
  }
  if (download) row.route.push(await arrive(ui.save))
  if (row.path==='end') {
    await record('beforeEnd')
    await press('End')
  }
  await record('initial')
  row.to = screens[row.width===1440?3:2]
  await page.setViewportSize(row.to)
  await record('resized')
  if (download) {
    // A real Enter, without locator.click(), since that could scroll to a hidden target.
    const {receipt} = await save(ui,key,files,()=>press('Enter'))
    row.receipt = receipt
  } else {
    row.input = await move(ui,key,1,-1)
  }
  await record('after')
  return [row.initial,row.resized,row.after].map(s=>[Math.round(s.top),Math.round(s.bottom)])
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await probes('width',transition,process.argv.slice(2),['entry','tabs','save','end'])
  assert.ok(rows.every(r=>r.initial && r.resized && r.after))
  console.log(rows.length,'visits',rows.filter(r=>r.receipt).length,'Enter downloads')
  for(const phase of ['initial','resized','after']) {
    const states = rows.map(r => bands(r[phase]))
    const describe = key => Object.fromEntries(['in','part','out','unknown']
      .map(state => [state, states.filter(x => x[key]===state).length]))
    console.log(phase, 'vertical', describe('box'), 'text', describe('words'))
    assert.ok(!states.some(s => s.words==='unknown'), 'inspect label with no text rectangles')
  }
}
