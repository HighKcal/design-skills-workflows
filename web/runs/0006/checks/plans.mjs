// Expected selections come from the independently checked briefs. No product imports.
import assert from 'node:assert/strict'
import data from '../frozen/bench/expected.json' with {type: 'json'}

export const pairs = ['x1', 'x2', 'y1', 'y2']
export const engines = ['chromium', 'firefox', 'webkit']
export const sides = ['before', 'after']
export const run = 'runs/0006'
export const topic = pair => {
  assert.ok(pairs.includes(pair), 'unknown pair ' + pair)
  return pair[0]
}
const goals = {
  x: {initial: '19:00 고래길', one: '20:20 꽃게길', two: '20:20 고래길'},
  y: {initial: 'Pocket ledger 09:20', one: 'Atlas case 11:40', two: 'Atlas case 14:10'}
}
export function axes(row) {
  return row.festival ? [row.departure, row.route] : [row.project, row.session]
}
export function conditions(pair) {
  const all = Object.values(data[topic(pair)]).map(axes)
  return [0, 1].map(i => [...new Set(all.map(v => v[i]))])
}
export function expected(pair, key) {
  const source = data[topic(pair)]
  const name = Array.isArray(key) ? key.join(' ') : key
  assert.ok(Object.hasOwn(source, name), 'unexpected selection ' + name)
  const plan = source[name]
  assert.equal(axes(plan).join(' '), name)
  if (Array.isArray(key)) assert.deepEqual(axes(plan), key)
  return structuredClone(plan)
}
export function targets(pair) {
  return Object.fromEntries(Object.entries(goals[topic(pair)])
    .map(([when, key]) => [when, axes(expected(pair, key))]))
}
export function series(pair, outer = 0) {
  assert.ok([0, 1].includes(outer))
  const values = conditions(pair)
  const rows = values[outer].flatMap((a, i) => {
    const seq = values[1 - outer]
    return (i % 2 ? seq.toReversed() : seq).map(b => outer ? [b, a] : [a, b])
  })
  assert.equal(new Set(rows.map(key => key.join(' '))).size, Object.keys(data[topic(pair)]).length)
  return rows
}
