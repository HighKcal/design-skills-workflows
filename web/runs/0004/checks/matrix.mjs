import assert from 'node:assert/strict'
import { pairs, versions } from '../frozen/bench/decision.mjs'
import { photos } from './facts.mjs'

export const engines = ['chromium', 'firefox', 'webkit']
export const widths = [1440, 390, 768, 320]
export const rowKey = ({ pair, side, engine, width, name }) => [pair, side, engine, width, name].join('/')
export const article = pair => pair.startsWith('story')

function paths(pair, width) {
  const story = article(pair)
  const set = story ? ['reading'] : ['catalogue', 'editing']
  if (width === 390 || width === 1440) {
    set.push('file', 'keys', 'back', story ? 'viewer-keys' : 'catalogue-keys')
    if (width === 390) set.push('touch', story ? 'viewer-touch' : 'catalogue-touch')
  }
  return set
}

export function assignments() {
  const tasks = []
  for (const engine of engines) for (const pair of pairs)
    for (const width of widths) for (const name of paths(pair, width)) for (const side of versions) {
      tasks.push({ engine, pair, side, width, name })
    }
  return tasks
}

// An additional set with a new visit for each ordered pair, Warm-up first.
// The main editing path uses Study first and tests changing each role.
export function combinations() {
  const tasks = []
  for (const pair of pairs.filter(p => !article(p))) {
    for (let i = 0; i < photos.length; i++) for (let j = 0; j < photos.length; j++) {
      if (i === j) continue
      for (const side of versions) tasks.push({ pair, side, engine: 'chromium', width: 390,
        name: 'order-' + i + '-' + j, warm: i, study: j })
    }
  }
  return tasks
}

export function checkCoverage(tasks, logs) {
  const keys = tasks.map(rowKey)
  assert.ok(keys.length > 0)
  assert.equal(new Set(keys).size, tasks.length)
  assert.deepEqual(logs.map(rowKey).sort(), keys.sort(), 'Cases missing, repeated or not requested')
}

// Flags request a closer look. They cannot replace a check of the original screen
// or file or distinguish product errors from selector errors.
export function attention(row) {
  if (row.error) return ['execution']
  const { result, issues, overflow, name, pair } = row
  assert.ok(result && Array.isArray(issues))
  const flags = [...issues]
  if (overflow > 0) flags.push('page width')
  const check = (file, label) => {
    if (file?.verdict !== 'pass') flags.push(label)
  }
  if (article(pair)) {
    if (name === 'back') {
      assert.equal(result.length, 3)
      if (result.some(r => !r.consistent || !r.selected)) flags.push('restored invitation')
    }
    if (name === 'keys') {
      assert.equal(result.stops.length, 5)
      if (result.stops.some(r => !r.pixels || !r.ring)) flags.push('focus')
    }
    if (name.startsWith('viewer-') && !result.returned) flags.push('viewer close')
  } else if (name.startsWith('catalogue')) {
    assert.equal(result.length, 6)
    if (result.some(r => !r.inView)) flags.push('photo placement')
  } else if (name === 'back') {
    const { before, after, returned } = result
    for (const role of ['warm', 'study']) {
      const entry = after[role]
      const from = before[role]
      if (!entry.number ? (entry.note || entry.file) :
        entry.number !== from.number || entry.file !== from.file || (entry.note && entry.note !== from.note))
        flags.push('restored ' + role)
    }
    if (returned.verdict || after.warm.note.trim() && after.study.note.trim()) check(returned, 'export after return')
  } else if (name.startsWith('order-')) check(result, 'combination')
  else {
    for (const label of ['filled-24781', 'revision', 'second']) check(result[label], label)
    if (!result.duplicate?.disabled) flags.push('duplicate option')
    for (const key of ['empty', 'blank-25672', 'filled-25672', 'blank-24780', 'blank-24781', 'spaces', 'second-blank'])
      if (result[key]?.disabled !== true && result[key]?.received !== 0) flags.push('incomplete ' + key)
  }
  return flags
}
