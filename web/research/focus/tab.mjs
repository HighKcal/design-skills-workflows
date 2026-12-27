import assert from 'node:assert/strict'

export async function containsFocus(locator) {
  return locator.evaluate(el => el === document.activeElement || el.contains(document.activeElement))
}

// Lab helper for a fresh page with a single top-level document. A body stop
// describes activeElement. It does not tell us where the browser chrome focused.
export async function tabRoute(locator, { start = 'Tab', limit = 90, reverse = true } = {}) {
  assert.ok(start === 'Tab' || start === 'Shift+Tab', 'Use Tab or Shift+Tab')
  assert.ok(Number.isSafeInteger(limit) && limit > 0 && limit <= 500, 'Invalid key budget')
  assert.equal(typeof reverse, 'boolean')
  assert.equal(await locator.count(), 1, 'Need exactly one target')
  const page = locator.page()
  const steps = []
  let bodyStops = 0, key = start, turn = null
  for (;;) {
    if (await containsFocus(locator)) return { reached: true, steps, turn }
    if (steps.length === limit) return { reached: false, steps, turn }
    if (reverse && turn === null && bodyStops >= 2) {
      key = key === 'Tab' ? 'Shift+Tab' : 'Tab'
      turn = steps.length
    }
    await page.keyboard.press(key)
    const target = await page.evaluate(() => {
      const element = document.activeElement
      if (element === document.body) return 'body'
      return element ? element.localName + (element.id ? '#' + element.id : '') : 'none'
    })
    steps.push({ key, target })
    if (target === 'body') bodyStops++
  }
}
