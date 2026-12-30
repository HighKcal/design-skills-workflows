// Combine completed paths and exact retries only. No automatic focus or file judgement.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { screens, withBrowser } from '../../../research/browser.mjs'
import { replayDifference } from '../../../research/paint.mjs'
import { masks, sides, pairs, readJSON, exact, writeJSON, scratch } from './records.mjs'
import { trials, verify } from './hold.mjs'

const engines = ['chromium', 'firefox', 'webkit']
export function matrix(type, batch) {
  assert.ok(['mark', 'hold'].includes(type) && ['pair', 'original'].includes(batch))
  const parts = [
    engines,
    pairs,
    batch === 'pair' ? masks : sides,
    screens.slice(0, 2).map((s) => s.width),
    ['file', 'http']
  ]
  if (type === 'hold') parts.push(['apply', 'cancel'], Object.keys(trials))
  return parts.reduce((a, b) => a.flatMap((x) => b.map((y) => x.concat(y))), [[]]).map((row) => row.join('-'))
}
export function checked(expected, groups) {
  const missing = new Set(expected)
  const byId = new Map()
  const errors = []
  for (const { folder, rows } of groups)
    for (const row of rows) {
      const { id, error } = row
      assert.ok(missing.has(id), 'unexpected or duplicated path ' + id)
      if (error != null) {
        errors.push({ folder, id, error })
        continue
      }
      byId.set(id, { folder, row })
      missing.delete(id)
    }
  assert.deepEqual([...missing], [], 'missing recorded paths')
  return { byId, errors }
}
async function outlines(page, id, { folder, row }) {
  const dir = join(folder, id)
  const { records, summary } = await readJSON(join(dir, 'state.json'))
  assert.deepEqual({ id, ...summary }, row)
  const picture = async (tag) => exact(join(dir, tag + '.png'))
  const neutral = await picture('clear')
  const viewport = screens.find((v) => String(v.width) === id.split('-')[3])
  assert.equal(neutral.readUInt32BE(16), viewport.width)
  assert.equal(neutral.readUInt32BE(20), viewport.height)
  await page.setViewportSize(viewport)
  const tags = id.split('-')[1].startsWith('y') ? ['move', 'other', 'tab'] : ['move', 'tab']
  const result = []
  for (const tag of tags) {
    const { target, evidence } = records[tag]
    assert.deepEqual(evidence, records.clear.evidence)
    const snap = await picture(tag)
    assert.equal(snap.equals(neutral), row[tag + 'Cleared'])
    const { count, peak, left, top, width, height } = await replayDifference(page, neutral, snap)
    const [x, y, right, bottom] = target.rect
    const near =
      count > 0 && left >= x - 10 && top >= y - 10 && left + width <= right + 10 && top + height <= bottom + 10
    result.push({
      id,
      tag,
      text: target.text,
      rect: target.rect,
      scroll: target.scroll,
      css: target.highlight,
      fixed: target.scroll.every((x, i) => x === records.clear.target.scroll[i]),
      count,
      peak,
      near,
      box: count ? [left, top, width, height] : null
    })
  }
  if (tags.includes('other')) assert.equal((await picture('move')).equals(await picture('other')), row.both)
  return result
}

export function activations(id, rec) {
  const [, , , , , action, trial] = id.split('-')
  const result = verify(rec.events, action, trial)
  const expected = action === 'apply' ? rec.before.choice : rec.before.current
  assert.equal(rec.after.current, expected)
  assert.equal(rec.after.choice, expected)
  const repeat = rec.events.findIndex((e) => e.type === 'keydown' && e.repeat)
  const clicks = rec.events.flatMap((e, i) =>
    e.type === 'click'
      ? [{ id: e.id, tag: e.tag, trusted: e.trusted, afterRepeat: repeat !== -1 && i > repeat }]
      : []
  )
  const files = rec.receipts.map((r) => ({ key: r.key, match: r.valid && r.key === expected }))
  return { id, ...result, clicks, files }
}
async function main(type, batch, folders) {
  const expected = matrix(type, batch)
  const groups = []
  for (const folder of folders) {
    assert.match(folder, new RegExp('^work/seven/' + type + '-[a-zA-Z0-9_-]+$'))
    groups.push({ folder, rows: await readJSON(join(folder, 'summary.json')) })
  }
  const { byId, errors } = checked(expected, groups)
  const dir = await scratch('probes')
  const results = []
  if (type === 'mark')
    await withBrowser('chromium', async (b) => {
      const page = await b.newPage()
      for (const id of expected) results.push(...(await outlines(page, id, byId.get(id))))
    })
  else
    for (const id of expected) {
      const { folder, row } = byId.get(id)
      const rec = await readJSON(join(folder, id + '.json'))
      assert.deepEqual(row.receipts, rec.receipts)
      const data = activations(id, rec)
      for (const key of ['repeatedOn', 'elapsed', 'activated']) assert.deepEqual(row[key], data[key])
      results.push(data)
    }
  await writeJSON(join(dir, type + '.json'), { folders, errors, results })
  console.log('verified paths', expected.length, 'interrupted attempts', errors.length)
  for (const engine of engines) {
    const rows = results.filter((r) => r.id.startsWith(engine + '-'))
    if (type === 'mark') {
      const needsLook = rows.filter((r) => !r.fixed || !r.near || !r.css)
      console.log(
        engine,
        rows.length,
        'unchanged pixels',
        rows.filter((r) => !r.count).length,
        'inspect',
        needsLook.length
      )
    } else {
      const files = rows.flatMap((r) => r.files)
      console.log(engine, rows.length, 'files', files.length, 'mismatched', files.filter((f) => !f.match).length)
    }
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await main(process.argv[2], process.argv[3], process.argv.slice(4))
