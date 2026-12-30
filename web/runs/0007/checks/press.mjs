// Hold on the control for 500 ms. Keep the page stationary except for the labelled height probes.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { screens, visit, withBrowser, settle } from '../../../research/browser.mjs'
import { hit, pointer } from '../../../research/change/approach.mjs'
import { connect, select } from './screen.mjs'
import { masks, sides, pairs, source, scratch, writeJSON } from './records.mjs'

// Retain the JS handle to a private array in the test context. Never force a click.
async function listen(button) {
  return button.evaluateHandle((el) => {
    const events = []
    for (const type of ['pointerdown', 'pointerup', 'click', 'pointercancel', 'change'])
      document.addEventListener(
        type,
        (e) => {
          const r = el.getBoundingClientRect()
          const t = e.target.closest?.('button,input,label,a,summary,[role=button]') || e.target
          events.push({
            type,
            inside: el.contains(e.target),
            connected: el.isConnected,
            name: t.innerText?.trim().slice(0, 70),
            id: t.id,
            x: e.clientX,
            y: e.clientY,
            rect: [r.x, r.y, r.width, r.height],
            time: e.timeStamp,
            scroll: scrollY
          })
        },
        true
      )
    return events
  })
}
export function judge(events, outside) {
  const select = (type) => events.filter((e) => e.type === type)
  const [down] = select('pointerdown'),
    [up] = select('pointerup')
  const clicks = select('click')
  return Boolean(
    select('pointerdown').length === 1 &&
      down.inside &&
      select('pointerup').length === 1 &&
      up.inside !== outside &&
      !select('pointercancel').length &&
      (outside ? clicks.every((e) => !e.inside) : clicks.length === 1 && clicks[0].inside)
  )
}

export async function hold(p, button, { outside, height = 0, edge = false }, snap = async () => {}) {
  const aim = await pointer(p).approach(button, true)
  const point = { x: aim.x, y: edge ? Math.ceil(aim.bottom) - 3 : aim.y }
  const { width, height: h } = p.viewportSize()
  await p.mouse.move(point.x, point.y)
  await settle(p)
  assert.ok(await hit(button, point))
  const trace = await listen(button)
  const box = await button.boundingBox()
  const candidates = [
    [box.x - 12, aim.y],
    [box.x + box.width + 12, aim.y],
    [point.x, box.y - 12],
    [point.x, aim.bottom + 12]
  ]
  const away = candidates.find(([x, y]) => x >= 1 && y >= 1 && x < width - 1 && y < h - 1)
  if (outside) assert.ok(away)
  await snap('ready')
  await p.mouse.down()
  await wait(250)
  if (height) await p.setViewportSize({ width, height: h + height })
  if (outside) await p.mouse.move(...away, { steps: 6 })
  await wait(250)
  const end = outside ? { x: away[0], y: away[1] } : point
  const same = await hit(button, end)
  await snap('held')
  await p.mouse.up()
  await settle(p)
  await wait(180)
  const events = await trace.jsonValue()
  await trace.dispose()
  await snap('released')
  return { outside, height, edge, point, end, same, events, correct: judge(events, outside) && same !== outside }
}

async function trial(b, pair, side, viewport, options, base) {
  const site = source(pair, side)
  const name = [
    pair,
    side,
    viewport.width,
    options.outside ? 'out' : 'in',
    options.height || 0,
    options.edge ? 'edge' : 'middle'
  ].join('-')
  const dir = join(base, name)
  await mkdir(dir)
  return visit(b, site, viewport, async (page, issues) => {
    const ui = await connect(page, pair)
    const d = pointer(page, 200)
    const { initial, current, choice } = ui.task
    const downloads = []
    page.on('download', (e) => downloads.push(e.suggestedFilename()))
    await select(ui, d, initial, current, true)
    await d.click(ui.apply)
    await ui.check(current, current)
    await select(ui, d, current, choice)
    await ui.check(current, choice)
    const shot = (id) => page.screenshot({ path: join(dir, id + '.png'), caret: 'hide' })
    const action = await hold(page, ui.apply, options, shot)
    const final = await ui.read()
    const goal = options.outside ? current : choice
    const pass =
      action.correct && goal === final.current && choice === final.choice && !issues.length && !downloads.length
    const row = { name, pass, action, final, issues, downloads }
    await writeJSON(join(dir, 'record.json'), row)
    console.log(name, pass ? 'ok' : 'inspect')
    return row
  })
}

async function main(task, diagnostics) {
  const pairsToCheck = task === 'all' ? pairs : [task]
  const out = await scratch('held')
  const rows = []
  await withBrowser('chromium', async (browser) => {
    for (const pair of pairsToCheck)
      for (const side of process.argv.includes('--original') ? sides : masks)
        for (const viewport of screens.slice(0, 2)) {
          for (const height of diagnostics ? [1, -1] : [0])
            for (const outside of [false, true]) {
              rows.push(await trial(browser, pair, side, viewport, { outside, height, edge: diagnostics }, out))
            }
        }
  })
  await writeJSON(join(out, 'records.json'), rows)
  const ok = rows.filter((r) => r.pass).length
  console.log('matched', ok, 'of', rows.length)
  if (ok !== rows.length) process.exitCode = 2
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv[2], process.argv.includes('--resize'))
