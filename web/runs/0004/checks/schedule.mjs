import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pairs } from '../frozen/bench/decision.mjs'

const plan = readFileSync(new URL('../frozen/bench/first.md', import.meta.url), 'utf8')
const grid = plan.split('\n').filter(line => /^\| [1-6] \|/.test(line)).map(line =>
  line.split('|').slice(2, -1).map(v => v.trim()))
const tasks = { X: 'story', Y: 'objects' }
const id = (prefix, i) => prefix + String(i + 1).padStart(2, '0')

function readers() {
  assert.equal(grid.length, 6)
  for (const row of grid) assert.equal(row.length, 3)
  const turns = [...grid, ...grid.toReversed().map(row => row.toReversed())]
  const result = []
  for (const [i, turn] of turns.entries()) for (const [slot, cue] of turn.entries()) {
    if (!cue) continue
    assert.match(cue, /^[XY][12][AB][FM]$/)
    const [type, run, side, view] = cue
    result.push({
      id: id('r', result.length), group: i + 1, slot: slot + 1,
      pair: tasks[type] + run, side, view
    })
  }
  return result
}

function paired() {
  // All four combinations occur once in each block and once for each pair.
  const order = ['story1', 'objects2', 'story2', 'objects1']
  const starts = [['A', 390], ['B', 1440], ['B', 390], ['A', 1440]]
  return order.flatMap((_, i) => order.map((pair, j) => {
    const [first, width] = starts[i ^ j]
    return { id: id('v', 4 * i + j), pair, first, width }
  }))
}

export const single = readers()
export const live = paired()

export function checkAssignments(first, review) {
  const labels = ['A', 'B']
  const variants = ['F', 'M']
  const ids = [...first, ...review].map(r => r.id)
  assert.equal(ids.length, 48)
  assert.equal(new Set(ids).size, ids.length)
  for (const pair of pairs) {
    const only = list => list.filter(x => x.pair === pair)
    assert.deepEqual(only(review).map(r => r.first + r.width).sort(),
      ['A1440', 'A390', 'B1440', 'B390'])
    for (const side of labels) for (const view of variants) {
      const times = only(first).filter(r => r.side === side && r.view === view)
      assert.equal(times.length, 2)
      assert.ok(times[0].group >= 1 && times[0].group <= 6)
      assert.equal(times[1].group + times[0].group, 13)
      assert.equal(times[1].slot + times[0].slot, 4)
    }
  }
  for (let group = 1; group <= 12; group++) {
    const access = first.filter(r => r.group === group)
    assert.equal(new Set(access.map(r => r.slot)).size, access.length)
    const shown = access.filter(r => r.view === 'F')
    if (shown.length) {
      assert.equal(shown.length, 2)
      assert.equal(shown[0].pair, shown[1].pair)
      assert.notEqual(shown[0].side, shown[1].side)
    }
  }
  for (const slot of [1, 2, 3]) {
    const access = first.filter(r => r.slot === slot)
    assert.equal(access.length, slot === 2 ? 8 : 12)
    for (const pick of [r => r.view === 'F', r => r.side === 'A',
      r => r.pair.endsWith('1'), r => r.pair.startsWith('story')]) {
      assert.equal(access.filter(pick).length * 2, access.length)
    }
  }
}

checkAssignments(single, live)
