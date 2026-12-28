import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { act } from '../../../research/review-console.mjs'
import { settle } from '../../../research/browser.mjs'
import { same } from './facts.mjs'

// Discover reproducible inputs on the visible page. The resulting route contains no
// selectors or answers, and the presentation replays only c, m, w and key events.
function target(el) {
  const box = el.getBoundingClientRect()
  if (!box.width || !box.height) return { hidden: true }
  const mid = (start, size, fraction) => Math.round(start + size * fraction)
  for (const fy of [.5,.3,.7,.15,.85]) for (const fx of [.5,.3,.7,.15,.85]) {
    const x = mid(box.left, box.width, fx)
    const y = mid(box.top, box.height, fy)
    if (x < 1 || x >= innerWidth - 1 || y < 1 || y >= innerHeight - 1) continue
    const top = document.elementFromPoint(x, y)
    if (top && (el.contains(top) || top.closest('label')?.control === el)) return { x, y }
  }
  return {
    delta: mid(box.top, box.height, .5) - Math.round(innerHeight / 2),
    box: [box.left, box.top, box.width, box.height].map(Math.round)
  }
}

export function journey(page, ui) {
  const steps = []
  async function send(step) {
    await act(page, step)
    steps.push(step)
    await wait(200)
    await settle(page)
  }
  const rest = async () => {
    const point = await page.evaluate(() => {
      const active = 'button,a,input,summary,select,textarea,label,[tabindex],[role=button],[role=radio]'
      for (const [x,y] of [[2,2],[5,5],[10,9],[20,4],[4,27]]) {
        const hit = document.elementFromPoint(x,y)
        if (hit && !hit.closest(active)) return [x,y]
      }
      return null
    })
    assert.ok(point, 'Find an unoccupied point')
    await send('m ' + point.join(' '))
  }
  async function click(locator) {
    assert.equal(await locator.count(), 1, String(locator))
    for (let n=0; n<4; n++) {
      const pt = await locator.evaluate(target)
      if (pt.x !== undefined) {
        await send('c ' + pt.x + ' ' + pt.y)
        return
      }
      assert.ok(!pt.hidden && Math.abs(pt.delta) > 1, 'No visible target ' + JSON.stringify(pt))
      await rest()
      await send('w ' + pt.delta)
    }
    throw Error('Scroll did not expose ' + locator)
  }
  async function select(key) {
    for (const col of [0,1]) {
      const old = await ui.read()
      if (old[col] === key[col]) continue
      const next = old.with(col, key[col])
      await click(ui.option(col,key[col]))
      assert.deepEqual(await ui.read(), next, 'Selection independence after ' + key[col])
    }
    assert.ok(same(await ui.read(), key))
  }
  async function edge(where) {
    assert.ok(['top','bottom'].includes(where))
    await rest()
    const delta = () => page.evaluate(top => {
      const doc = document.scrollingElement
      return Math.round(top ? -doc.scrollTop : doc.scrollHeight - doc.clientHeight - doc.scrollTop)
    }, where === 'top')
    for (let i=0; i<4 && Math.abs(await delta())>1; i++) await send('w ' + (await delta()) * 2)
    assert.ok(Math.abs(await delta()) <= 1, 'Could not reach ' + where)
  }
  return { select, click, edge, rest, send, inputs: () => [...steps] }
}
