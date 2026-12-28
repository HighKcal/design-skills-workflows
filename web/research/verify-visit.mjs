// Recreate a finished visit in a separate folder. For the lab's trusted static sites only.
// This checks inputs and outputs, never replaces the reader's original answer.
import assert from 'node:assert/strict'
import { copyFile, mkdtemp, mkdir, readFile, readdir, realpath } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder } from './browser.mjs'
import { firstUse } from './first-use.mjs'

export function commands(rows) {
  assert.equal(rows.at(-1)?.complete, true, 'incomplete visit')
  const out = []
  let stage = 0
  let opened = false
  for (const row of rows.slice(0, -1)) {
    if (row.name && row.stage === -1) {
      assert.deepEqual(row.actions, ['open'])
      assert.ok(!opened)
      opened = true
      continue
    }
    assert.ok(opened && !row.stopped && !row.complete, 'not a single visit')
    if (row.withheld) {
      // No pointer action was sent. Never try it again on replay.
      assert.ok(row.stage === stage && ['c','drag'].includes(row.withheld) && row.reason === 'select-open')
      assert.deepEqual(Object.keys(row).sort(), ['reason','stage','withheld'])
      continue
    }
    if (row.answer) {
      assert.equal(row.stage, stage++)
      out.push('answer replay')
    } else if (row.name) {
      assert.equal(row.stage, stage)
      assert.ok(row.route?.length && row.route.length === row.actions.length, 'missing route')
      for (const [i, step] of row.route.entries()) {
        assert.ok(typeof step === 'string' && /^(?:(?:c|m|drag|w)(?: [-+0-9.e]+)+|key [A-Za-z+]+|show)$/.test(step),
          'route contains an unrecorded action')
        assert.equal(step.split(' ')[0], row.actions[i])
      }
      out.push(row.route.join(' | '))
    } else assert.ok(row.file || row.dialog || Number.isSafeInteger(row.attempt), 'unrecognized event')
  }
  assert.ok(opened && stage)
  return out
}

export function evidence(rows) {
  const files = [], answers = [], pictures = [], dialogs = [], attempts = []
  for (const e of rows) {
    if (e.file) files.push([e.stage, e.after, e.visible, e.bytes, e.sha256, !!e.failed])
    if (e.answer) answers.push([e.stage, e.screen, e.filesShown])
    if (e.name) {
      assert.match(e.name, /^\d{3,}\.png$/)
      pictures.push([e.stage, e.name, e.actions, e.route])
    }
    if (e.attempt) attempts.push([e.stage, e.attempt, e.action])
    if (e.dialog) dialogs.push([e.stage, e.dialog, e.visible])
  }
  return { files, answers, pictures, dialogs, attempts }
}
const regular = async path => {
  assert.equal(await realpath(path), path, 'use real paths')
  return path
}
const events = async path => (await readFile(await regular(join(path, 'events.jsonl')), 'utf8'))
  .trim().split('\n').map(line => JSON.parse(line))

export async function replayVisit(folder, inspectReplay) {
  assert.match(folder, /^work\/(?:[\w-]+\/)+visit-[\w-]+$/)
  const original = await regular(resolve(folder))
  const base = dirname(original)
  const rows = await events(original)
  const send = commands(rows)
  const initial = evidence(rows)
  const plan = await regular(join(base, 'plan.json'))
  assert.equal(initial.answers.length, JSON.parse(await readFile(plan, 'utf8')).stages.length)
  const parent = await mkdtemp(join(await outputFolder('work'), 'rehearsal-'))
  const site = join(parent, 'site')
  await mkdir(site)
  await copyFile(plan, join(parent, 'plan.json'))
  const files = await regular(join(base, 'site'))
  for (const entry of await readdir(files, { withFileTypes: true })) {
    assert.ok(entry.isFile(), 'expected a flat static site')
    await copyFile(join(files, entry.name), join(site, entry.name))
  }
  const dir = await firstUse(relative(process.cwd(), parent),
    async function* () { yield* send }(), () => {}, inspectReplay)
  const replayed = await events(dir)
  assert.equal(replayed.at(-1)?.complete, true, 'replay stopped')
  assert.deepEqual(evidence(replayed), initial, 'downloads, actions or stages changed')
  const changed = []
  for (const [, name] of initial.pictures) {
    const expected = await readFile(await regular(join(original, name)))
    const actual = await readFile(join(dir, name))
    if (!actual.equals(expected)) changed.push(name)
  }
  return { dir: relative(process.cwd(), dir), pictures: initial.pictures.length,
    files: initial.files.length, changed }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const folder of process.argv.slice(2)) console.log(folder, JSON.stringify(await replayVisit(folder)))
}
