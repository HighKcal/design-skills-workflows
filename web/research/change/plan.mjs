// Local demos that explicitly retain one usable result while a change is pending.
// An item key stands for the complete combination (including who gets what).
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

const edges = new Set(['open', 'choose', 'look', 'return', 'reopen', 'cancel', 'apply', 'get'])
const key = (value) => typeof value === 'string' && value.trim() === value && value.length > 0

// Derive the expectation only from the scenario. Never advance from the observed screen.
export function schedule(items, steps) {
  assert.ok(Array.isArray(items) && items.length >= 2 && Array.from(items).every(key))
  const ids = new Set(items)
  assert.equal(ids.size, items.length, 'Repeated identity')
  assert.ok(Array.isArray(steps) && steps.length > 0)
  let current, choice
  return Array.from(steps, (step, i) => {
    assert.ok(Array.isArray(step) && [1, 2].includes(step.length))
    const [action, item] = step
    assert.ok(edges.has(action) && (i === 0) === (action === 'open'), 'Expected one opening')
    if (action === 'choose' || action === 'open') {
      assert.ok(ids.has(item), 'Unknown item')
      choice = item
      if (!i) current = item
    } else {
      assert.equal(step.length, 1, 'Only open and choose take an item')
      if (action === 'cancel' || action === 'apply') {
        assert.notEqual(choice, current, 'No pending change')
        if (action === 'apply') current = choice
        else choice = current
      }
    }
    return { ordinal: i + 1, action, current, choice, files: action === 'get' ? [current] : [] }
  })
}

// "current" is the identity promised by the live result, regardless of panel size.
// A missing observation differs from observing that a requested download never arrived.
// A structural match does not establish legibility, intent, or causality.
export function reconcile(items, steps, seen) {
  const plan = schedule(items, steps)
  assert.ok(Array.isArray(seen))
  assert.deepEqual(
    seen.map(({ ordinal, action }) => [ordinal, action]),
    plan.map(({ ordinal, action }) => [ordinal, action]),
    'Incomplete or reordered trace'
  )
  const different = [],
    unknown = []
  plan.forEach(({ ordinal, ...want }, i) => {
    const row = seen[i]
    for (const field of ['current', 'choice', 'files']) {
      const value = row[field]
      if (field === 'files') assert.ok(value == null || Array.isArray(value), 'List every received file')
      const detail = { ordinal, action: want.action, field, want: want[field], got: value ?? null }
      if (value == null || (field === 'files' && Array.from(value).some((v) => v == null))) {
        unknown.push(detail)
      } else if (!isDeepStrictEqual(want[field], value)) {
        different.push(detail)
      }
    }
  })
  return { aligned: !unknown.length && !different.length, different, unknown }
}
