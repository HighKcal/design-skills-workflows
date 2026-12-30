// Supplementary diagnostic. Retaining an edit and bringing an opener into view are separate.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { visit, withBrowser, screens, settle } from '../../../research/browser.mjs'
import { aim, pointer } from '../../../research/change/approach.mjs'
import { setTimeout as wait } from 'node:timers/promises'
import { pairs, masks, sides, source, scratch, writeJSON } from './records.mjs'
import { connect, select } from './screen.mjs'
import { focused, sample } from './focus.mjs'
import { withinDialog } from './dialog.mjs'

async function turn(browser, pair, side, viewport, close, base) {
  const name = [pair, side, viewport.width, close].join('-')
  const dir = join(base, name)
  await mkdir(dir)
  const rotated = { width: viewport.height, height: viewport.width }
  return visit(browser, source(pair, side), viewport, async (p, issues) => {
    const shot = (step) => p.screenshot({ path: join(dir, step + '.png') })
    const ui = await connect(p, pair)
    const hand = pointer(p, 200)
    const { initial } = ui.task
    const choice = pair.startsWith('x') ? 'DT-42' : 'G3'
    await select(ui, hand, initial, choice)
    await hand.click(ui.detail)
    await ui.opened()
    await shot('opening')
    await p.setViewportSize(rotated)
    await wait(260)
    await settle(p)
    await shot('wide')
    const dialog = close === 'press' ? await withinDialog(ui.close, hand) : { start: await aim(ui.close) }
    if (close === 'press') {
      if (dialog.move) await shot('scrolled')
      await hand.click(ui.close)
    } else await p.keyboard.press('Escape')
    await ui.closed()
    await settle(p)
    const rightAway = await aim(ui.detail)
    await wait(280)
    const held = await ui.read()
    const focus = await focused(ui.detail)
    const point = await aim(ui.detail)
    const visible = !point.dy && !point.problem
    const target = await sample(p)
    await shot('back')
    await p.keyboard.press('Tab')
    await settle(p)
    const next = await sample(p)
    await shot('tab')
    const state = held.current === initial && held.choice === choice
    const item = {
      name,
      state,
      held,
      focus,
      visible,
      target,
      point,
      rightAway,
      next,
      dialog,
      inputs: hand.commands,
      issues
    }
    console.log(name, state, focus, visible, Math.round(point.y), next.name?.slice(0, 25))
    await writeJSON(join(dir, 'row.json'), item)
    return item
  })
}
const [task, kind] = process.argv.slice(2)
const selected = task === 'all' ? pairs : [task]
assert.ok(selected.every((x) => pairs.includes(x)) && ['pair', 'original'].includes(kind))
const dir = await scratch('turn')
const results = []
await withBrowser('chromium', async (b) => {
  for (const pair of selected)
    for (const side of kind === 'pair' ? masks : sides)
      for (const viewport of [screens[1], screens[3]])
        for (const close of ['escape', 'press']) {
          results.push(await turn(b, pair, side, viewport, close, dir))
        }
})
await writeJSON(join(dir, 'turns.json'), results)
