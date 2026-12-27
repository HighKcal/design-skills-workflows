import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assignments, attention, checkCoverage, combinations } from './matrix.mjs'
import { photos } from './facts.mjs'

test('both submissions receive the same paths and the two additional sizes', () => {
  const rows = assignments()
  assert.equal(rows.length, 384)
  checkCoverage(rows, rows.toReversed())
  const select = side => rows.filter(r => r.side === side).map(({ side, ...r }) => r)
  assert.deepEqual(select('before'), select('after'))
  assert.deepEqual([...new Set(rows.map(r => r.engine))], ['chromium', 'firefox', 'webkit'])
  assert.deepEqual([...new Set(rows.map(r => r.width))], [1440, 390, 768, 320])
  for (const job of ['keys', 'back', 'file']) assert.equal(rows.filter(r => r.name === job).length, 48)
  assert.equal(rows.filter(r => r.name.endsWith('touch')).length, 48)
  for (const change of [[], rows.slice(1), [...rows.slice(1), rows[1]]])
    assert.throws(() => checkCoverage(rows, change))
})

test('every two-photo teaching order has a fresh trial', () => {
  const rows = combinations()
  assert.equal(rows.length, 120)
  checkCoverage(rows, rows)
  assert.equal(photos.length, 6)
  for (const warm of photos.keys()) for (const study of photos.keys()) {
    const selected = rows.filter(r => r.warm === warm && r.study === study)
    assert.equal(selected.length, warm === study ? 0 : 4)
  }
})

test('do not turn missing evidence or a manual check into a pass', () => {
  const row = { pair: 'objects1', name: 'editing', issues: [], overflow: 0, result: {} }
  assert.equal(attention(row).length, 11)
  assert.deepEqual(attention({ ...row, error: 'No path' }), ['execution'])
  assert.throws(() => attention({ ...row, name: 'catalogue', result: [] }))
  const issue = { pair: 'story1', name: 'back', result: [] }
  assert.throws(() => attention({ ...row, ...issue }))
  issue.result = Array.from({ length: 3 }, () => ({ consistent: true, selected: true }))
  assert.deepEqual(attention({ ...row, ...issue }), [])
  issue.result[0].consistent = false
  assert.deepEqual(attention({ ...row, ...issue }), ['restored invitation'])
  const order = { ...row, name: 'order-2-3', result: { verdict: 'review' } }
  assert.deepEqual(attention(order), ['combination'])
  assert.deepEqual(attention({ ...order, result: { verdict: 'pass' } }), [])
  assert.deepEqual(attention({ ...row, name: 'back', result: {
    before: { warm: { number: 'old' }, study: {} },
    after: { warm: { number: null, note: 'draft' }, study: { note: '' } }, returned: { disabled: true }
  } }), ['restored warm'])
})
