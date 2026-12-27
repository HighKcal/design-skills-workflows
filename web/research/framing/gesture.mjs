// Exercise a real tap after a short horizontal stroke in isolated mobile Chromium.
// Count contact, click and visible result separately. No application event is synthesized.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { screens, withBrowser } from '../browser.mjs'

export async function strokeAndTap(page, surface, control, { delay = 0, via = 'page', stroke = true } = {}) {
  if (!Number.isInteger(delay) || delay < 0 || !['page', 'cdp', 'locator'].includes(via))
    throw Error('Unsupported gesture setup')
  const stage = await surface.boundingBox()
  const target = await control.boundingBox()
  assert.ok(stage && target, 'Surface and control must be visible')
  const controlPoint = { x: target.x + target.width / 2, y: target.y + target.height / 2 }
  const point = i => ({ x: stage.x + stage.width / 2 - 8 * i, y: stage.y + stage.height / 2 })
  const hit = (el, p) => el.contains(document.elementFromPoint(p.x, p.y))
  assert.ok(await control.evaluate(hit, controlPoint), 'Tap would miss the control')
  if (stroke) {
    assert.ok(await surface.evaluate(hit, point(0)) && await surface.evaluate(hit, point(10)),
      'Stroke would miss the surface')
  }
  const session = await page.context().newCDPSession(page)
  const recorder = await control.evaluateHandle(el => {
    const events = []
    const types = ['pointerdown', 'touchstart', 'pointerup', 'pointercancel', 'touchend', 'click']
    const collect = event => events.push({
      type: event.type, at: Math.round(performance.now()), control: el.contains(event.target),
      trusted: event.isTrusted
    })
    for (const type of types) document.addEventListener(type, collect, { passive: true, capture: true })
    return {
      events,
      close() { for (const type of types) document.removeEventListener(type, collect, true) }
    }
  })
  try {
    const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    if (stroke) {
      await send('touchStart', [point(0)])
      for (let i = 1; i <= 10; i++) await send('touchMove', [point(i)])
      await send('touchEnd', [])
    }
    if (delay) await wait(delay)
    if (via === 'page') await page.touchscreen.tap(controlPoint.x, controlPoint.y)
    if (via === 'locator') await control.tap()
    if (via === 'cdp') {
      await send('touchStart', [controlPoint])
      await send('touchEnd', [])
    }
    await wait(150)
    const events = await recorder.evaluate(r => r.events)
    assert.ok(events.every(e => e.trusted), 'Additional scripted events')
    const touch = events.find(e => e.control && e.type === 'touchstart')
    const end = events.find(e => !e.control && e.type === 'touchend')
    assert.ok(touch && (!stroke || end) && events.some(e => e.control && e.type === 'touchend'),
      'Incomplete touch contacts')
    return {
      gap: stroke ? touch.at - end.at : null,
      clicks: events.filter(e => e.control && e.type === 'click').length,
      cancelled: events.some(e => e.type === 'pointercancel' && !e.control)
    }
  } finally {
    await recorder.evaluate(r => r.close())
    await recorder.dispose()
    await session.detach()
  }
}

export function fixture(kind) {
  assert.ok(['rest', 'plain', 'fixed', 'native'].includes(kind))
  const scrolling = kind === 'native'
  const touch = scrolling ? 'pan-x pan-y pinch-zoom' : kind === 'fixed' ? 'pinch-zoom' : 'auto'
  return `<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{margin:0}
section{position:absolute;inset:66px 16px 125px;background:#ddd;
  overflow:${scrolling ? 'auto' : 'hidden'};touch-action:${touch}}
div{height:100%;width:${scrolling ? '1000px' : '100%'};
  background:repeating-linear-gradient(100deg,#ebdbac 0 38px,#ecd3c2 38px 76px)}
input{position:absolute;width:48px;height:48px;left:171px;top:776px;margin:0}
</style><section><div></div></section><input type="checkbox" aria-label="표시">`
}

export async function controlTrial(browser, kind, delay, via) {
  const ctx = await browser.newContext({
    viewport: screens[1], isMobile: true, hasTouch: true, deviceScaleFactor: 1, offline: true
  })
  try {
    const page = await ctx.newPage()
    await page.setContent(fixture(kind))
    const input = page.getByRole('checkbox')
    assert.equal(await input.isChecked(), false)
    const event = await strokeAndTap(page, page.locator('section'), input, {
      delay, via, stroke: kind !== 'rest'
    })
    return { kind, delay, via, ...event, checked: await input.isChecked() }
  } finally { await ctx.close() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await withBrowser('chromium', async browser => {
    for (let round = 1; round <= 2; round++) {
      for (const kind of ['rest', 'plain', 'fixed', 'native']) {
        for (const delay of kind === 'rest' ? [0] : [0, 120, 300, 450]) {
          for (const via of ['page', 'cdp']) {
            const result = await controlTrial(browser, kind, delay, via)
            console.log(JSON.stringify({ round, ...result }))
          }
        }
      }
    }
  })
}
