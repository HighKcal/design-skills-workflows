// Make neutral, one-job packets from the already paired copies only.
// The reviewer runs first-use.mjs or research.show, never this operator command.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { withBrowser } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { spread } from '../../../research/spread.mjs'
import {
  run,
  pairs,
  masks,
  widths,
  code,
  readJSON,
  writeJSON,
  exact,
  source,
  sources,
  title,
  scratch,
  locate
} from './records.mjs'

const book = join(run, 'frozen/bench')
const prompts = await readJSON(join(book, 'questions.json'))
export const jobs = JSON.parse(execFileSync('./with-env', ['python3', join(book, 'schedule.py'), '--json']))
const words = { L: '왼쪽', R: '오른쪽' }

export function plan(key, record) {
  const job = jobs[key]
  const q = prompts[job.pair[0]]
  assert.ok(key.startsWith('u') || key.startsWith('s'))
  const stages = key.startsWith('u') ? q.u : [q.s[job.first], q.s[job.first === 'copy' ? 'change' : 'copy']]
  return { width: job.width, start: key.startsWith('s') ? record.start : [], stages }
}

export function panels(job) {
  const order = job.observe === 'L' ? '왼쪽, 오른쪽' : '오른쪽, 왼쪽'
  const options = [...job.options].map((x) => words[x]).join(' / ')
  return [job.first, job.first === 'first' ? 'commit' : 'first'].map((stage) => {
    const [goal, question] = prompts[job.pair[0]].v[stage]
    const args = { order, options, goal, question }
    const questions = ['observe', 'choose', 'why'].map((k) =>
      prompts.v[k].replace(/\{([a-z]+)\}/g, (_, name) => {
        assert.ok(args[name])
        return args[name]
      })
    )
    return { stage, questions }
  })
}

async function index(records) {
  assert.equal(records.length, pairs.length * widths.length * masks.length)
  const at = {}
  for (const pair of pairs)
    for (const width of widths) {
      const visits = []
      for (const side of masks) {
        const folder = source(pair, side)
        const item = locate(records, pair, width, await sources(folder))
        assert.ok(!visits.includes(item), 'same source twice')
        visits.push(item)
        for (const { name, png } of Object.values(item.frames)) {
          const path = join(run, 'pair', side, 'views', pair, name + '.png')
          assert.equal(digest(await exact(path)), png)
        }
        at[[side, pair, width]] = item
      }
    }
  return at
}

async function duplicate(folder, dir) {
  await mkdir(dir)
  for (const name of code) await writeFile(join(dir, name), await exact(join(folder, name)), { flag: 'wx' })
  assert.deepEqual(await sources(dir), await sources(folder))
}

export async function spreadSheets(page, dir, job, originals) {
  const { pair, width } = job
  const show = [],
    checks = {}
  for (const [i, { stage, questions }] of panels(job).entries()) {
    const frames = [...job.order].map((side) => originals[[side, pair, width, stage]])
    const [left, right, photo] = await spread(page, frames)
    const file = 'frame-' + (i + 1) + '.png'
    checks[stage] = { sides: [digest(left), digest(right)], photo: digest(photo) }
    await writeFile(join(dir, file), photo, { flag: 'wx' })
    for (const question of questions) show.push({ question, files: { [file]: digest(photo) } })
  }
  await writeJSON(join(dir, 'show.json'), show)
  checks.plan = digest(await readFile(join(dir, 'show.json')))
  return checks
}

export function reversals(data) {
  for (let i = 1; i <= 32; i += 2) {
    const [a, b] = [i, i + 1].map((n) => 'v' + String(n).padStart(2, '0'))
    assert.deepEqual(panels(jobs[a]), panels(jobs[b]))
    assert.equal(jobs[a].order, [...jobs[b].order].reverse().join(''))
    for (const stage of ['first', 'commit']) {
      const x = data[a][stage],
        y = data[b][stage]
      assert.deepEqual(x.sides, y.sides.toReversed())
      assert.equal(x.photo === y.photo, x.sides[0] === x.sides[1])
    }
  }
}

async function build(path) {
  assert.match(path, /^work\/seven\/frames-[A-Za-z0-9_-]+$/)
  assert.equal(await realpath(path), resolve(path))
  const verify = () => {
    const status = execFileSync('./with-env', ['python3', 'lab.py', 'status'], { encoding: 'utf8' })
    assert.ok(status.startsWith('web • 0007 • reviewing\n'))
  }
  verify()
  const at = await index(JSON.parse(await exact(join(path, 'visits.json'))))
  const base = await scratch('packets')
  const originals = {}
  for (const side of masks)
    for (const pair of pairs)
      for (const width of widths) {
        for (const stage of ['first', 'commit']) {
          const file = join(run, 'pair', side, 'views', pair, title(width, stage) + '.png')
          const bytes = await exact(file)
          assert.equal(digest(bytes), at[[side, pair, width]].frames[stage].png)
          originals[[side, pair, width, stage]] = bytes
        }
      }
  const records = {}
  await withBrowser('chromium', async (browser) => {
    const page = await browser.newPage({ deviceScaleFactor: 1 })
    for (const [key, job] of Object.entries(jobs)) {
      const { pair, width, side } = job
      const dir = join(base, key)
      await mkdir(dir)
      if (key.startsWith('v')) {
        records[key] = await spreadSheets(page, dir, job, originals)
        continue
      }
      const record = at[[side, pair, width]]
      await duplicate(source(pair, side), join(dir, 'site'))
      const sheet = plan(key, record)
      await writeJSON(join(dir, 'plan.json'), sheet)
      const initial = key.startsWith('u') ? 'first' : 'pick'
      records[key] = { start: record.frames[initial].png, plan: digest(await readFile(join(dir, 'plan.json'))) }
    }
  })
  reversals(records)
  for (const pair of pairs) {
    const dest = join(base, 't' + pair)
    await mkdir(dest)
    for (const side of masks) await duplicate(source(pair, side), join(dest, side))
    const brief = join(run, 'frozen/brief', pair[0], 'request.txt')
    await writeFile(join(dest, 'request.txt'), await exact(brief), { flag: 'wx' })
  }
  await writeJSON(join(base, 'views.json'), records)
  verify()
  console.log('checked', Object.keys(records).length, 'packets and', pairs.length, 'engineering pairs')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await build(process.argv[2])
