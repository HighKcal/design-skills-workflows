import test from 'node:test'
import assert from 'node:assert/strict'
import { withBrowser } from '../../../research/browser.mjs'
import { hold, judge } from './press.mjs'

test('activation requires one actual click and releasing off the control cancels', async () => {
  await withBrowser('chromium', async (b) => {
    const page = await b.newPage({ viewport: { width: 390, height: 844 } })
    await page.setContent(
      '<button style="margin:100px 40px;width:180px;height:40px" onclick="this.textContent=+this.textContent+1">0</button>'
    )
    const button = page.locator('button')
    const on = await hold(page, button, { outside: false })
    assert.ok(on.correct)
    assert.equal(await button.innerText(), '1')
    const click = on.events.find((e) => e.type === 'click')
    assert.equal(judge([...on.events, click], false), false)
    const off = await hold(page, button, { outside: true })
    assert.ok(off.correct)
    assert.equal(await button.innerText(), '1')
    assert.equal(judge(on.events, true), false)
    assert.equal(judge(off.events, false), false)
  })
})

test('a late move can cancel a perfectly still press', async () => {
  await withBrowser('chromium', async (b) => {
    const page = await b.newPage({ viewport: { width: 390, height: 844 } })
    await page.setContent(`<button style="margin:100px 40px;width:190px;height:50px"
    onpointerdown="setTimeout(()=>this.style.transform='translateY(-6px)',100)"
    onclick="this.textContent='changed'">now</button>`)
    const button = page.locator('button')
    const miss = await hold(page, button, { outside: false, edge: true })
    assert.equal(miss.correct, false)
    assert.equal(miss.same, false)
    assert.deepEqual(miss.point, miss.end)
    assert.equal(await button.innerText(), 'now')
    assert.equal(
      miss.events.some((e) => e.inside && e.type === 'click'),
      false
    )
  })
})
