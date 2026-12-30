import test from 'node:test'
import assert from 'node:assert/strict'
import { matrix, checked, activations } from './probes.mjs'
import { verify } from './hold.mjs'

test('both sources include all keys, engines, controls, sizes and transports', () => {
  for (const which of ['pair', 'original']) {
    const base = matrix('mark', which)
    assert.equal(new Set(base).size, 96)
    const runs = matrix('hold', which)
    assert.equal(new Set(runs).size, 576)
    for (const path of base)
      for (const action of ['cancel', 'apply'])
        for (const trial of ['again', 'still', 'space'])
          assert.ok(runs.includes([path, action, trial].join('-')))
  }
})

test('an interrupted path stays missing until an exact replacement, never two', () => {
  const a = { folder: 'a', rows: [{ id: 'left' }, { id: 'right', error: 'closed' }] },
    b = { folder: 'b', rows: [{ id: 'right' }] }
  const shape = ['left', 'right']
  assert.throws(() => checked(shape, [a]), /missing/)
  const rows = checked(shape, [a, b])
  assert.equal(rows.byId.get('right').folder, 'b')
  assert.equal(rows.errors.length, 1)
  assert.throws(() => checked(shape, [a, b, b]), /duplicated/)
  assert.throws(() => checked(shape, [a, { folder: 'other', rows: [{ id: 'typo' }] }]), /unexpected/)
})

const press = (type, id, time, repeat = false, code = 'Enter') => ({
  type,
  id,
  time,
  repeat,
  code,
  trusted: true
})
const first = press('keydown', 'apply', 50)
const repeated = press('keydown', 'get', 560, true)
const up = press('keyup', 'get', 565)
const id = 'chromium-x2-B-1440-file-apply-again'
const before = { choice: 'x', current: 'y' },
  after = { choice: 'x', current: 'x' }

test('a second press and release or an untrusted event is not the same as key repeat', () => {
  const one = [first, repeated, up]
  assert.equal(verify(one, 'apply', 'again').elapsed, 510)
  assert.throws(() => verify([first, { ...up, time: 100 }, repeated, up], 'apply', 'again'))
  assert.throws(() => verify([first, { ...repeated, trusted: false }, up], 'apply', 'again'))
  assert.throws(() => verify(one, 'cancel', 'again'))
  assert.throws(() => verify(one, 'apply', 'still'))
  assert.throws(() => verify(one, 'apply', 'space'))
  assert.throws(() => verify([first, { ...repeated, time: 123 }, up], 'apply', 'again'))
  assert.equal(verify([first, up], 'apply', 'still').repeatedOn, null)
})
test('key target, actual activation and receipt are independent', () => {
  const base = [first, press('click', 'apply', 50), repeated, up]
  const a = activations(id, { events: base, before, after, receipts: [] })
  assert.equal(a.repeatedOn, 'get')
  assert.deepEqual(a.activated, ['apply'])
  assert.equal(a.files.length, 0)
  const b = activations(id, {
    events: [...base.slice(0, 3), press('click', 'get', 560), up],
    before,
    after,
    receipts: [{ valid: true, key: 'y' }]
  })
  assert.deepEqual(b.activated, ['apply', 'get'])
  assert.deepEqual(
    b.clicks.map((r) => r.afterRepeat),
    [false, true]
  )
  assert.deepEqual(b.files, [{ key: 'y', match: false }])
  assert.throws(() => activations(id, { events: base, before, after: before, receipts: [] }))
})
