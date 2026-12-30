// Hold one key to the point of a second keydown. Never request the file here.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { visitFile } from '../../../research/local-file.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { masks, sides, source, scratch, writeJSON, pairs } from './records.mjs'
import { pointToChoice } from './mark.mjs'
import { identify } from './journey.mjs'

export const trials = { again: ['Enter', true], still: ['Enter', false], space: ['Space', true] }

function trace() {
  const events = []
  for (const type of ['keydown', 'keyup', 'click', 'focusin'])
    document.addEventListener(
      type,
      (event) => {
        const el = event.target
        events.push({
          type,
          code: event.code,
          key: event.key,
          repeat: event.repeat,
          trusted: event.isTrusted,
          time: event.timeStamp,
          tag: el.tagName,
          id: el.id,
          text: el.innerText?.trim().slice(0, 60)
        })
      },
      true
    )
  window.readHoldEvents = () => events.slice()
}

export function verify(events, action, trial) {
  const [code, repeat] = trials[trial]
  const key = events.filter((e) => e.type === 'keydown' || e.type === 'keyup')
  assert.deepEqual(
    key.map((e) => [e.type, e.code, e.repeat, e.trusted]),
    [
      ['keydown', code, false, true],
      ...(repeat ? [['keydown', code, true, true]] : []),
      ['keyup', code, false, true]
    ]
  )
  assert.equal(key[0].id, action)
  assert.ok(key[1].time - key[0].time >= 480, 'second event arrived too early')
  const activations = events.filter((e) => e.type === 'click')
  return {
    repeatedOn: repeat ? key[1].id : null,
    elapsed: key[1].time - key[0].time,
    activated: activations.map((e) => e.id || e.tag)
  }
}

export async function hold(page, pair, action, trial, log = {}) {
  let stage = 'setup'
  const arrivals = (log.arrivals = [])
  const arrival = (d) => arrivals.push({ stage, name: d.suggestedFilename() })
  page.on('download', arrival)
  const downloads = watchDownloads(page)
  try {
    const { ui, keys, initial, choice, tabTo } = await pointToChoice(page, pair)
    await tabTo(ui[action])
    const before = await ui.check(initial, choice)
    await page.evaluate(trace)
    const [code, again] = trials[trial]
    const files = await downloads.during(
      async () => {
        stage = 'first'
        await page.keyboard.down(code)
        await wait(500)
        stage = again ? 'repeat' : 'release'
        if (again) await page.keyboard.down(code)
        stage = 'release'
        await page.keyboard.up(code)
        stage = 'settle'
        await settle(page)
      },
      { timeout: 0, quiet: 400 }
    )
    const events = (log.events = await page.evaluate(() => window.readHoldEvents()))
    assert.equal(files.length, arrivals.length)
    const summary = verify(events, action, trial)
    const expected = action === 'apply' ? choice : initial
    const after = await ui.check(expected, expected)
    const receipts = files.map((f) => identify(ui, f))
    return { keys, before, after, events, ...summary, receipts, arrivals }
  } finally {
    page.off('download', arrival)
    downloads.close()
  }
}

async function run(batch, engine, subset) {
  assert.ok(['pair', 'original'].includes(batch))
  assert.ok(subset.length && subset.every((k) => pairs.includes(k)) && new Set(subset).size === subset.length)
  const dir = await scratch('hold')
  const results = []
  for (const pair of subset)
    await withBrowser(engine, async (b) => {
      for (const side of batch === 'pair' ? masks : sides)
        for (const viewport of screens.slice(0, 2))
          for (const [mode, load] of [
            ['file', visitFile],
            ['http', visit]
          ])
            for (const action of ['apply', 'cancel'])
              for (const trial of Object.keys(trials)) {
                const id = [engine, pair, side, viewport.width, mode, action, trial].join('-')
                const log = {}
                try {
                  const value = await load(
                    b,
                    source(pair, side),
                    viewport,
                    async (p, issues) => {
                      const row = await hold(p, pair, action, trial, log)
                      assert.deepEqual(issues, [])
                      return row
                    },
                    { acceptDownloads: true }
                  )
                  await writeJSON(join(dir, id + '.json'), value)
                  const { repeatedOn, activated, receipts, elapsed } = value
                  results.push({ id, repeatedOn, activated, receipts, elapsed })
                  if (receipts.length)
                    console.log(
                      id,
                      activated,
                      receipts.map((r) => r.key)
                    )
                } catch (e) {
                  results.push({ id, error: e.message, ...log })
                  console.error(id, e.message)
                  process.exitCode = 1
                }
              }
    })
  await writeJSON(join(dir, 'summary.json'), results)
  console.log(
    'trials',
    results.length,
    'unverified',
    results.filter((r) => r.error).length,
    'downloads in verified paths',
    results.flatMap((r) => r.receipts || []).length,
    'downloads observed during unverified paths',
    results.flatMap((r) => r.arrivals || []).length
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await run(process.argv[2], process.argv[3], process.argv.length === 4 ? pairs : process.argv.slice(4))
