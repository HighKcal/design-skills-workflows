// Compare only a completed, signed visit. Never pass this operator tool to a reader.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { pathToFileURL } from 'node:url'
import { replayVisit } from '../../../research/verify-visit.mjs'
import { replayDifference } from '../../../research/paint.mjs'
import { withBrowser } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { compareDeliveries } from '../../../research/continuity/received.mjs'
import { spec, run, exact, scratch, writeJSON, sources } from './records.mjs'
import { connect } from './screen.mjs'
import { jobs } from './packets.mjs'

const json = async (f) => JSON.parse(await exact(f))
const target = { x: ['DT-17', 'DT-42'], y: ['G1', 'S3'] }

// Match by deployed bytes. Neither neutral names nor file names identify the assignment.
export async function samples(folder, pair, width, site) {
  assert.match(folder, /^work\/seven\/journey-[\w-]+$/)
  const actual = await sources(site)
  const options = []
  for (const version of ['before', 'after']) {
    const dir = join(folder, [pair, version, 'chromium', 'http', width, 'full'].join('-'))
    const trace = await json(join(dir, 'route.json'))
    if (!isDeepStrictEqual(trace.sources, actual)) continue
    assert.ok(
      trace.pair === pair && trace.width === width && trace.aligned && !trace.file && trace.engine === 'chromium'
    )
    const byKey = new Map()
    for (const { ordinal, current, action, receipts } of trace.observations) {
      if (action !== 'get') {
        assert.equal(receipts.length, 0)
        continue
      }
      assert.equal(receipts.length, 1)
      const { key, valid, sha256 } = receipts[0]
      assert.ok(current === key && valid)
      const path = join(dir, String(ordinal).padStart(2, '0') + '-1.txt')
      assert.equal(digest(await exact(path)), sha256)
      if (byKey.has(key)) assert.equal(byKey.get(key), sha256, 'receipt has more than one representation')
      byKey.set(key, sha256)
    }
    assert.deepEqual([...byKey.keys()].sort(), Object.keys(spec(pair).values).sort())
    assert.equal(new Set(byKey.values()).size, byKey.size)
    options.push(target[pair[0]].map((key) => ({ key, sha256: byKey.get(key) })))
  }
  assert.equal(options.length, 1, 'one reference run matching the actual site')
  return options[0]
}

// Replaying the same sequence supplies additional state, never an unseen clue to the reader.
export function observation(pair) {
  let ui
  const inspected = [],
    frames = []
  const describe = async (p) => {
    if (!ui) ui = await connect(p, pair)
    const { choice, current } = await ui.read()
    const point = await p.evaluate(() => {
      const box = document.querySelector('dialog[open],[role="dialog"]:not([hidden])')
      return {
        x: scrollX,
        y: scrollY,
        dialog: box?.getClientRects().length ? box.innerText.replace(/\s+/g, ' ').trim().slice(0, 240) : null
      }
    })
    return { choice, current, ...point }
  }
  const hooks = {
    afterFrame: async ({ page, name, stage }) => {
      frames.push({ name, stage, ...(await describe(page)) })
    },
    beforeAttempt: async ({ page, attempt, stage, action }) => {
      const state = await describe(page)
      const save = await ui.get.evaluate((e, command) => {
        if (!command) return null
        const [type, a, b] = command.split(' ')
        const hit = type === 'c' ? document.elementFromPoint(+a, +b) : document.activeElement
        if (!hit) return null
        if (e.matches(':disabled') || !e.contains(hit)) return false
        if (type === 'key' && e.localName === 'a' && a === 'Space') return false
        return true
      }, action)
      inspected.push({ attempt, stage, action, save, key: state.current, ...state })
    }
  }
  return { hooks, inspected, frames }
}

export function deliveries(rows, inspected, expected) {
  assert.equal(rows.at(-1).complete, true)
  const files = rows.filter((r) => r.file)
  if (!expected) {
    assert.equal(inspected.length, 0)
    return { aligned: !files.length, files }
  }
  assert.equal(expected.length, 2)
  assert.deepEqual(
    rows.filter((r) => r.answer && Object.hasOwn(r, 'filesShown')).map((r) => r.stage),
    [3, 4]
  )
  const stages = expected.map((item, i) =>
    compareDeliveries(
      [...rows.filter((r) => r.stage === i + 3), { complete: true }],
      inspected.filter((t) => t.stage === i + 3),
      [item]
    )
  )
  const distinct = expected[0].sha256 !== expected[1].sha256
  return {
    files,
    stages,
    distinct,
    aligned: distinct && stages.every((s) => s.aligned) && files.length === expected.length
  }
}

// These visits use DPR 1. The paint helper converts the extent to the live viewport's CSS units.
export async function frameDifference(page, a, b) {
  const width = a.readUInt32BE(16)
  const height = a.readUInt32BE(20)
  assert.ok((width === 390 && height === 844) || (width === 1440 && height === 900))
  await page.setViewportSize({ width, height })
  return replayDifference(page, a, b)
}

export async function checkVisit(folder, pair, expected) {
  const rows = (await exact(join(folder, 'events.jsonl')))
    .toString('utf8')
    .trim()
    .split('\n')
    .map((row) => JSON.parse(row))
  const { frames, inspected, hooks } = observation(pair)
  const again = await replayVisit(folder, hooks)
  const differences = {}
  if (again.changed.length)
    await withBrowser('chromium', async (b) => {
      const page = await b.newPage()
      for (const name of again.changed)
        differences[name] = await frameDifference(
          page,
          await exact(join(folder, name)),
          await exact(join(again.dir, name))
        )
    })
  const selected = rows.filter((r) => r.answer).map((r) => frames.find((f) => f.name === r.screen))
  assert.ok(selected.every(Boolean))
  const order = rows.filter((r) => r.name)
  assert.equal(order.length, frames.length)
  for (const [i, row] of order.entries()) {
    assert.equal(row.name, frames[i].name)
    frames[i].route = row.route
  }
  const fileCheck = deliveries(rows, inspected, expected)
  return { folder, pair, again, differences, frames, selected, inspected, fileCheck }
}

async function main(base, ids) {
  assert.match(base, /^work\/seven\/packets-[\w-]+$/)
  assert.ok(ids.length && ids.every((id) => /^[su]\d\d$/.test(id) && jobs[id]))
  assert.equal(new Set(ids).size, ids.length)
  const dir = await scratch('retrace')
  for (const key of ids) {
    const output = execFileSync('./with-env', ['python3', join(run, 'checks/finished.py'), base, 'check', key])
    const { origin, same_start } = JSON.parse(output)
    const { pair, width } = jobs[key]
    const folder = dirname(origin)
    const ref = key.startsWith('u')
      ? await samples(
          (await json('work/seven/' + pair + '.json'))[pair + 'journey'],
          pair,
          width,
          join(base, key, 'site')
        )
      : null
    const report = await checkVisit(folder, pair, ref)
    await writeJSON(join(dir, key + '.json'), { key, same_start, ...report })
    const { again, fileCheck, selected } = report
    console.log(
      key,
      same_start ? 'same' : 'inspect start',
      again.pictures,
      again.changed.length,
      'changed',
      again.files,
      'receipts',
      fileCheck.aligned ? 'matched' : 'inspect',
      selected.map((t) => t.current + '/' + t.choice + (t.dialog ? '*' : '')).join(' ')
    )
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await main(process.argv[2], process.argv.slice(3))
