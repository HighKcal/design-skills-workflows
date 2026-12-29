import assert from 'node:assert/strict'
import { test } from 'node:test'
import { screens, withBrowser, visit } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { connect, save, select, verifyFile } from './journey.mjs'
import { run, sides, targets } from './plans.mjs'

for (const pair of ['y1','y2']) for (const side of sides) test(side+' '+pair+' reads each bench, including its actual pattern', () =>
  withBrowser('chromium', browser => visit(browser, run+'/'+side+'/out/'+pair, screens[1], async (page, errors) => {
    const ui = await connect(page, pair)
    const {initial, one, two} = targets(pair)
    const files = watchDownloads(page)
    try {
      await ui.verify(initial)
      const actions = await select(ui, one)
      if (ui.combo.length) assert.deepEqual(actions[0].keys, ['End','Enter'])
      const {receipt:{name},bytes} = await save(ui, one, files)
      const original = bytes.toString()
      const swapped = original.replace('Rémy', 'TMP').replace('Ivo','Rémy').replace('TMP','Ivo')
      const moved = original.replace('Skylight','TMP').replace('Window','Skylight').replace('TMP','Window')
      for (const text of [swapped, moved, original.replace('A31','A32'),
        original.replace('18 sheets','16 sheets'), original.replace('290 mm','230 mm')]) {
        assert.notEqual(text, original)
        assert.throws(() => verifyFile(ui, one, {name,bytes:Buffer.from(text)}))
      }
      const list = page.locator('#drops,#benches')
      const earlier = await list.innerHTML()
      await select(ui, two)
      assert.throws(() => verifyFile(ui, two, {name, bytes}))
      const latest = await list.innerHTML()
      await list.evaluate((el,html) => {el.innerHTML = html}, earlier)
      const mixed = await ui.describe()
      assert.deepEqual(mixed.key, two)
      assert.equal(mixed.panel.total, '54')
      assert.equal(mixed.panel.drops[0].tutor, 'Rémy')
      await assert.rejects(ui.verify(two), /contents of plan/)
      await list.evaluate((el,html) => {el.innerHTML = html}, latest)
      const good = await ui.verify(two)
      // Swap just two swatches. Labels, counts and totals must not hide this change.
      await list.locator(':scope > li:first-child :is(.chip, .paper, .swatch)')
        .evaluateAll(([a,b]) => {
          const first = getComputedStyle(a).backgroundImage
          a.style.backgroundImage = getComputedStyle(b).backgroundImage
          b.style.backgroundImage = first
        })
      const wrong = await ui.describe()
      assert.deepEqual(wrong.matches, [])
      const first = wrong.panel.drops[0].items
      assert.deepEqual(first.map(t => t[3]), ['French curl','Stone'])
      for (const [i,t] of first.entries()) t[3] = good.panel.drops[0].items[i][3]
      assert.deepEqual(wrong.panel, good.panel)
      assert.deepEqual(errors, [])
    } finally { files.close() }
  }, {acceptDownloads:true})))
