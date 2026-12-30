// Rehearse one independent launch for each unique opening before handing it over.
// Do not create any visit- records inside a reviewer's packet.
import assert from 'node:assert/strict'
import { copyFile, mkdir, readFile, realpath } from 'node:fs/promises'
import { resolve, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { digest } from '../../../research/observe.mjs'
import { firstUse } from '../../../research/first-use.mjs'
import { exact, code, source, sources, scratch, writeJSON, title, run } from './records.mjs'
import { jobs } from './packets.mjs'

export async function preview(base, key, dir, sign) {
  const { side, pair, width } = jobs[key]
  const task = join(base, key)
  const data = await exact(join(task, 'plan.json'))
  assert.equal(digest(data), sign.plan)
  assert.deepEqual(await sources(join(task, 'site')), await sources(source(pair, side)))
  const stage = key.startsWith('u') ? 'first' : 'pick'
  const compare = join(run, 'pair', side, 'views', pair, title(width, stage) + '.png')
  assert.equal(digest(await exact(compare)), sign.start)
  const here = join(dir, key)
  await mkdir(here)
  await mkdir(join(here, 'site'))
  for (const f of ['plan.json', ...code.map((k) => 'site/' + k)]) await copyFile(join(task, f), join(here, f))
  const result = await firstUse(
    here,
    (async function* () {
      yield 'quit'
    })(),
    () => {}
  )
  const entries = (await readFile(join(result, 'events.jsonl'), 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  assert.deepEqual(entries, [
    { stage: -1, name: '001.png', actions: ['open'] },
    { stage: 0, stopped: true }
  ])
  const png = join(result, '001.png')
  const shown = digest(await exact(png))
  return { key, png: relative(process.cwd(), png), compare, shown, match: shown === sign.start }
}

async function main(base) {
  assert.match(base, /^work\/seven\/packets-[\w-]+$/)
  assert.equal(await realpath(base), resolve(base))
  const data = JSON.parse(await exact(join(base, 'views.json')))
  const dir = await scratch('preview')
  const runs = [],
    same = new Map()
  for (const [key, job] of Object.entries(jobs)) {
    if (key.startsWith('v')) continue
    const { side, pair, width } = job
    const raw = await exact(join(base, key, 'plan.json'))
    assert.equal(digest(raw), data[key].plan)
    const open = JSON.stringify([key[0], side, pair, width, JSON.parse(raw).start])
    if (same.has(open)) {
      const first = same.get(open)
      assert.equal(data[key].start, data[first].start)
      assert.deepEqual(await sources(join(base, key, 'site')), await sources(join(base, first, 'site')))
      continue
    }
    same.set(open, key)
    const result = await preview(base, key, dir, data[key])
    runs.push(result)
    if (!result.match) console.log('inspect', key, result.png, result.compare)
  }
  await writeJSON(join(dir, 'preview.json'), runs)
  assert.equal(runs.length, 32)
  console.log(runs.length, 'starts,', runs.filter((r) => r.match).length, 'pixel files equal')
  if (runs.some((r) => !r.match)) process.exitCode = 2
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2])
