import test from 'node:test'
import assert from 'node:assert/strict'
import { withBrowser } from '../research/browser.mjs'
import { controlTrial, fixture, strokeAndTap } from '../research/framing/gesture.mjs'

test('count input and an independent native result, without assuming a universal time limit', () =>
  withBrowser('chromium', async browser => {
    for (const via of ['page', 'cdp']) {
      for (const kind of ['rest', 'plain', 'fixed', 'native']) {
        const row = await controlTrial(browser, kind, 0, via)
        assert.ok([0, 1].includes(row.clicks))
        assert.equal(row.checked, row.clicks === 1)
        if (kind === 'rest') {
          assert.equal(row.gap, null)
          assert.equal(row.checked, true)
        } else assert.ok(Number.isInteger(row.gap) && row.gap >= 0)
      }
    }
  }))

test('an obstructed control or a missing gesture region is inconclusive', () =>
  withBrowser('chromium', async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    await page.setContent(fixture('fixed'))
    const pane = page.locator('section'), button = page.locator('input')
    await page.addStyleTag({ content: 'body::after{content:"";position:fixed;inset:0}' })
    await assert.rejects(strokeAndTap(page, pane, button), /Tap would miss/)
    await assert.rejects(strokeAndTap(page, pane, button, { delay: -100 }), /Unsupported/)
    await page.addStyleTag({ content: 'body::after{bottom:100px}' })
    await assert.rejects(strokeAndTap(page, pane, button), /Stroke would miss/)
    await page.close()
  }))
