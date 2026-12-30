// Collect one fresh opening and one independent edit route per site and viewport.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { pointer, hit } from '../../../research/change/approach.mjs'
import { prepareVisit } from '../../../research/first-use.mjs'
import { digest } from '../../../research/observe.mjs'
import { captureRoot } from '../../../research/outputs.mjs'
import { manifest, plainPng } from '../../../research/review-screens.mjs'
import {
  sides,
  widths,
  source,
  sources,
  scratch,
  locate,
  writeJSON,
  pairs,
  spec,
  title,
  exact
} from './records.mjs'
import { connect, select } from './screen.mjs'

export async function snap(page, folder, width, stage, read, expected) {
  const name = title(width, stage)
  async function state() {
    await settle(page)
    const { current, choice } = await read()
    assert.deepEqual({ current, choice }, expected, name + ' identity')
    const scroll = await page.evaluate(() => [scrollX, scrollY])
    return { current, choice, scroll }
  }
  const prior = await state()
  const png = await page.screenshot({ caret: 'hide' })
  plainPng(png)
  assert.equal(png.readUInt32BE(16), width)
  assert.equal(png.readUInt32BE(20), width === 390 ? 844 : 900)
  assert.deepEqual(await state(), prior, name + ' changed during capture')
  await writeFile(join(folder, name + '.png'), png, { flag: 'wx' })
  return { name, png: digest(png), ...prior }
}

async function render(browser, pair, side, width, out) {
  const folder = await outputFolder(join(out, side, 'views', pair))
  const site = source(pair, side)
  const data = await sources(site)
  const { initial, current, choice } = spec(pair)
  const viewport = { width, height: width === 390 ? 844 : 900 }
  const frames = {}
  const open = async (callback) =>
    visit(browser, site, viewport, async (page, issues) => {
      const alerts = []
      page.on('download', () => alerts.push('unexpected download'))
      page.on('dialog', (d) => {
        alerts.push(d.type())
        d.dismiss()
      })
      const ui = await connect(page, pair)
      const result = await callback(page, ui)
      assert.deepEqual([...issues, ...alerts], [])
      return result
    })
  const start = await open(async (page, ui) => {
    await prepareVisit(page, [])
    frames.first = await snap(page, folder, width, 'first', ui.read, { current: initial, choice: initial })
    const finger = pointer(page, 200)
    // Where a booth has two controls, change the split before its player.
    await select(ui, finger, initial, current, true)
    await finger.click(ui.apply)
    await ui.check(current, current)
    await select(ui, finger, current, choice)
    await finger.send('m 1 1')
    await ui.check(current, choice)
    return finger.commands
  })
  // Begin the actual mid-edit capture with only what a fresh recipient will receive.
  const next = await open(async (page, ui) => {
    await prepareVisit(page, start)
    frames.pick = await snap(page, folder, width, 'pick', ui.read, { current, choice })
    const finger = pointer(page, 200)
    const point = await finger.approach(ui.apply, true)
    frames.commit = await snap(page, folder, width, 'commit', ui.read, { current, choice })
    assert.ok(await hit(ui.apply, point), 'apply moved')
    const before = finger.commands.slice()
    await finger.send(`c ${point.x} ${point.y}`)
    frames.done = await snap(page, folder, width, 'done', ui.read, { current: choice, choice })
    return { before, finish: finger.commands.slice(before.length) }
  })
  assert.deepEqual(await sources(site), data)
  return { pair, side, width, sources: data, start, ...next, frames }
}

async function capture(selected, dest) {
  assert.ok(
    selected.length && selected.every((p) => pairs.includes(p)) && new Set(selected).size === selected.length
  )
  const out = await scratch('frames')
  const reports = []
  await withBrowser('chromium', async (browser) => {
    for (const pair of selected)
      for (const side of sides)
        for (const width of widths) {
          const item = await render(browser, pair, side, width, out)
          reports.push(item)
          locate(reports, pair, width, item.sources)
          await writeJSON(join(out, [side, pair, width].join('-') + '.json'), item)
          console.log(side, pair, width, ...Object.values(item.frames).map((v) => v.scroll[1]))
        }
  })
  const names = manifest('0007')
    .map(([f]) => f)
    .filter((f) => selected.includes(f.split('/')[0]))
  for (const side of sides) {
    const made = reports
      .filter((r) => r.side === side)
      .flatMap((r) => Object.values(r.frames).map((v) => r.pair + '/' + v.name + '.png'))
    assert.deepEqual(made.sort(), [...names].sort())
  }
  await writeJSON(join(out, 'visits.json'), reports)
  if (!dest) return
  for (const { pair, side, frames } of reports) {
    const sub = join(side, 'views', pair)
    const target = await outputFolder(join(dest, sub))
    for (const { name, png } of Object.values(frames)) {
      const file = name + '.png'
      const bytes = await exact(join(out, sub, file))
      assert.equal(digest(bytes), png)
      await writeFile(join(target, file), bytes, { flag: 'wx' })
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const first = process.argv[2]
  assert.ok(first === 'all' || pairs.includes(first))
  await capture(first === 'all' ? pairs : [first], await captureRoot(new URL('../', import.meta.url)))
}
