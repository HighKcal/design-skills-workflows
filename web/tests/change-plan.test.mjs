import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schedule, reconcile } from '../research/change/plan.mjs'

const [a, b, c] = ['north-10', 'south-10', 'south-14']
const ids = [a, b, c]
const journey = [
  ['open', a],
  ['choose', b],
  ['get'],
  ['cancel'],
  ['get'],
  ['choose', b],
  ['apply'],
  ['reopen'],
  ['choose', c],
  ['return'],
  ['get'],
  ['cancel'],
  ['get'],
  ['choose', c],
  ['apply'],
  ['get']
]
// Read by hand from the requested sequence, including the selection that should survive a visit.
const expected = [
  [a, a],
  [a, b],
  [a, b, a],
  [a, a],
  [a, a, a],
  [a, b],
  [b, b],
  [b, b],
  [b, c],
  [b, c],
  [b, c, b],
  [b, b],
  [b, b, b],
  [b, c],
  [c, c],
  [c, c, c]
]
function observed() {
  return expected.map(([current, choice, ...files], i) => ({
    ordinal: i + 1,
    action: journey[i][0],
    current,
    choice,
    files
  }))
}
const check = (rows) => reconcile(ids, journey, rows)

test('same quantity, different building, then different time at the same building', () => {
  assert.deepEqual(schedule(ids, journey), observed())
  assert.deepEqual(check(observed()), { aligned: true, different: [], unknown: [] })
})
test('a draft may have the biggest preview while the usable ticket stays valid', () => {
  const rows = observed()
  rows[10].largestPanel = c
  assert.equal(check(rows).aligned, true)
})
test('early issue cannot hide behind a successful cancellation or later application', () => {
  const rows = observed()
  rows[10].files = [c]
  const r = check(rows)
  assert.equal(r.aligned, false)
  assert.deepEqual(r.different, [{ ordinal: 11, action: 'get', field: 'files', want: [b], got: [c] }])
  rows[10].files = [a]
  assert.equal(check(rows).aligned, false)
})
test('ignore one selection but keep screen, choice and file mutually consistent', () => {
  const rows = observed()
  for (const i of [1, 2]) rows[i].choice = a
  assert.deepEqual(
    check(rows).different.map((x) => [x.field, x.ordinal]),
    [
      ['choice', 2],
      ['choice', 3]
    ]
  )
})
test('losing the draft on return is distinct from changing the valid ticket', () => {
  const rows = observed()
  rows[9].choice = b
  rows[10].current = c
  assert.deepEqual(
    check(rows).different.map((x) => x.field),
    ['choice', 'current']
  )
})
test('count all received files even when one is correct', () => {
  const rows = observed()
  rows[8].files = [b]
  rows[10].files = [b, c]
  rows[12].files = []
  assert.deepEqual(
    check(rows).different.map((d) => d.ordinal),
    [9, 11, 13]
  )
})
test('an unobserved field cannot pass even if everything else matches', () => {
  const rows = observed()
  delete rows[4].files
  rows[7].current = null
  rows[10].files = [null]
  const r = check(rows)
  assert.equal(r.aligned, false)
  assert.deepEqual(
    r.unknown.map((d) => d.field),
    ['files', 'current', 'files']
  )
})
test('refuse omissions, swaps and repeated records', () => {
  const rows = observed()
  assert.throws(() => check(rows.slice(0, -1)))
  rows[4] = rows[2]
  assert.throws(() => check(rows))
  assert.throws(() => check(observed().reverse()))
  assert.throws(() => check(observed().concat(rows[1])))
})
test('ambiguous or malformed cases cannot create a reference plan', () => {
  for (const steps of [
    [],
    [['open', 'unknown']],
    [['open', a], ['apply']],
    [['cancel']],
    [
      ['open', a],
      ['get', a]
    ],
    [
      ['open', a],
      ['open', b]
    ],
    [['open', a], ['post']]
  ]) {
    assert.throws(() => schedule(ids, steps))
  }
  assert.throws(() => schedule([a, b, a], journey))
})

test('missing steps and uninspected file holes are not silently skipped', () => {
  const steps = journey.slice()
  delete steps[10]
  assert.throws(() => schedule(ids, steps))
  const items = ids.slice()
  delete items[2]
  assert.throws(() => schedule(items, [['open', a]]))
  const rows = observed()
  delete rows[10].files[0]
  const result = check(rows)
  assert.equal(result.aligned, false)
  assert.equal(result.unknown[0].ordinal, 11)
})
