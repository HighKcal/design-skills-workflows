import assert from 'node:assert/strict'
import { kind, lookup } from './facts.mjs'
import { curtain } from './curtains.mjs'
import { veneer } from './veneers.mjs'

// Select the driver by visible components and controls. No version metadata or lab
// state is needed to use it with a paired, an original or a fresh local copy.
export async function connect(page, source, pair) {
  let ui
  if (kind(pair) === 'x') ui = await curtain(page)
  else ui = await veneer(page)
  assert.ok(ui, 'No observation route for ' + pair + ' at ' + source)
  lookup(pair, ui.initial)
  return ui
}
