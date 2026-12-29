import assert from 'node:assert/strict'
import { test } from 'node:test'
import { screens, withBrowser, visit } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { activate, connect, save, select, verifyFile } from './journey.mjs'
import { run, sides, targets } from './plans.mjs'

for (const side of sides) test(side+' x1 detects an old illustration, swapped text and a stale receipt', () =>
  withBrowser('chromium', browser => visit(browser, run+'/'+side+'/out/x1', screens[1], async (page, errors) => {
    const ui = await connect(page, 'x1')
    const {initial, one, two} = targets('x1')
    const files = watchDownloads(page)
    try {
      await ui.verify(initial)
      await activate(ui.start)
      await select(ui, one)
      const {receipt:{name}, bytes} = await save(ui, one, files)
      const text = bytes.toString()
      for (const bad of [text.replace('옆걸음 꽃게','재채기 고래'),
        text.replace('버드나무 아래','우물가'),text.replace('보라색','노란색'),
        text.replace('20:35','20:30'),text+text]) {
        assert.throws(() => verifyFile(ui, one, {name, bytes:Buffer.from(bad)}))
      }
      assert.throws(() => verifyFile(ui, one, {name, bytes:Buffer.from([0xff])}))
      const art = page.locator('.meeting > :first-child')
      const picture = await art.evaluate(el => el.outerHTML)
      await select(ui, two)
      const latest = await art.evaluate(el => el.outerHTML)
      await art.evaluate((el, markup) => { el.outerHTML = markup }, picture)
      const old = await ui.describe()
      assert.deepEqual(old.key, two)
      assert.deepEqual(old.matches, [])
      assert.equal(old.panel.shape, '꽃게')
      await assert.rejects(ui.verify(two), /contents of plan/)
      await art.evaluate((el, markup) => { el.outerHTML = markup }, latest)
      await ui.verify(two)
      assert.throws(() => verifyFile(ui, two, {name, bytes}))
      const list = page.locator('#shows,.stops')
      await list.evaluate(el => {
        const start = el.firstElementChild.querySelector('b')
        const end = el.lastElementChild.querySelector('b')
        const old = start.textContent
        start.textContent = end.textContent
        end.textContent = old
      })
      await assert.rejects(ui.verify(two), /contents of plan/)
      assert.deepEqual(errors, [])
    } finally {
      files.close()
    }
  }, {acceptDownloads:true})))
