import { test } from 'node:test'
import assert from 'node:assert/strict'
import { single, live, checkAssignments } from './schedule.mjs'

test('independent single-image views and live pairs follow the registered order', () => {
  assert.equal(single.length, 32)
  assert.equal(live.length, 16)
  assert.deepEqual(single.slice(0, 3).map(r => [r.pair, r.side, r.view]), [
    ['story1', 'A', 'F'], ['story1', 'B', 'F'], ['objects1', 'B', 'M']
  ])
  for (let i = 0; i < 4; i++) {
    const group = live.slice(i * 4, i * 4 + 4)
    assert.deepEqual(group.map(v => v.first + v.width).sort(), ['A1440', 'A390', 'B1440', 'B390'])
  }
  checkAssignments(single, live)
})
test('duplicates, missing views, changed order or conflicting slots fail', () => {
  for (const change of [
    a => { a[0].id = a[1].id },
    a => { a[2].view = 'F' },
    a => { a[9].slot = 0 },
    a => { a[0].group = 2 },
    a => { a[0].side = 'B' },
    (a, b) => { b[0].id = a[3].id },
    (a, b) => { b[0].first = 'B' },
    (a, b) => { b[3].width = 390 },
    (a, b) => { b.pop() }
  ]) {
    const a = structuredClone(single), b = structuredClone(live)
    change(a, b)
    assert.throws(() => checkAssignments(a, b))
  }
})
