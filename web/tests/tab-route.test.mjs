import assert from 'node:assert/strict'
import test from 'node:test'
import { withBrowser } from '../research/browser.mjs'
import { fixture, reentry } from '../research/focus/reentry.mjs'
import { tabRoute, containsFocus } from '../research/focus/tab.mjs'

for (const engine of ['chromium', 'firefox', 'webkit']) {
  test(engine + ' can return from a textarea via real keys, without assuming the next stop', async () => {
    await withBrowser(engine, async browser => {
      for (const edit of ['none', 'type', 'insert']) {
        const route = await reentry(browser, 390, edit, true)
        assert.ok(route.reached)
        assert.equal(route.steps.at(-1).target, 'button#first')
        if (route.turn !== null) {
          const forward = route.steps.slice(0, route.turn)
          assert.equal(forward.filter(o => o.target === 'body').length, 2)
          assert.ok(forward.every(o => o.key === 'Tab'))
          assert.ok(route.steps.slice(route.turn).every(o => o.key === 'Shift+Tab'))
        }
      }
      const page = await browser.newPage()
      try {
        await page.setContent(fixture)
        const first = page.locator('#first')
        const next = page.locator('#next')
        await assert.rejects(tabRoute(first, { start: 'Enter' }), /Tab/)
        await assert.rejects(tabRoute(first, { limit: 0 }), /budget/)
        await assert.rejects(tabRoute(page.locator('a')), /exactly/)
        assert.deepEqual(await tabRoute(first, { limit: 1 }),
          { reached: true, steps: [{ key: 'Tab', target: 'button#first' }], turn: null })
        assert.equal((await tabRoute(first)).steps.length, 0)
        await page.keyboard.press('Tab')
        assert.ok(await containsFocus(next))
        assert.ok((await tabRoute(first, { start: 'Shift+Tab', limit: 1 })).reached)
        await page.setContent('<button id="outside">Outside</button><dialog><button id="only">Only</button></dialog>')
        await page.locator('dialog').evaluate(d => d.showModal())
        const outside = page.locator('#outside')
        const blocked = await tabRoute(outside, { limit: 13 })
        assert.equal(blocked.reached, false)
        assert.equal(blocked.steps.length, 13)
        assert.ok(!await containsFocus(outside))
        await page.keyboard.press('Escape')
        await page.locator('dialog').waitFor({ state: 'hidden' })
        assert.ok((await tabRoute(outside)).reached)
      } finally { await page.close() }
    })
  })
}
