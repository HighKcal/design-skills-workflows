// Identify a page using its rendered controls. No batch or version flags in the websites.
import assert from 'node:assert/strict'
import { spec } from './records.mjs'
import { connectBags } from './bags.mjs'
import { connectBooths, connectReturn } from './booths.mjs'
const adapters = { x1: connectBags, y1: connectBooths, x2: connectBags, y2: connectReturn }

export function changes(before, after, reverse = false) {
  assert.notEqual(before, after, 'no change requested')
  if (/^DT-\d\d$/.test(before)) {
    assert.match(after, /^DT-\d\d$/)
    return [after]
  }
  for (const k of [before, after]) assert.match(k, /^[SG][123]$/)
  return (reverse ? [1, 0] : [0, 1])
    .filter((n) => before[n] !== after[n])
    .map((n) => {
      before = before.slice(0, n) + after[n] + before.slice(n + 1)
      return before
    })
}

export async function connect(page, pair) {
  const task = spec(pair)
  const create = adapters[pair]
  assert.equal(typeof create, 'function', 'register each sealed pair first')
  const parts = await create(page, task)
  const check = async (current, choice) => {
    const row = await parts.read()
    assert.equal(row.current, current, 'result labelled as current')
    assert.equal(row.choice, choice, 'selection')
    return row
  }
  return { ...parts, task, check, page, pair }
}

export async function select(ui, finger, from, to, reverse = false) {
  if (ui.begin) await ui.begin(finger)
  const after = []
  for (const key of changes(from, to, reverse)) {
    const target = ui.control(from, key)
    const point = await finger.click(target)
    const shown = await ui.read()
    after.push({ key, point, shown })
    assert.equal(shown.choice, key, 'clicked option must become the selected one')
    from = key
  }
  return after
}
