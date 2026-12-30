import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rm } from 'node:fs/promises'
import { withBrowser } from '../../../research/browser.mjs'
import { schedule } from '../../../research/change/plan.mjs'
import { spec, pairs, scratch } from './records.mjs'
import { snap } from './capture.mjs'
import { changes } from './screen.mjs'
import { pathFor, identify, matrix } from './journey.mjs'

test('cross every pair of booth attributes one at a time and in both directions', () => {
  const ids = Object.keys(spec('y1').values)
  for (const a of ids)
    for (const b of ids)
      if (a !== b) {
        for (const rev of [false, true]) {
          const route = changes(a, b, rev)
          assert.equal(route.at(-1), b)
          assert.equal(route.length, +(a[0] !== b[0]) + +(a[1] !== b[1]))
          if (route.length === 2) assert.equal(route[0], rev ? a[0] + b[1] : b[0] + a[1])
        }
      }
  assert.deepEqual(changes('DT-21', 'DT-17'), ['DT-17'])
  assert.throws(() => changes('G4', 'S2'))
  assert.throws(() => changes('S3', 'S3'))
})

test('the missing-receipt control removes only requests and still visits the same combinations', () => {
  for (const pair of pairs) {
    const keys = Object.keys(spec(pair).values)
    const dry = schedule(keys, pathFor(pair, 'dry'))
    const full = schedule(keys, pathFor(pair, 'full'))
    const strip = (entries) => entries.map(({ ordinal, ...rest }) => rest)
    assert.deepEqual(strip(dry), strip(full.filter((r) => r.action !== 'get')))
    assert.deepEqual(
      dry.flatMap((r) => r.files),
      []
    )
    assert.equal(new Set(dry.map((r) => r.current)).size, keys.length)
    assert.equal(matrix.length, 10)
    const all = matrix.flatMap((row) => schedule(keys, pathFor(pair, row.mode)))
    assert.equal(all.length, pair.startsWith('x') ? 224 : 298)
    assert.equal(all.flatMap((r) => r.files).length, pair.startsWith('x') ? 74 : 98)
    assert.equal(all.filter((r) => r.action === 'return').length, 18)
  }
})

test('full UTF-8 content must identify exactly one item, independently of the suggested name', () => {
  const task = spec('x1')
  const ui = { task, preview: (k, f) => [k, f.name, f.inside_cm.join('×'), f.price_krw, f.care].join('\n') }
  const name = task.values['DT-21'].filename
  const read = (s) => identify(ui, { name, bytes: Buffer.from(s) })
  const row = (k) => ui.preview(k, task.values[k])
  assert.equal(read('\ufeff' + row('DT-21').replaceAll('\n', '\r\n')).valid, true)
  const switched = read(row('DT-17'))
  assert.equal(switched.key, 'DT-17')
  assert.equal(switched.valid, false)
  assert.equal(read(row('DT-21').replace('끈', '바닥판')).key, null)
  assert.equal(read(row('DT-21') + row('DT-17')).key, null)
  assert.throws(() => read([0xff, 0xfe]))
  ui.preview = () => '34,000원'
  assert.equal(read('34,000원').key, null)
})

test('two indistinguishable totals with transposed players do not share an identity', () => {
  const task = spec('y1')
  const ui = {
    task,
    preview: (_, f) => [f.A.player, ...f.A.trays, f.A.headsets, f.B.player, ...f.B.trays, f.B.headsets].join(' ')
  }
  const read = (t) => identify(ui, { name: 'walk.txt', bytes: Buffer.from(t) })
  const before = ui.preview(null, task.values.G3)
  assert.equal(read(before).key, 'G3')
  assert.equal(read(ui.preview(null, task.values.S3)).key, 'S3')
  assert.equal(read(before.replace('H3', 'H4')).key, null)
  assert.equal(read(before.replace('Glass Yard', 'Salt Steps')).key, null)
})

test('do not accept a shot with mismatched current and selection before or after capture', async () => {
  const dir = await scratch('test')
  try {
    await withBrowser('chromium', async (b) => {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } })
      const target = { current: 'G3', choice: 'S3' }
      const wrong = { current: 'S3', choice: 'G3' }
      await p.setContent('<button>Apply</button>')
      for (const rows of [
        [wrong, target],
        [target, wrong]
      ]) {
        await assert.rejects(
          snap(p, dir, 390, 'pick', async () => rows.shift(), target),
          /identity/
        )
      }
      assert.equal((await snap(p, dir, 390, 'pick', async () => target, target)).name, '03-390-pick')
    })
  } finally {
    await rm(dir, { recursive: true })
  }
})
