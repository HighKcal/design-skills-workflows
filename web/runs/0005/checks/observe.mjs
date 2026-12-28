// Technical reads from the actual selected controls and illustration. A driver failure
// stops the route for inspection. It is not, by itself, a failed production check.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { settle } from '../../../research/browser.mjs'
import { layout } from '../../../research/signals.mjs'
import { kind, lookup } from './facts.mjs'
import { readFish } from './curtains.mjs'

export async function state(page, ui, pair, key) {
  await settle(page)
  const fact = lookup(pair, key)
  assert.deepEqual(await ui.read(), key, 'Selected option')
  const geometry = await layout(page)
  if (kind(pair) === 'x') {
    const counts = await ui.counts()
    assert.deepEqual(counts, fact.counts, 'Material labels and counts')
    const rows = await ui.rows()
    assert.deepEqual(readFish(rows), fact.fish, 'Fish in street order')
    return { key, counts, rows, geometry }
  }
  const metrics = await ui.measure()
  assert.deepEqual(metrics.checks, fact.checks, 'Ruler readings')
  assert.equal(metrics.first,fact.first,'Position of leaf 1')
  return { key, metrics, geometry }
}

export async function photo(page, folder, name, fullPage = true) {
  assert.match(name, /^[\w-]+$/)
  const bytes = await page.screenshot({ fullPage, animations: 'disabled', caret:'hide' })
  await writeFile(join(folder, name+'.png'), bytes, {flag:'wx'})
}

export async function choose(page, ui, pair, key, tap=false) {
  for (const i of [0,1]) {
    const prev = await ui.read()
    if (prev[i] === key[i]) continue
    const target = ui.option(i, key[i])
    if (tap) await target.tap()
    else await target.click()
    await state(page, ui, pair, prev.with(i,key[i]))
  }
  return state(page, ui, pair, key)
}
