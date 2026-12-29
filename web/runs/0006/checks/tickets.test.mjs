import assert from 'node:assert/strict'
import { test } from 'node:test'
import { screens, visit, withBrowser } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { activate, connect, save, select, verifyFile } from './journey.mjs'
import { run, sides, targets } from './plans.mjs'

for (const side of sides) test(side+' x2 detects a swapped lantern, last stop or ticket', () =>
  withBrowser('chromium', browser => visit(browser, run+'/'+side+'/out/x2', screens[1], async (page, errors) => {
    const ui = await connect(page, 'x2')
    const {initial, one, two} = targets('x2')
    const files = watchDownloads(page)
    try {
      await ui.verify(initial)
      if (ui.start) await activate(ui.start)
      await select(ui, one)
      const lamp = page.locator('.lantern')
      const old = await lamp.evaluate(el => el.outerHTML)
      const {receipt:{name},bytes} = await save(ui, one, files)
      for (const part of ['옆걸음 꽃게','21:00','정문','우물가','보라색']) {
        const altered = bytes.toString().replace(part, '')
        assert.notEqual(altered, bytes.toString())
        assert.throws(() => verifyFile(ui, one, {name,bytes:Buffer.from(altered)}))
      }
      await select(ui, two)
      assert.throws(() => verifyFile(ui, two, {name,bytes}))
      const current = await lamp.evaluate(el => el.outerHTML)
      await lamp.evaluate((el, html) => {el.outerHTML = html}, old)
      const mixed = await ui.describe()
      assert.deepEqual(mixed.key, two)
      assert.equal(mixed.panel.shape, '꽃게')
      assert.equal(mixed.panel.color, '보라색')
      assert.deepEqual(mixed.matches, [])
      await lamp.evaluate((el, html) => {el.outerHTML = html}, current)
      await ui.verify(two)
      await page.locator('#summary li:last-child, #schedule li:last-child').evaluate(el => {
        el.lastElementChild.textContent = '우물가'
      })
      await assert.rejects(ui.verify(two), /contents of plan/)
      assert.deepEqual(errors, [])
    } finally { files.close() }
  }, {acceptDownloads:true})))
