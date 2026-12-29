// Re-run a completed first use. Inspect the actual controls before each potential download.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, withBrowser } from '../../../research/browser.mjs'
import { replayDifference } from '../../../research/paint.mjs'
import { replayVisit } from '../../../research/verify-visit.mjs'
import { compareDeliveries } from '../../../research/continuity/received.mjs'
import { connect } from './journey.mjs'
import { targets } from './plans.mjs'

export async function triggered(item, action) {
  if (!action || await item.count() !== 1) return null
  return item.evaluate((el, step) => {
    const [verb, a, b] = step.split(' ')
    const target = verb === 'c' ? document.elementFromPoint(Number(a),Number(b))
      : verb === 'key' && ['Enter','Space'].includes(a) ? document.activeElement : null
    if (!target) return null
    if (!el.contains(target) || el.matches(':disabled')) return false
    if (verb === 'key' && el.localName === 'a' && a === 'Space') return false
    return true
  }, action)
}

export function observeJourney(pair) {
  const frames = [], inspected = []
  let ui
  const get = async page => {
    if (!ui) ui = await connect(page,pair)
    const modal = Boolean(await page.locator('dialog[open]').count())
    if (modal) return {modal}
    const {key, matches} = await ui.describe()
    return {key:key.join(' '), matches:matches.map(k => k.join(' '))}
  }
  const hooks = {
    afterFrame:async ({page, name, stage}) => {
      const scroll = await page.evaluate(() => [scrollX,scrollY])
      frames.push({name,stage,scroll,...await get(page)})
    },
    beforeAttempt:async ({page,attempt,action}) => {
      const state = await get(page)
      const save = state.modal ? false : await triggered(ui.save,action)
      inspected.push({attempt,action,save,...state})
    }
  }
  return {frames,inspected,hooks}
}

export async function inspect(folder, pair, samples) {
  const rows = (await readFile(join(folder,'events.jsonl'),'utf8')).trim().split('\n').map(s => JSON.parse(s))
  const {frames,inspected,hooks} = observeJourney(pair)
  const replay = await replayVisit(folder,hooks)
  replay.differences = {}
  if (replay.changed.length) await withBrowser('chromium',async browser => {
    const page = await browser.newPage()
    for (const name of replay.changed) {
      const a = await readFile(join(folder,name))
      const b = await readFile(join(replay.dir,name))
      await page.setViewportSize({width:a.readUInt32BE(16),height:a.readUInt32BE(20)})
      replay.differences[name] = await replayDifference(page,a,b)
    }
  })
  const delivery = compareDeliveries(rows, inspected, samples)
  const selected = rows.filter(r => r.answer).map(row => frames.find(f => f.name === row.screen))
  const aligned = delivery.aligned && inspected.filter(i => i.save).every(
    i => i.matches.length === 1 && i.matches[0] === i.key)
  return {replay, selected, frames, inspected, delivery, aligned}
}

const load = async name => JSON.parse(await readFile(name,'utf8'))

async function verify(folder) {
  assert.match(folder, /^work\/0006\/readers-[\w-]+\/u\d\d\/visit-[\w-]+$/)
  assert.equal(await realpath(folder),resolve(folder))
  const base = dirname(dirname(folder))
  const code = basename(dirname(folder))
  const row = (await load(join(base,'assignments.json')))[code]
  const {pair,side,width} = row
  const source = (await load(join(base,'deliveries.json')))[[pair,side,width].join('/')]
  const samples = ['one','two'].map(when => ({
    key:targets(pair)[when].join(' '), sha256:source[when].sha256
  }))
  const report = await inspect(folder,pair,samples)
  const out = await mkdtemp(join(await outputFolder('work/0006'), 'audit-'))
  await writeFile(join(out,code+'.json'),JSON.stringify({folder,...report},null,2)+'\n',{flag:'wx'})
  const {changed,pictures,files} = report.replay
  console.log(code,relative(process.cwd(),out),pictures,'pictures',changed.length,'different',files,'files',
    report.selected.map(s => s.key ?? 'modal').join(' / '),report.aligned ? 'aligned' : 'inspect')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const folder of process.argv.slice(2)) await verify(folder)
}
