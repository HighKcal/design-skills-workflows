// Keep the first usable position on a vertical, single-document route.
// Only for known controls. A reporter still checks their labels and the resulting pictures.
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { settle } from '../browser.mjs'
import { act, holdPointer } from '../review-console.mjs'

function inspect(el) {
  const r = el.getBoundingClientRect()
  const x = Math.floor((r.left + r.right) / 2),
    y = Math.floor((r.top + r.bottom) / 2)
  const base = { x, y, scroll: scrollY, top: r.top, bottom: r.bottom }
  if (!r.width || !r.height || r.height > innerHeight || x < 0 || x >= innerWidth)
    return { ...base, problem: 'choose a visible hit target' }
  const edge = Math.min(2, Math.floor(r.height / 3))
  const probe = [Math.floor(r.top + edge), y, Math.ceil(r.bottom - edge) - 1]
  const misses = probe
    .map((pos) => {
      const hit = document.elementFromPoint(x, pos)
      if (hit && el.contains(hit)) return null
      for (let b = hit; b; b = b.parentElement) {
        if (!['sticky', 'fixed'].includes(getComputedStyle(b).position)) continue
        const box = b.getBoundingClientRect()
        if (box.bottom <= innerHeight / 2) return { top: box.bottom }
        if (box.top >= innerHeight / 2) return { bottom: box.top }
      }
      return { unknown: true }
    })
    .filter(Boolean)
  const top = Math.max(0, ...misses.map((b) => b.top ?? 0))
  const bottom = Math.min(innerHeight, ...misses.map((b) => b.bottom ?? innerHeight))
  const dy = r.top < top ? Math.floor(r.top - top) : Math.ceil(Math.max(0, r.bottom - bottom))
  if (!dy && misses.length) return { ...base, problem: 'covered or clipped' }
  return { ...base, dy }
}

export const aim = (locator) => locator.evaluate(inspect)

// For review captures pass 200 to match prepareVisit. Timings are retained separately
// from the bare coordinate commands understood by first-use.mjs.
export function pointer(page, delay = 0) {
  const commands = []
  async function send(command) {
    assert.ok(!(await holdPointer(page, command)), 'native list still open')
    await act(page, command)
    commands.push(command)
    if (delay) await wait(delay)
    await settle(page)
  }
  async function approach(target, hover = false) {
    const { width, height } = page.viewportSize()
    const seen = new Set()
    for (let n = 0; n < 8; n++) {
      const point = await aim(target)
      assert.ok(!point.problem, JSON.stringify(point))
      if (!point.dy) {
        if (hover) {
          await send(`m ${point.x} ${point.y}`)
          const after = await aim(target)
          assert.ok(!after.dy && !after.problem, 'target obscured on hover')
          assert.equal(await hit(target, point), true, 'target moved on hover')
        }
        return point
      }
      const state = [point.scroll, point.top, point.dy].join(':')
      assert.ok(!seen.has(state), 'wheel did not reveal control ' + state)
      seen.add(state)
      await send(`m ${Math.floor(width / 2)} ${Math.floor(height / 2)}`)
      await send(`w ${point.dy}`)
      if (!delay) await wait(100)
    }
    throw Error('inspect scroll path')
  }
  async function click(target) {
    const point = await approach(target)
    await send(`c ${point.x} ${point.y}`)
    return point
  }
  return { commands, send, approach, click }
}

export function hit(target, { x, y }) {
  return target.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), { x, y })
}
