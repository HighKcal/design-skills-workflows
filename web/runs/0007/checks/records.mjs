// Common paths for anonymous and original local pages in this run.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, realpath, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { outputFolder } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { schedule } from '../../../research/change/plan.mjs'

export const run = 'runs/0007'
assert.equal(resolve(run), resolve(fileURLToPath(new URL('../', import.meta.url))), 'run from web/')
export const pairs = ['x1', 'x2', 'y1', 'y2'],
  sides = ['before', 'after'],
  masks = ['A', 'B']
export const code = ['index.html', 'main.js', 'style.css']
export const widths = [390, 1440]
export const scenes = ['first', 'pick', 'commit', 'done']
export const readJSON = async (file) => JSON.parse(await readFile(file, 'utf8'))
export const writeJSON = (file, obj) => writeFile(file, JSON.stringify(obj, null, 2) + '\n', { flag: 'wx' })
export const options = await readJSON(join(run, 'frozen/bench/expected.json'))
export const tasks = await readJSON(join(run, 'frozen/bench/tasks.json'))
export function spec(pair) {
  assert.ok(pairs.includes(pair))
  const raw = options[pair[0]]
  const { route, handoff, look } = tasks[pair[0]]
  const [current, choice] = handoff
  const steps = schedule(Object.keys(raw.values), route)
  assert.ok(steps.some((r) => r.action === 'get' && r.current === current && r.choice === choice))
  return { ...raw, route, look, current, choice, steps }
}

export function title(width, stage) {
  assert.ok(widths.includes(width) && scenes.includes(stage))
  return '0' + (1 + widths.indexOf(width) + scenes.indexOf(stage) * 2) + '-' + width + '-' + stage
}

export function source(pair, side) {
  assert.ok(pairs.includes(pair))
  assert.ok(sides.includes(side) || masks.includes(side))
  return join(run, masks.includes(side) ? 'pair' : '', side, 'out', pair)
}

export async function scratch(prefix) {
  assert.match(prefix, /^[a-z0-9-]+$/)
  const base = await outputFolder('work/seven')
  const out = relative(process.cwd(), await mkdtemp(join(base, prefix + '-')))
  console.log(out)
  return out
}

export async function exact(file) {
  assert.equal(await realpath(file), resolve(file))
  return readFile(file)
}

export async function sources(folder) {
  assert.deepEqual((await readdir(folder)).sort(), code)
  const files = {}
  for (const name of code) files[name] = digest(await exact(join(folder, name)))
  return files
}

export function locate(captures, pair, width, hashes) {
  const rows = captures.filter(
    (r) => r.pair === pair && r.width === width && isDeepStrictEqual(hashes, r.sources)
  )
  assert.equal(rows.length, 1, 'expected one matching visit')
  const [record] = rows
  assert.deepEqual(Object.keys(record.frames).sort(), scenes.toSorted())
  assert.ok(record.start.length && record.start.every((cmd) => /^(?:c|w|m|key) /.test(cmd)))
  for (const stage of scenes) {
    const frame = record.frames[stage]
    assert.equal(frame.name, title(width, stage))
    assert.match(frame.png, /^[a-f0-9]{64}$/)
  }
  return record
}
