// Supplementary inspection of the viewing windows. These observations are
// related to individual comments. They are not extra requirements for W4.
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { screens, visit, withBrowser, outputFolder } from '../../../research/browser.mjs'
import framing from '../../../research/framing/detail.js'
import { guard, objectUI, inspect } from './objects.mjs'
import { base, center, stable } from './facts.mjs'
import { engines } from './matrix.mjs'

// Manually marked rectangles including a narrow margin. The two pairs of gold
// flecks and the five openings can each be inspected over multiple views.
export const features = {
  24780: {
    low: [716, 657, 815, 757], middle: [822, 568, 920, 670], high: [987, 453, 1088, 557],
    smallLeft: [906, 483, 960, 540], smallRight: [967, 583, 1020, 636]
  },
  25675: {
    top: [563, 249, 632, 293], bottom: [552, 878, 625, 917], side: [291, 396, 352, 461]
  }
}

const schemes = {
  gallery: ['#scale', '#more', '#less', '#reset'],
  cards: ['#zoom-level', '#zoom-in', '#zoom-out', '#fit'],
  list: ['#zoom-reset', '#zoom-in', '#zoom-out', '#zoom-reset'],
  strip: ['#scale', '#increase', '#decrease', '#scale']
}

export function range(id, viewport) {
  const regions = Object.entries(features[id])
  const primary = regions.filter(([name]) => name !== 'side')
  const keep = [0, 1, 2, 3].map(i => (i < 2 ? Math.min : Math.max)(...primary.map(([, rect]) => rect[i])))
  const inside = rect => rect.every((n, i) => i < 2 ? n >= viewport[i] : n <= viewport[i])
  const whole = regions.filter(([, rect]) => inside(rect)).map(([name]) => name)
  const centers = regions.filter(([, [l, t, r, b]]) => {
    const x = (l + r) / 2, y = (t + b) / 2
    return inside([x, y, x, y])
  }).map(([name]) => name)
  return { keep, whole, centers, together: inside(keep) }
}

async function measure(ui, id, read) {
  const file = guard(id).image
  const result = await ui.photo.evaluate(el => {
    const r = el.getBoundingClientRect()
    const parent = el.parentElement
    const p = parent.getBoundingClientRect()
    const l = p.left + parent.clientLeft, t = p.top + parent.clientTop
    const w = parent.clientWidth, h = parent.clientHeight
    return {
      source: el.currentSrc, size: [el.naturalWidth, el.naturalHeight],
      image: [r.x, r.y, r.width, r.height], frame: [l, t, w, h],
      offscreen: l < -1 || t < -1 || l + w > innerWidth + 1 || t + h > innerHeight + 1
    }
  })
  assert.equal(base(result.source), base(file))
  assert.deepEqual(result.size, [1200, 1200])
  const [x, y, width, height] = result.image
  const [left, top, w, h] = result.frame
  assert.ok(w > 0 && h > 0 && width > 0 && height > 0 && Math.abs(width - height) < 2)
  const zoom = Number.parseFloat(await read.innerText())
  assert.ok(zoom >= 1)
  const rect = [(left - x) / width, (top - y) / height, (left + w - x) / width, (top + h - y) / height]
    .map(n => Math.max(0, Math.min(1, n)) * 1200)
  const { keep, ...counts } = range(id, rect)
  const ideal = framing.planDetail(result.size, [w, h], keep, zoom)
  return { zoom, image: result.image, frame: result.frame, offscreen: result.offscreen,
    rect: rect.map(n => Math.round(n * 10) / 10), ...counts, possible: ideal.possible }
}

async function trace(page, id, prefix) {
  const ui = await objectUI(page)
  const [read, more, less, fit] = schemes[ui.kind].map(s => page.locator(s))
  const stage = ui.photo.locator('..')
  const observations = {}
  const sample = async label => {
    await stable(page)
    await page.mouse.move(0, 0)
    const state = observations[label] = await measure(ui, id, read)
    if (prefix) await page.screenshot({ path: prefix + '-' + label + '.png' })
    return state
  }
  await inspect(ui, guard(id))
  assert.equal((await sample('open')).zoom, 1)
  await more.click()
  await sample('plus')
  await fit.click()
  assert.equal((await sample('fit')).zoom, 1)
  // Click the same relative point in the unzoomed image on all four sites.
  await center(stage)
  const point = id === 24780 ? [902, 605] : [597, 270]
  const box = await ui.photo.boundingBox()
  await page.mouse.click(box.x + box.width * point[0] / 1200, box.y + box.height * point[1] / 1200)
  const tapped = await sample('point')
  if (tapped.zoom > 1) await fit.click()
  assert.equal((await sample('return')).zoom, 1)
  if (ui.close) {
    await page.locator('#detail').click()
    await sample('detail')
    let n = 0
    while (await less.isEnabled()) {
      assert.ok(++n <= 6)
      await less.click()
      await sample('less-' + n)
    }
  }
  return { kind: ui.kind, observations }
}

async function main(args) {
  assert.ok(args.every(v => [...engines, '--paired', '--pictures'].includes(v)))
  const selected = engines.filter(v => args.includes(v))
  const sides = args.includes('--paired') ? ['pair/A', 'pair/B'] : ['before', 'after']
  const root = fileURLToPath(new URL('../', import.meta.url))
  let directory
  if (args.includes('--pictures')) {
    directory = await mkdtemp(join(await outputFolder('work/0004'), 'details-'))
    console.error(directory)
  }
  for (const engine of selected.length ? selected : engines) await withBrowser(engine, async browser => {
    for (const screen of screens) for (const id of [24780, 25675])
      for (const pair of ['objects1', 'objects2']) for (const side of sides) {
        const name = [engine, screen.width, id, pair, side.split('/').at(-1)].join('-')
        const prefix = directory && join(directory, name)
        await visit(browser, join(root, side, 'out', pair), screen, async (page, issues) => {
          const result = await trace(page, id, prefix)
          console.log(JSON.stringify({ engine, width: screen.width, pair, side, id, ...result, issues }))
        })
      }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2))
