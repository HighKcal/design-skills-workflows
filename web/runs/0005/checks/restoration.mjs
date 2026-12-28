// Check the restored controls, displayed result, and download independently. In
// particular, a stale picture and corresponding stale file must not validate each other.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {settle} from '../../../research/browser.mjs'
import {cases, kind, same} from './facts.mjs'
import {photo} from './observe.mjs'
import {readFish} from './curtains.mjs'
import {receive, validateReceipt} from './receipts.mjs'

function equivalent(a,b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

// Keep the complete set of matches. Equal material totals alone are often ambiguous.
export async function describe(ui,pair) {
  const rows = cases[kind(pair)]
  const key = await ui.read()
  if (kind(pair) === 'x') {
    const count = await ui.counts()
    const fish = readFish(await ui.rows())
    return { key, count, fish,
      matches: rows.filter(r => equivalent(r.counts,count) && equivalent(r.fish,fish)).map(r => r.key) }
  }
  const metrics = await ui.measure()
  return { key, metrics, matches: rows.filter(r => equivalent(r.checks,metrics.checks) && r.first === metrics.first).map(r=>r.key) }
}

export async function revisit(page,ui,pair,tracker,folder,label) {
  await settle(page)
  await wait(250)
  const shown = await describe(ui,pair)
  await photo(page,folder,label)
  assert.deepEqual(await describe(ui,pair),shown)
  const file = await receive(tracker, () => ui.save.click())
  await writeFile(join(folder,label+'.txt'),file.bytes,{flag:'wx'})
  const choices = []
  for (const {key} of cases[kind(pair)]) {
    try {
      choices.push(validateReceipt(pair,key,file))
    } catch (e) {
      if (e.code !== 'ERR_ASSERTION') throw e
    }
  }
  assert.equal(choices.length, 1, 'Identify one actual job in '+label)
  const [received] = choices
  const matches = shown.matches.some(key => same(key,shown.key))
  const agreement = matches && same(shown.key,received.key)
  return { ...shown, received, agreement }
}
