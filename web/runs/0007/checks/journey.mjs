// Commanded state comes exclusively from the brief. Read actual selections and files separately.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { visitFile } from '../../../research/local-file.mjs'
import { screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { pointer } from '../../../research/change/approach.mjs'
import { reconcile, schedule } from '../../../research/change/plan.mjs'
import { connect, select } from './screen.mjs'
import { pairs, masks, sides, source, sources, scratch, writeJSON, spec } from './records.mjs'

export function normalize(content) {
  return content
    .normalize('NFC')
    .trim()
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((s) => s.trim().replace(/\s+/gu, ' '))
    .filter(Boolean)
    .join('\n')
}

export function identify(ui, packet) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(packet.bytes)
  const target = normalize(text)
  const matches = Object.entries(ui.task.values).filter(
    ([k, facts]) => normalize(ui.preview(k, facts)) === target
  )
  const key = matches.length === 1 ? matches[0][0] : null
  const expected = key ? ui.task.values[key].filename : null
  const valid =
    key !== null && /\.txt$/i.test(packet.name) && (!expected || expected === packet.name.normalize('NFC'))
  return { name: packet.name, sha256: digest(packet.bytes), bytes: packet.bytes.length, key, valid }
}

export function counts(routes) {
  const rows = routes.flatMap((r) => r.observations)
  const same = routes.filter((r) => r.aligned)
  return {
    runs: routes.length,
    ok: same.length,
    steps: rows.length,
    returns: rows.filter((r) => r.action === 'return').length,
    files: rows.reduce((n, r) => n + r.files.length, 0),
    verified: rows.reduce((n, r) => n + r.receipts.filter((f) => f.valid).length, 0)
  }
}

async function use(ui, finger, action, from, to) {
  switch (action) {
    case 'open':
      return
    case 'choose':
      return select(ui, finger, from, to)
    case 'look':
      await finger.click(ui.detail)
      await ui.opened()
      return
    case 'return':
      await finger.click(ui.close)
      await ui.closed()
      return
    case 'get':
    case 'cancel':
    case 'apply':
      await finger.click(ui[action])
      return
    default:
      throw Error('unknown step')
  }
}

export function pathFor(pair, mode) {
  const { initial, current, choice, route } = spec(pair)
  if (mode === 'full') return route
  if (mode === 'dry') return route.filter(([action]) => action !== 'get')
  assert.equal(mode, 'small')
  return [
    ['open', initial],
    ...(pair.startsWith('y') ? [['choose', 'S3']] : []),
    ['choose', current],
    ['apply'],
    ['choose', choice],
    ['look'],
    ['return'],
    ['apply'],
    ['get']
  ]
}

export async function runOne(page, pair, dir, steps, issues, { capture = false } = {}) {
  const ui = await connect(page, pair)
  const finger = pointer(page)
  const keys = Object.keys(ui.task.values)
  const planned = schedule(keys, steps)
  const observations = []
  const files = watchDownloads(page)
  let prior
  try {
    for (const { ordinal, action, choice } of planned) {
      const stamp = String(ordinal).padStart(2, '0')
      const k = finger.commands.length
      const receive = action === 'get'
      const events = await files.during(
        async () => {
          await use(ui, finger, action, prior, choice)
          await settle(page)
        },
        { timeout: receive ? 4000 : 0, quiet: receive ? 220 : 50 }
      )
      const receipts = []
      for (const e of events) {
        await writeFile(join(dir, stamp + '-' + (receipts.length + 1) + '.txt'), e.bytes, { flag: 'wx' })
        receipts.push(identify(ui, e))
      }
      const { current, choice: chosen, ...evidence } = await ui.read()
      const frame = await page.evaluate(() => ({
        x: scrollX,
        y: scrollY,
        overflow: document.documentElement.scrollWidth - innerWidth
      }))
      observations.push({
        ordinal,
        action,
        current,
        choice: chosen,
        files: receipts.map((f) => f.key),
        receipts,
        evidence,
        frame,
        steps: finger.commands.slice(k)
      })
      if (
        capture ||
        action === 'return' ||
        action === 'look' ||
        current !== planned[ordinal - 1].current ||
        choice !== chosen
      )
        await page.screenshot({ path: join(dir, stamp + '.png'), caret: 'hide' })
      prior = choice
    }
  } finally {
    files.close()
  }
  const comparison = reconcile(keys, steps, observations)
  const aligned =
    comparison.aligned && !issues.length && observations.every((o) => o.receipts.every((f) => f.valid))
  return { ...comparison, aligned, issues, observations }
}

export const matrix = [
  ...['chromium', 'webkit', 'firefox'].flatMap((engine) =>
    [390, 1440].map((width) => ({ engine, width, file: true, mode: 'full' }))
  ),
  ...[390, 1440, 320, 768].map((width) => ({
    engine: 'chromium',
    width,
    file: false,
    mode: [390, 1440].includes(width) ? 'full' : 'small'
  }))
]

async function main([who, which, ...args]) {
  const selected = who === 'all' ? pairs : [who]
  const versions = which === 'pair' ? masks : which === 'original' ? sides : [which]
  assert.ok(selected.every((t) => pairs.includes(t)) && versions.every((s) => [...masks, ...sides].includes(s)))
  assert.ok(args.every((s) => ['--dry', '--pictures', '--quick', '--file'].includes(s)))
  const out = await scratch('journey')
  const routes = []
  let cases = matrix
  if (args.includes('--quick'))
    cases = cases.filter((c) => c.engine === 'chromium' && c.width === 390 && c.file === args.includes('--file'))
  if (args.includes('--dry')) cases = cases.filter((c) => c.mode === 'full').map((c) => ({ ...c, mode: 'dry' }))
  for (const engine of new Set(cases.map((c) => c.engine)))
    await withBrowser(engine, async (browser) => {
      for (const pair of selected)
        for (const variant of versions) {
          const site = source(pair, variant)
          const src = await sources(site)
          for (const config of cases.filter((c) => c.engine === engine)) {
            const { width, file, mode } = config
            const size = screens.find((s) => s.width === width)
            const key = [pair, variant, engine, file ? 'file' : 'http', width, mode].join('-')
            const dir = join(out, key)
            await mkdir(dir)
            const steps = pathFor(pair, mode)
            const trace = await (file ? visitFile : visit)(
              browser,
              site,
              size,
              (p, errors) => runOne(p, pair, dir, steps, errors, { capture: args.includes('--pictures') }),
              { acceptDownloads: true }
            )
            const record = { pair, variant, ...config, sources: src, ...trace }
            routes.push(record)
            await writeJSON(join(dir, 'route.json'), record)
            console.log(
              key,
              trace.aligned ? 'ok' : 'inspect',
              trace.different.length,
              trace.unknown.length,
              trace.issues
            )
          }
          assert.deepEqual(await sources(site), src)
        }
    })
  const totals = counts(routes)
  await writeJSON(join(out, 'summary.json'), totals)
  console.log(totals)
  if (totals.ok !== totals.runs) process.exitCode = 2
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2))
