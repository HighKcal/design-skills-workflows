// Follow real, unforced keyboard paths in the original browser window.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { screens, visit, withBrowser } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { connect } from './screen.mjs'
import { identify } from './journey.mjs'
import { steps, focused } from './focus.mjs'
import { pairs, masks, sides, source, scratch, writeJSON } from './records.mjs'

async function fromRadio(d, locator, target, kind) {
  await d.tabTo(locator, kind)
  const expected = await target.evaluate((el) =>
    [...document.querySelectorAll('input[type=radio]')]
      .filter((e) => e.name === el.name && !e.disabled)
      .indexOf(el)
  )
  const index = await locator.evaluate((el) =>
    [...document.querySelectorAll('input[type=radio]')]
      .filter((e) => e.name === el.name && !e.disabled)
      .indexOf(el)
  )
  assert.ok(Math.min(index, expected) >= 0 && expected !== index)
  for (let i = 0; i < Math.abs(expected - index); i++)
    await d.press(expected > index ? 'ArrowRight' : 'ArrowLeft', kind)
  assert.ok(await focused(target), 'expected radio focus')
  assert.ok(await target.isChecked(), 'expected checked')
}

async function route(ui, d, downloads) {
  const { initial, current, choice } = ui.task
  const receipts = [],
    points = []
  const check = async (active, selected, where) => {
    const row = await ui.check(active, selected)
    points.push({ where, stop: d.trail.length, ...row })
  }
  const press = async (selector, kind, order) => {
    await d.tabTo(selector, kind, order)
    await d.press('Enter', kind)
  }
  const receive = async (active, selected) => {
    await d.tabTo(ui.get, 'get')
    const files = await downloads.during(() => d.press('Enter', 'get'))
    assert.equal(files.length, 1)
    const record = identify(ui, files[0])
    receipts.push(record)
    assert.ok(record.valid && record.key === active, 'expected one current receipt')
    await check(active, selected, 'get')
  }
  const edit = async (active, target) => {
    if (ui.radio) await fromRadio(d, ui.radio(active), ui.radio(target), 'edit')
    else await ui.edit(d, active, target, fromRadio)
    await check(active, target, 'edit')
  }
  await check(initial, initial, 'open')
  // Start by inspecting, receiving and cancelling a change, then commit twice.
  await edit(initial, choice)
  await press(ui.detail, 'look', ui.radio ? 'Shift+Tab' : 'Tab')
  await ui.opened()
  await press(ui.close, 'return')
  await ui.closed()
  await check(initial, choice, 'return')
  await receive(initial, choice)
  await press(ui.cancel, 'cancel')
  await check(initial, initial, 'cancel')
  await edit(initial, current)
  await press(ui.apply, 'apply')
  await check(current, current, 'apply')
  await edit(current, choice)
  await receive(current, choice)
  await press(ui.apply, 'apply')
  await check(choice, choice, 'apply')
  await receive(choice, choice)
  return { points, receipts }
}

const dir = await scratch('keys')
const [task, batch] = process.argv.slice(2)
assert.ok((task === 'all' || pairs.includes(task)) && ['pair', 'original'].includes(batch))
await withBrowser('chromium', async (b) => {
  for (const pair of task === 'all' ? pairs : [task])
    for (const side of batch === 'pair' ? masks : sides)
      for (const viewport of screens.slice(0, 2)) {
        const name = [pair, side, viewport.width].join('-')
        const out = join(dir, name)
        await mkdir(out)
        await visit(
          b,
          source(pair, side),
          viewport,
          async (p, issues) => {
            const ui = await connect(p, pair)
            const record = steps(p, out)
            const downloads = watchDownloads(p)
            try {
              const result = await route(ui, record, downloads)
              assert.deepEqual(issues, [])
              await writeJSON(join(out, 'route.json'), result)
              const inspect = record.trail.filter(
                (r) => !r.target.body && (!r.target.visible || r.target.clips.length || !r.target.name)
              )
              console.log(
                name,
                record.trail.length,
                result.receipts.map((d) => d.key),
                inspect.map((r) => r.number)
              )
            } finally {
              await record.finish()
              downloads.close()
            }
          },
          { acceptDownloads: true }
        )
      }
})
