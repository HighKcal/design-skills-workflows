import assert from 'node:assert/strict'
import test from 'node:test'
import { withBrowser, screens } from '../../../research/browser.mjs'
import { prepareVisit } from '../../../research/first-use.mjs'
import { journey } from './travel.mjs'

const markup = `<!doctype html><meta charset="UTF-8"><style>
body { margin: 0; height: 2300px }
label { position: relative; display:inline-block; padding: 15px; border: solid 1px }
header { position:fixed; inset:0 0 auto; height:45px; background:white; z-index:2 }
section { position:absolute; top:640px }
section:last-child { top:1690px }
</style><header></header>
<label id="behind">Covered</label>
<section><label><input type="radio" name="a" value="p" checked>p</label>
<label><input type="radio" name="a" value="q">q</label></section>
<section><label><input type="radio" name="b" value="u" checked>u</label>
<label><input type="radio" name="b" value="v">v</label></section>`

function controls(page) {
  return {
    option: (col, key) => page.locator('label').filter({has: page.locator('[value=' + key + ']')}),
    read: () => page.locator('input:checked').evaluateAll(all => all.map(el => el.value))
  }
}

test('restore a selected scene with coordinates from a new page', async () => {
  await withBrowser('chromium', async browser => {
    for (const viewport of screens.slice(0,2)) {
      const fresh = async () => {
        const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
        await page.setContent(markup)
        return page
      }
      const page = await fresh()
      const ui = controls(page)
      const move = journey(page, ui)
      await move.select(['q','v'])
      await move.edge('top')
      assert.equal(await page.evaluate(() => scrollY), 0)
      await move.select(['p','v'])
      await move.rest()
      const ready = move.inputs()
      assert.ok(ready.some(s => s.startsWith('w ')))
      const top = await page.evaluate(() => scrollY)
      const shot = await page.screenshot()
      await move.edge('bottom')
      assert.ok(await page.evaluate(() => scrollY > 0))
      assert.ok(ready.length < move.inputs().length)
      await page.close()
      const next = await fresh()
      assert.equal(await prepareVisit(next, ready), true)
      assert.deepEqual(await controls(next).read(), ['p','v'])
      assert.equal(await next.evaluate(() => scrollY), top)
      assert.deepEqual(await next.screenshot(), shot)
      await next.close()
    }
  })
})

test('never advance selection by clicking a fixed overlay or a hidden element', async () => {
  await withBrowser('chromium', async browser => {
    const page = await browser.newPage({ viewport: screens[1] })
    await page.setContent(markup + '<label hidden style="display:none" id="gone">x</label>')
    const move = journey(page, controls(page))
    for (const id of ['#gone','#behind']) {
      await assert.rejects(move.click(page.locator(id)), /No visible target|Scroll did not expose/)
    }
    assert.ok(!move.inputs().some(s => s.startsWith('c ')))
  })
})
