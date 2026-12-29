// Check current selection, displayed plan and actual bytes separately.
// Returning to a coherent default is allowed. Keep an inconsistent return as data.
import assert from 'node:assert/strict'
import { isDeepStrictEqual as equal } from 'node:util'
import { pathToFileURL } from 'node:url'
import { settle } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { activate, choose, lines, select } from './journey.mjs'
import { expected, series } from './plans.mjs'
import { probes } from './probe.mjs'

export function readFilePlan(ui, packet) {
  const text = lines(packet.bytes)
  const matches = series(ui.pair).filter(k => equal(ui.fileFacts(expected(ui.pair, k)), text))
  return {name:packet.name, sha256:digest(packet.bytes), matches}
}

export function coherent({seen, received, afterSave}) {
  const goal = [seen.key]
  return equal(seen.matches, goal) && received.length === 1 &&
    /\.txt$/i.test(received[0].name) && equal(received[0].matches, goal) &&
    equal(seen.key, afterSave.key) && equal(afterSave.matches, goal)
}

export async function history({page, ui, goals, capture, files, row}) {
  const order = row.path === 'primary' ? [0,1] : [1,0]
  const url = page.url()
  row.changes = await select(ui, goals.one, {order})
  row.previous = await ui.describe()
  await capture('chosen')
  await page.goto('about:blank')
  assert.equal(page.url(), 'about:blank')
  await page.goBack()
  assert.equal(page.url(), url)
  await page.waitForFunction(() => window.showEvents?.length)
  await settle(page)
  row.showEvents = await page.evaluate(() => window.showEvents)
  row.persisted = row.showEvents.at(-1)
  row.seen = await ui.describe()
  await capture('returned')
  // Keep the first download even if verification of the restored UI would have failed.
  const packets = await files.during(() => activate(ui.save))
  row.received = packets.map(packet => readFilePlan(ui, packet))
  row.afterSave = await ui.describe()
  row.coherent = coherent(row)
  // A second click on the checked item need not dispatch change. Observe it, then
  // leave the unchanged controls alone until another return to the document.
  const group = order[1]
  row.repeat = await choose(ui, group, row.seen.key)
  row.rechecked = await ui.describe()
  await page.goto('about:blank')
  await page.goBack()
  assert.equal(page.url(), url)
  await page.waitForFunction(() => window.showEvents?.length)
  await settle(page)
  const again = {persisted:await page.evaluate(() => window.showEvents.at(-1)), seen:await ui.describe()}
  const more = await files.during(() => activate(ui.save))
  again.received = more.map(packet => readFilePlan(ui, packet))
  again.afterSave = await ui.describe()
  again.coherent = coherent(again)
  row.again = again
  return {first:row.coherent, second:again.coherent}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await probes('return', history, process.argv.slice(2), ['primary','reverse'])
  const count = (name,items) => console.log(name,items.length,'returns',
    items.filter(r => r.coherent).length,'coherent',items.filter(r => r.persisted).length,'persisted')
  count('first',rows)
  count('second',rows.map(r => r.again))
  console.log('same selection after click',rows.filter(r => equal(r.rechecked.key,r.seen.key)).length,
    'panel matches selection',rows.filter(r => equal(r.rechecked.matches,[r.rechecked.key])).length)
}
