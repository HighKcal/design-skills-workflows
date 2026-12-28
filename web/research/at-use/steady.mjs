// A laboratory manipulation of the small bead studio, never an arbitrary page.
// Same controls and data in every visit. Stop before clicking a different target.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { screens, settle, visit, withBrowser } from '../browser.mjs'

export const site = 'research/at-use/beads'
export const motions = [
  { from: 4, to: 15, view: 'middle' },
  { from: 15, to: 4, view: 'middle' },
  { from: 10, to: 17, view: 'end' },
  { from: 10, to: 1, view: 'end' }
]

export async function position(page, { from, to, view }) {
  await page.getByRole('radio', { name: '노을' }).check()
  const row = page.getByRole('combobox', { name: '줄 선택' })
  await row.selectOption({ label: from + '줄' })
  await settle(page)
  const button = page.getByRole('button', { name: from < to ? '다음 줄' : '이전 줄' })
  await button.evaluate((el, view) => {
    const top = el.getBoundingClientRect().y + scrollY
    const offset = view === 'middle' ? (innerHeight - el.offsetHeight) / 2 : 16
    window.scrollTo({ top: Math.max(0, top - offset), behavior: 'instant' })
  }, view)
  await settle(page)
  const { x, y, width, height } = await button.boundingBox()
  const point = [x + width / 2, y + height / 2]
  const start = await page.evaluate(() => ({
    y: scrollY,
    room: document.documentElement.scrollHeight - innerHeight - scrollY
  }))
  assert.equal(Number(await page.locator('#number').innerText()), from)
  return { button, point, start }
}

export async function trace(page, motion, { follow = false } = {}) {
  const { button, point, start } = await position(page, motion)
  const { from, to } = motion
  const delta = Math.sign(to - from)
  let reached = from
  let maxMove = 0
  let firstLoss = null
  do {
    const aim = await button.evaluate((el, [x, y]) => {
      const r = el.getBoundingClientRect()
      const top = document.elementFromPoint(x, y)
      const other = top?.closest('button,summary,select,input,label,#picture')
      return {
        hit: el.contains(top),
        under: other ? (other.id || other.tagName.toLowerCase()) : null,
        distance: Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y),
        scroll: scrollY
      }
    }, point)
    maxMove = Math.max(maxMove, Math.round(aim.distance))
    if (!aim.hit && firstLoss === null) {
      firstLoss = {
        at: reached, move: Math.round(aim.distance),
        scroll: aim.scroll - start.y, under: aim.under
      }
      if (!follow) break
    }
    if (follow) await button.click()
    else await page.mouse.click(...point)
    await settle(page)
    assert.equal(Number(await page.locator('#number').innerText()), reached + delta)
    reached += delta
  } while (reached !== to)
  return { ...motion, start, reached, maxMove, firstLoss }
}

async function experiment(browser, name, viewport, { after, hold, follow }) {
  for (const motion of motions) {
    await visit(browser, site, viewport, async (page, issues) => {
      if (after) await page.evaluate(() => {
        document.querySelector('.working').append(document.querySelector('.step'))
      })
      if (!hold) await page.addStyleTag({ content: 'body{min-height:0!important}' })
      const data = await trace(page, motion, { follow })
      assert.deepEqual(issues, [])
      console.log(JSON.stringify({ engine: name, width: viewport.width, after, hold, follow, ...data }))
    })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const requested = process.argv.slice(2)
  for (const name of (requested.length ? requested : ['chromium', 'firefox', 'webkit'])) {
    await withBrowser(name, async browser => {
      for (const viewport of screens) {
        for (const after of [false, true]) for (const hold of [false, true]) {
          for (const follow of [false, true]) {
            await experiment(browser, name, viewport, { after, hold, follow })
          }
        }
      }
    })
  }
}
