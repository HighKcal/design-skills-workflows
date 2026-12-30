import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser } from '../../../research/browser.mjs'
import { pointer } from '../../../research/change/approach.mjs'
import { withinDialog } from './dialog.mjs'

test('see a button clipped inside the dialog by scrolling there once, never on the page', async () => {
  await withBrowser('chromium', async (b) => {
    const p = await b.newPage({ viewport: { width: 640, height: 320 } })
    await p.setContent(`<style>body{height:1100px}dialog{width:270px;height:200px;overflow:auto;padding:0} button{display:block;height:40px;width:100%}</style>
 <dialog><button autofocus>First</button><p style="height:135px;margin:0"></p><button onclick="this.parentElement.close()">Last</button></dialog>
 <script>document.querySelector('dialog').showModal()</script>`)
    const d = pointer(p, 200)
    const last = p.locator('button').last(),
      first = p.locator('button').first()
    const a = await withinDialog(last, d)
    assert.equal(a.start.problem, 'covered or clipped')
    assert.equal(a.move.dy, 15)
    assert.equal(a.end.scroll, 0)
    const seen = await withinDialog(last, d)
    assert.equal(seen.move, undefined)
    assert.equal(d.commands.length, 2)
    const again = await withinDialog(first, d)
    assert.equal(again.move.dy, -15)
    assert.equal(again.end.scroll, 0)
    await withinDialog(last, d)
    await d.click(last)
    assert.equal(await p.locator('dialog').isVisible(), false)
    await p.close()
  })
})
