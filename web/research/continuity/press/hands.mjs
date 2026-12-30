import { visit, settle } from '../../browser.mjs'
import { watchDownloads } from '../../downloads.mjs'

// Log real event order. A requested delay does not identify which frame ran first.
function monitor() {
  const key = (el) =>
    el?.closest?.('label')?.querySelector('input').value || el?.closest?.('#download')?.id || el?.nodeName
  const state = (el) => [performance.now(), key(el), key(document.activeElement), scrollY]
  window.events = []
  for (const type of [
    'keydown',
    'pointerdown',
    'pointerup',
    'click',
    'change',
    'resize',
    'scroll',
    'dragstart',
    'dragend',
    'pointercancel'
  ])
    window.addEventListener(
      type,
      (e) => {
        events.push([type, ...state(e.target)])
        if (e.key === 'ArrowRight') requestAnimationFrame(() => events.push(['key-frame', ...state(e.target)]))
      },
      true
    )
  const media = () =>
    Array.from(
      document.querySelector('style[data-layout]')?.sheet.cssRules || [],
      (rule) => rule.media.mediaText
    ).join(',')
  let baseline
  addEventListener('DOMContentLoaded', () => {
    baseline = media()
  })
  window.see = ({ x, y, target }) => {
    const el =
      target === 'download'
        ? document.getElementById('download')
        : document.querySelector('input[value="' + target + '"]')
    const r = el.getBoundingClientRect()
    return {
      id: key(document.elementFromPoint(x, y)),
      x: r.x,
      y: r.y,
      sy: scrollY,
      active: key(document.activeElement),
      chosen: [...document.querySelectorAll('input:checked')].map((e) => e.value),
      recap: document.querySelector('#recap').textContent,
      recapShown: document.querySelector('#recap').getClientRects().length > 0,
      history: history.state,
      restored: media() === baseline,
      dock: getComputedStyle(document.querySelector('.export')).position
    }
  }
}
const at = (page, pos) => page.evaluate((arg) => see(arg), pos)
async function trial(
  page,
  serial,
  { test, height, width, target = 'download', where = 'lower', pass = 0, wait = 0, cancel = false }
) {
  await page.setViewportSize({ width, height })
  await page.goto(new URL('/index.html?trial=' + serial, page.url()).href)
  await settle(page)
  const bag = watchDownloads(page)
  for (const key of ['Tab', 'ArrowDown', 'ArrowDown', 'Tab']) await page.keyboard.press(key)
  await settle(page)
  const pos = await page.evaluate(
    ({ where, target }) => {
      const el =
        target === 'download'
          ? document.getElementById('download')
          : document.querySelector('input[value="' + target + '"]')
      const b = el.getBoundingClientRect()
      if (where === 'here') el.scrollIntoView({ block: 'center' })
      else if (where === 'edge' && b.top < innerHeight - 5) scrollTo(0, 0)
      else if (where === 'edge') scrollBy(0, Math.round(b.top + 18 - innerHeight))
      else if (where === 'upper') scrollBy(0, Math.round(b.bottom - 18))
      else if (where === 'lower') scrollBy(0, Math.round(b.top + 18 - innerHeight))
      else if (where === 'middle') scrollBy(0, Math.round(b.y + b.height / 2 - innerHeight / 2))
      const r = el.getBoundingClientRect()
      return {
        target,
        x: Math.floor(r.left + r.width / 2),
        y:
          where === 'upper'
            ? 5
            : ['middle', 'here'].includes(where)
              ? Math.floor(r.y + r.height / 2)
              : innerHeight - 5
      }
    },
    { where, target }
  )
  await settle(page)
  if (test === 'one') {
    const e = await page.locator('[value="09:20"]').boundingBox()
    if (e.y > 0 && e.y + e.height < height) await page.mouse.click(e.x + e.width / 2, e.y + e.height / 2)
    await settle(page)
  }
  await page.mouse.move(pos.x, pos.y)
  await page.evaluate(() => (events.length = 0))
  const before = await at(page, pos)
  if (
    before.id !== target ||
    before.chosen.join(' ') !== 'atlas-case 09:20' ||
    (test === 'key' && before.active !== '09:20')
  )
    throw Error(JSON.stringify({ test, pos, before }))
  let held, off
  const got = await bag.during(
    async () => {
      if (test === 'key') {
        await page.keyboard.press('ArrowRight')
        if (wait) await page.waitForTimeout(wait)
      }
      await page.mouse.down()
      if (['edge', 'one', 'return', 'wide', 'narrow'].includes(test))
        await page.setViewportSize({
          width: width + (test === 'wide' ? 1 : test === 'narrow' ? -1 : 0),
          height: height + (test === 'return' ? -1 : ['one', 'edge'].includes(test) ? 1 : 0)
        })
      await settle(page)
      held = await at(page, pos)
      if (cancel) {
        await page.mouse.move(3, Math.floor(height / 2), { steps: 4 })
        off = await at(page, { ...pos, x: 3, y: Math.floor(height / 2) })
      }
      await page.mouse.up()
      await settle(page)
    },
    { timeout: target === 'download' && !cancel ? 300 : 0, quiet: 50 }
  )
  bag.close()
  const after = await at(page, pos)
  const events = await page.evaluate(() => window.events)
  const between = events
    .slice(
      events.findIndex((x) => x[0] === 'pointerdown'),
      events.findIndex((x) => x[0] === 'pointerup')
    )
    .some((x) => x[0] === 'key-frame')
  const session = test === 'key' ? '11:40' : '09:20'
  const project = target === 'cloth-journal' && !cancel ? target : 'atlas-case'
  const title = project === 'atlas-case' ? 'Atlas case' : 'Cloth journal'
  const values = after.chosen.join(' ') === project + ' ' + session
  const chosen =
    values &&
    after.recap.includes(title) &&
    after.recap.includes(session) &&
    after.history?.project === project &&
    after.history?.session === session
  const link = target === 'download' && !cancel
  const file = got.length === (link ? 1 : 0) && got.every(atlasFile)
  const moved = before.x !== held.x || before.y !== held.y
  const action = events.filter((e) => e[0] === 'click' && e[2] === target).length
  const down = events.find((e) => e[0] === 'pointerdown')?.[2]
  const up = events.find((e) => e[0] === 'pointerup')?.[2]
  const received =
    down === target &&
    chosen &&
    file &&
    action === (cancel ? 0 : 1) &&
    (cancel ? off.id !== target : up === target)
  const ok = received && held.id === target && after.restored
  return {
    test,
    pass,
    wait,
    cancel,
    where,
    target,
    width,
    height,
    pos,
    between,
    before,
    held,
    after,
    events,
    down,
    up,
    received,
    chosen,
    file,
    count: got.length,
    action,
    moved,
    ok
  }
}

export function atlasFile({ name, bytes }) {
  if (name !== 'fenloop-2027-05-16-0920-atlas-case.txt') return false
  const lines = bytes
    .toString('utf8')
    .trim()
    .split(/\r?\n/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  const expected = [
    'Fenloop Marbled Papers',
    'Open studio 16 May 2027',
    'Session 09:20',
    'Project Atlas case',
    'Cut size 210 × 290 mm',
    'PULL LIST BY DRAWER',
    'A31 Peacock 18 sheets',
    'A32 Stone 14 sheets',
    'A33 French curl 22 sheets',
    'Grand total 54 sheets',
    'BENCH DROPS — Walking order from the stairs',
    '1. Skylight — Tutor Nell',
    'A31 Peacock 12 sheets',
    'A32 Stone 4 sheets',
    'Bench subtotal 16 sheets',
    '2. Long Oak — Tutor Ivo',
    'A32 Stone 10 sheets',
    'A33 French curl 8 sheets',
    'Bench subtotal 18 sheets',
    '3. Window — Tutor Rémy',
    'A31 Peacock 6 sheets',
    'A33 French curl 14 sheets',
    'Bench subtotal 20 sheets'
  ]
  return lines.length === expected.length && lines.every((line, i) => line === expected[i])
}

const limits = [
  { test: 'return', width: 390, height: 497, where: 'here' },
  ...[365, 720, 1000, 1200].flatMap((w) =>
    ['wide', 'narrow'].flatMap((test) =>
      ['cloth-journal', 'download'].map((target) => ({
        test,
        width: test === 'wide' ? w : w + 1,
        height: 680,
        target,
        where: 'here'
      }))
    )
  )
]
const tests = [
  ...limits,
  { test: 'steady', width: 320, height: 360 },
  { test: 'steady', width: 320, height: 360, cancel: true },
  { test: 'steady', width: 320, height: 360, where: 'upper', target: 'cloth-journal' },
  { test: 'steady', width: 320, height: 360, where: 'middle', target: 'cloth-journal', cancel: true },
  { test: 'one', width: 320, height: 360 },
  { test: 'one', width: 320, height: 360, cancel: true },
  { test: 'edge', width: 720, height: 496, where: 'edge' },
  { test: 'edge', width: 720, height: 496, where: 'edge', cancel: true },
  ...[0, 0, 0, 3, 3, 3, 10, 20].map((wait, pass) => ({
    test: 'key',
    target: 'cloth-journal',
    where: 'upper',
    width: 320,
    height: 360,
    wait,
    pass
  }))
]

export async function hands(b, engine, site, dir, cases = tests) {
  const rows = []
  await visit(b, dir, { width: 320, height: 360 }, async (page, issues) => {
    await page.addInitScript(monitor)
    for (const test of cases) {
      const result = await trial(page, rows.length, test)
      rows.push({ engine, site, ...result })
      if (issues.length) throw Error(issues.join(', '))
    }
  })
  return rows
}
