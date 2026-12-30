import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withBrowser, visit } from '../research/browser.mjs'
import { exercise, names, trip, readSvg } from '../research/change/trace.mjs'

const site = 'research/change/passage'
const mobile = { width: 320, height: 640 }
const [a, b, , d] = names
const browse = (fn) =>
  withBrowser('chromium', (browser) =>
    visit(browser, site, mobile, async (p, errors) => {
      await fn(p)
      assert.deepEqual(errors, [])
    })
  )

test('deliberate wrong summary: both stored files correct; words near the button are not', () =>
  browse(async (page) => {
    const run = await exercise(page, {
      steps: [['open', a], ['choose', b], ['get'], ['cancel'], ['get']],
      afterAction: async (p, i) => {
        if (i === 2)
          await p.evaluate(() => {
            const from = document.getElementById('from'),
              to = document.getElementById('to')
            const previous = from.textContent
            from.textContent = to.textContent
            to.textContent = previous
          })
      }
    })
    assert.equal(run.checked.aligned, true)
    assert.deepEqual(run.display, [
      [2, 'summary'],
      [3, 'summary']
    ])
  }))

test('old bytes under the right name during the second edit only', () =>
  browse(async (page) => {
    const run = await exercise(page, {
      steps: [['open', a], ['choose', b], ['apply'], ['get'], ['choose', d], ['get'], ['cancel'], ['get']],
      afterAction: async (p, i) => {
        await p.evaluate((i) => {
          const issue = document.getElementById('save')
          if (i === 1) window.initial = issue.href
          if (i === 5) {
            window.newer = issue.href
            issue.href = window.initial
          }
          if (i === 6) issue.href = window.newer
        }, i)
      }
    })
    assert.deepEqual(run.checked.different, [{ ordinal: 6, action: 'get', field: 'files', want: [b], got: [a] }])
    assert.deepEqual(run.display, [[6, 'file name']])
    assert.equal(run.rows[3].samples[0].name, run.rows[5].samples[0].name)
    assert.equal(run.rows[3].samples[0].hash, run.rows[7].samples[0].hash)
    assert.notEqual(run.rows[3].samples[0].hash, run.rows[5].samples[0].hash)
  }))

test('make a choice, open details, cancel, apply and revisit without a download', () =>
  browse(async (page) => {
    const steps = trip.filter(([action]) => action !== 'get')
    const result = await exercise(page, { back: true, steps })
    assert.deepEqual(result.checked, { aligned: true, different: [], unknown: [] })
    assert.deepEqual(result.display, [])
    assert.ok(result.rows.every((r) => !r.receipt && !r.files.length))
  }))

test('unexpected artwork headings or ticket fields cannot pass as a known trip', () => {
  assert.equal(readSvg([]), 'Unexpected SVG')
  assert.equal(readSvg(Array(12).fill('')), 'Unexpected service')
})
