// Follow the registered controls outside the original Chromium key trace, without CDP.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { withBrowser, screens, settle, visit } from '../../../research/browser.mjs'
import { visitFile } from '../../../research/local-file.mjs'
import { connect } from './screen.mjs'
import { focused } from './focus.mjs'
import { pairs, masks, sides, source, scratch, writeJSON } from './records.mjs'

function stop() {
  const el = document.activeElement
  const box = el.closest('label') || el
  const styles = [...new Set([el, box, el.nextElementSibling, box.parentElement].filter(Boolean))].map((n) => {
    const s = getComputedStyle(n)
    return [n.tagName, n.className, s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow]
  })
  const r = box.getBoundingClientRect()
  return {
    type: el.type,
    active: el.name || el.className,
    value: el.value,
    highlight: el.matches(':focus-visible'),
    text: box.innerText?.replace(/\s+/g, ' ').trim().slice(0, 92),
    selected: el.checked ?? el.getAttribute('aria-pressed'),
    scroll: [scrollX, scrollY],
    rect: [r.left, r.top, r.right, r.bottom],
    styles
  }
}

export async function pointToChoice(page, pair) {
  const ui = await connect(page, pair)
  const keys = []
  const bags = pair[0] === 'x'
  const choice = bags ? 'DT-42' : 'G3'
  const initial = ui.task.initial
  async function press(key) {
    await page.keyboard.press(key)
    await settle(page)
    keys.push(key)
  }
  async function tabTo(locator) {
    for (let i = 0; i < 22; i++) {
      if (await focused(locator)) return
      await press('Tab')
    }
    throw Error('No Tab route to ' + locator)
  }
  async function forward(d, from, to) {
    await d.tabTo(from)
    for (let i = 0; i < 3 && !(await focused(to)); i++) await d.press('ArrowRight')
    assert.ok((await focused(to)) && (await to.isChecked()))
  }
  if (ui.radio) await forward({ tabTo, press }, ui.radio(initial), ui.radio(choice))
  else await ui.edit({ tabTo, press }, initial, choice, forward)
  return { keys, press, tabTo, ui, choice, initial, bags }
}

export async function mark(page, pair, out) {
  const { keys, press, ui, choice, initial, bags } = await pointToChoice(page, pair)
  const records = {},
    photos = {}
  async function photo(label, clear = false) {
    const target = await page.evaluate(stop)
    const png = await page.screenshot({ path: join(out, label + '.png') })
    if (!clear) assert.ok(target.selected === true || target.selected === 'true', 'focus on selected control')
    const evidence = await ui.check(initial, choice)
    records[label] = { keys: keys.slice(), target, evidence }
    photos[label] = png
    return target
  }
  const focus = await photo('move')
  if (!bags) {
    assert.equal(focus.active, 'last')
    for (const k of ['Shift+Tab', 'ArrowLeft', 'ArrowRight']) await press(k)
    assert.equal((await photo('other')).active, 'player')
    await press('Tab')
  } else {
    await press('Tab')
    await press('Shift+Tab')
  }
  const tab = await photo('tab')
  assert.equal(focus.active, tab.active)
  assert.equal(focus.value, tab.value)
  assert.equal(focus.text, tab.text)
  // Only the last picture is a diagnostic control. No script modifies focus during the key route.
  await page.evaluate(() => document.activeElement.blur())
  await settle(page)
  const neutral = await photo('clear', true)
  assert.equal(await page.evaluate(() => document.activeElement === document.body), true)
  const same = (a, b) => photos[a].equals(photos[b])
  const summary = {
    moveCleared: same('move', 'clear'),
    tabCleared: same('tab', 'clear'),
    moveOffset: focus.scroll[1] - neutral.scroll[1],
    moveVisible: focus.highlight,
    tabVisible: tab.highlight,
    ...(!bags && {
      both: same('move', 'other'),
      otherCleared: same('other', 'clear'),
      otherOffset: records.other.target.scroll[1] - neutral.scroll[1],
      otherVisible: records.other.target.highlight
    })
  }
  await writeJSON(join(out, 'state.json'), { records, summary })
  return summary
}

async function run(batch, engines, only) {
  assert.ok(['pair', 'original'].includes(batch))
  assert.ok(engines.length && engines.every((e) => ['chromium', 'webkit', 'firefox'].includes(e)))
  if (only.length) {
    assert.equal(new Set(only).size, only.length)
    assert.ok(
      only.every(
        (id) =>
          engines.includes(id.split('-')[0]) &&
          /^(chromium|webkit|firefox)-[xy][12]-(A|B|before|after)-(390|1440)-(file|http)$/.test(id) &&
          (batch === 'pair' ? masks : sides).includes(id.split('-')[2])
      )
    )
  }
  const dir = await scratch('mark')
  const results = []
  for (const engine of engines)
    await withBrowser(engine, async (b) => {
      for (const pair of pairs)
        for (const side of batch === 'pair' ? masks : sides)
          for (const screen of screens.slice(0, 2)) {
            for (const [mode, load] of [
              ['file', visitFile],
              ['http', visit]
            ]) {
              const id = [engine, pair, side, screen.width, mode].join('-')
              if (only.length && !only.includes(id)) continue
              const path = join(dir, id)
              await mkdir(path)
              try {
                const result = await load(b, source(pair, side), screen, async (p, issues) => {
                  const summary = await mark(p, pair, path)
                  assert.deepEqual(issues, [])
                  return summary
                })
                results.push({ id, ...result })
                if (
                  result.moveCleared ||
                  result.tabCleared ||
                  result.both ||
                  result.moveOffset ||
                  result.otherOffset ||
                  result.otherCleared ||
                  !result.tabVisible ||
                  result.otherVisible === false ||
                  !result.moveVisible
                )
                  console.log(id, result)
              } catch (e) {
                results.push({ id, error: e.message })
                console.error(id, e.message)
                process.exitCode = 1
              }
            }
          }
    })
  if (only.length) assert.deepEqual(results.map((r) => r.id).sort(), only.toSorted())
  await writeJSON(join(dir, 'summary.json'), results)
  console.log('paths', results.length, 'unchecked', results.filter((r) => r.error).length)
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const selected = process.argv.indexOf('--only')
  const engines = process.argv.slice(3, selected < 0 ? undefined : selected)
  const only = selected < 0 ? [] : process.argv.slice(selected + 1)
  if (selected >= 0) assert.ok(only.length)
  assert.equal(engines.length, new Set(engines).size)
  await run(process.argv[2], engines, only)
}
