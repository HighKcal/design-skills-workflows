import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser } from '../../../research/browser.mjs'
import { deliveries, frameDifference } from './retrace.mjs'

const expected = [
  { key: 'G1', sha256: '1'.repeat(64) },
  { key: 'S3', sha256: '2'.repeat(64) }
]
const answers = [
  { stage: 3, attempt: 6 },
  { stage: 3, file: true, after: 6, sha256: expected[0].sha256, visible: true },
  { stage: 3, answer: 'one', filesShown: 1 },
  { stage: 4, attempt: 8 },
  { stage: 4, attempt: 9 },
  { stage: 4, file: true, after: 9, sha256: expected[1].sha256, visible: true },
  { stage: 4, answer: 'two', filesShown: 1 },
  { complete: true }
]
const inspected = [
  { attempt: 6, stage: 3, save: true, key: 'G1' },
  { attempt: 8, stage: 4, save: false, key: 'G1' },
  { attempt: 9, stage: 4, save: true, key: 'S3' }
]

test('a receipt must correspond to the right action, assignment and question', () => {
  assert.equal(deliveries(answers, inspected, expected).aligned, true)
  for (const [index, alteration] of [
    [1, { sha256: expected[1].sha256 }],
    [1, { visible: false }],
    [2, { filesShown: 2 }],
    [5, { after: 8 }],
    [5, { failed: true }],
    [5, { sha256: expected[0].sha256 }]
  ]) {
    const rows = structuredClone(answers)
    Object.assign(rows[index], alteration)
    assert.equal(deliveries(rows, inspected, expected).aligned, false)
  }
  for (const [index, alteration] of [
    [0, { key: 'S3' }],
    [1, { save: null }],
    [1, { save: true }],
    [2, { save: false }]
  ]) {
    const taps = structuredClone(inspected)
    Object.assign(taps[index], alteration)
    assert.equal(deliveries(answers, taps, expected).aligned, false)
  }
  assert.throws(() => deliveries(answers, inspected.slice(1), expected))
})

test('the full visit matters even when both answers have the expected receipt', () => {
  const early = { stage: 2, file: true, after: null, visible: false, sha256: expected[0].sha256 }
  const extras = deliveries([early, ...answers], inspected, expected)
  assert.ok(extras.stages.every((s) => s.aligned))
  assert.equal(extras.aligned, false)
  const short = [{ answer: 'one' }, { answer: 'two' }, { complete: true }]
  assert.ok(deliveries(short, [], null).aligned)
  assert.equal(deliveries([early, ...short], [], null).aligned, false)
})

test('the comparison viewport must not stretch coordinates of a replayed phone frame', async () => {
  await withBrowser('chromium', async (browser) => {
    const page = await browser.newPage()
    for (const [width, height] of [
      [390, 844],
      [1440, 900]
    ]) {
      await page.setViewportSize({ width, height })
      await page.setContent('<body style="margin:0;background:white">')
      const base = await page.screenshot()
      await page.setContent(
        '<body style="margin:0;background:white"><i style="position:absolute;left:16px;top:164px;width:2px;height:4px;background:black"></i>'
      )
      const changed = await page.screenshot()
      await page.setViewportSize({ width: 1280, height: 720 })
      assert.deepEqual(await frameDifference(page, base, changed), {
        left: 16,
        top: 164,
        width: 2,
        height: 4,
        bottom: 168,
        scaleX: 1,
        scaleY: 1,
        count: 8,
        peak: 255
      })
    }
    await page.close()
  })
})
