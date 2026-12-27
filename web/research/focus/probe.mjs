import assert from 'node:assert/strict'
import { withBrowser, visit, settle } from '../browser.mjs'

const viewport = { width: 720, height: 600 }

async function trial(browser, mode, path, action, input, intervention = '') {
  return visit(browser, 'research/focus', viewport, async (page, problems) => {
    const active = () => page.evaluate(() => document.activeElement.id || document.activeElement.tagName)
    await page.selectOption('#mode', mode)
    if (path === 'wheel') {
      const distance = await page.locator('#list').evaluate(list => Math.round(list.getBoundingClientRect().top))
      await page.mouse.move(600, 420)
      await page.mouse.wheel(0, distance)
      await page.waitForFunction(y => scrollY >= y - 1, distance)
    } else {
      const link = page.locator('a[href="' + path + '"]')
      if (input === 'click') await link.click()
      else await link.press('Enter')
      await page.waitForFunction(hash => location.hash === hash && scrollY > 0, path)
    }
    if (input === 'click') await page.click('#second')
    else {
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      assert.equal(await active(), 'second', 'Opening item with the keyboard')
      await page.keyboard.press('Enter')
    }
    assert.equal(await active(), 'close')
    const previous = await page.evaluate(intervention => {
      const read = () => document.activeElement.id || document.activeElement.tagName
      window.trace = {}
      window.addEventListener('popstate', () => { trace.pop = read() }, { once: true })
      document.addEventListener('close', () => {
        trace.capture = read()
        if (intervention === 'move') document.querySelector('#first').focus()
        if (intervention === 'input') document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
        trace.beforeHandler = read()
      }, { capture: true, once: true })
      document.querySelector('dialog').addEventListener('close', () => { trace.afterHandler = read() })
      return { url: history.state.from, y: scrollY }
    }, intervention)
    if (action === 'Esc') await page.keyboard.press('Escape')
    else await page.goBack()
    await page.waitForFunction(() => trace.afterHandler && !document.querySelector('dialog').open)
    await settle(page)
    const trace = await page.evaluate(() => window.trace)
    assert.equal(page.url(), previous.url)
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - previous.y) <= 1, 'Scroll position changed')
    const returned = await active()
    await page.keyboard.press('Tab')
    const next = await active()
    assert.deepEqual(problems, [])
    const result = [mode, path, input, action, intervention, trace.pop, trace.capture, returned, next]
    if (intervention) {
      assert.equal(returned, trace.beforeHandler, result.join(' '))
      if (intervention === 'move') assert.equal(next, 'second')
    } else if (mode === 'guarded' || path === 'wheel') {
      assert.deepEqual([returned, next], ['second', 'third'], result.join(' '))
    }
    return result
  })
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  await withBrowser(engine, async browser => {
    console.log(engine, browser.version())
    console.log('mode | path | input | action | intervention | popstate | close(capture) | focus | Tab')
    for (const mode of ['native', 'guarded']) {
      for (const path of ['#list', '#heading', 'wheel']) {
        for (const action of ['Esc', 'Back']) {
          for (const input of path === 'wheel' ? ['click'] : ['click', 'Tab']) {
            console.log((await trial(browser, mode, path, action, input)).join(' | '))
          }
        }
      }
    }
    for (const intervention of ['move', 'input']) {
      console.log((await trial(browser, 'guarded', '#list', 'Back', 'Tab', intervention)).join(' | '))
    }
  })
}
