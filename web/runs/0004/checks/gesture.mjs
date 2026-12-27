// Supplemental only. A short lateral stroke followed by a request for the whole image.
// One viewer has a fixed crop, so the same physical stroke need not pan the image.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { withBrowser, screens, visit } from '../../../research/browser.mjs'
import { strokeAndTap } from '../../../research/framing/gesture.mjs'
import { storyUI } from './story.mjs'
import { inViewer } from './article-paths.mjs'
import { stable } from './facts.mjs'

const base = fileURLToPath(new URL('../', import.meta.url))
async function trial(page, issues, wait) {
  const ui = await storyUI(page)
  const separate = ui.kind === 'alternate'
  await ui.buttons.first().tap()
  await inViewer(ui, 0)
  if (separate) await ui.zoom.tap()
  await stable(page, 180)
  const button = separate ? page.locator('#fit-button') : ui.zoom
  const frame = ui.kind === 'juxtapose' ? ui.stage.locator('.crop') : ui.stage
  const measure = () => frame.evaluate(el => {
    const box = el.getBoundingClientRect()
    const photo = el.querySelector('img').getBoundingClientRect()
    const r = [photo.left - box.left, photo.top - box.top, photo.width, photo.height]
    return {
      geometry: r.map(v => Math.round(v)),
      fits: r[0] > -1 && r[1] > -1 && photo.right < box.right + 1 && photo.bottom < box.bottom + 1
    }
  })
  const start = await measure()
  assert.ok(!start.fits && await button.isEnabled())
  assert.match(await button.innerText(), /전체 보기/)
  const { clicks, cancelled, gap } = await strokeAndTap(page, frame, button, {
    stroke: wait !== null, delay: wait ?? 0
  })
  await stable(page, 120)
  await inViewer(ui, 0)
  const end = await measure()
  let retry = null
  if (!end.fits) {
    await stable(page, 500)
    await button.tap()
    await stable(page, 200)
    await inViewer(ui, 0)
    retry = (await measure()).fits
  }
  return { clicks, cancelled, gap, start, end, retry, issues }
}

const count = Number(process.argv[2] || '3')
assert.ok(Number.isInteger(count) && count > 0 && count <= 20)
let errors = 0
await withBrowser('chromium', async browser => {
  for (let i = 0; i < count; i++) for (const pair of ['story1', 'story2'])
    for (const wait of [null, 0, 120, 450]) for (const side of i % 2 ? ['after', 'before'] : ['before', 'after']) {
      const info = { pair, side, i, wait }
      try {
        const details = await visit(browser, join(base, side, 'out', pair), screens[1],
          (p, issues) => trial(p, issues, wait), { hasTouch: true, isMobile: true, reducedMotion: 'no-preference' })
        console.log(JSON.stringify({ ...info, ...details }))
      } catch (error) {
        errors++
        console.log(JSON.stringify({ ...info, error: error.message.slice(0, 250) }))
      }
    }
})
if (errors) process.exitCode = 1
