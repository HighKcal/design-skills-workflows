import assert from 'node:assert/strict'
import { settle } from '../../../research/browser.mjs'
import { containsFocus as focused, tabRoute } from '../../../research/focus/tab.mjs'
import { stable } from './facts.mjs'

export { focused }

const switches = new WeakMap()
export const changesOfDirection = page => switches.get(page) || 0

export async function pressTo(locator, key = 'Tab') {
  const page = locator.page()
  const { reached, steps, turn } = await tabRoute(locator, { start: key })
  if (turn !== null) switches.set(page, changesOfDirection(page) + 1)
  assert.ok(reached, 'No keyboard path to ' + locator + '. Last stops ' + JSON.stringify(steps.slice(-7)))
  await settle(page)
  assert.ok(await focused(locator), 'Focus changed during rendering')
  return steps.length
}

export async function visibleFocus(locator) {
  return locator.evaluate(el => {
    const r = el.getBoundingClientRect()
    const width = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left))
    const height = Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top))
    return { top: Math.round(r.y), height: Math.round(r.height),
      pixels: Math.round(width * height), ring: document.activeElement.matches(':focus-visible') }
  })
}

export async function activate(locator, action, key = 'Enter') {
  if (action === 'keys') {
    await pressTo(locator)
    await locator.page().keyboard.press(key)
  } else if (action === 'touch') {
    await locator.tap()
  } else await locator.click()
}

// Leave the current document and really traverse history. Restoring the old draft
// is optional. Restored selections and visible content must describe the same thing.
export async function leaveAndReturn(page) {
  const previous = page.url()
  await page.goto('about:blank')
  assert.equal(page.url(), 'about:blank')
  await page.goBack({ waitUntil: 'load' })
  await stable(page, 300)
  assert.equal(new URL(page.url()).pathname, new URL(previous).pathname)
  return page.evaluate(() => performance.getEntriesByType('navigation').at(-1)?.type || 'unknown')
}
