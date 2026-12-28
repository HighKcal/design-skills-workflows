import assert from 'node:assert/strict'
import x from '../frozen/bench/x/facts.json' with {type:'json'}
import y from '../frozen/bench/y/facts.json' with {type:'json'}

export const pairs = ['x1', 'x2', 'y1', 'y2']
export const sides = ['before', 'after']
export const engines = ['chromium', 'firefox', 'webkit']

// The UI arranges these in its own order. Never identify an option by a total alone.
export const cases = {
  x: x.결과.map(([name, length, seq, ...counts]) => ({
    key: [name, length], counts, seq,
    fish: Array.from(seq, letter => x.자리_기호[letter])
  })),
  y: y.outcomes.map(row => {
    const { sleeve, edge, leaf_1_side: first, from_hinge, knot_gap, mid_band_gap } = row
    const { knot_xy: knot, band_x: band } = y.sleeves.find(source => sleeve === source.id)
    const position = x => edge === 'right' ? [x, 200 - x] : [100 - x, 100 + x]
    return { key: [sleeve, edge], first, checks: [from_hinge, knot_gap, mid_band_gap],
      band, knot, onLid: { band: band.map(position), knot: position(knot[0]), y: knot[1] } }
  })
}

export function kind(pair) {
  assert.ok(pairs.includes(pair))
  return pair[0]
}
export const same = (a, b) => a[0] === b[0] && a[1] === b[1]
export function lookup(pair, key) {
  assert.equal(key.length, 2)
  const data = cases[kind(pair)].find(row => same(row.key, key))
  assert.ok(data, 'No such choice ' + key)
  return data
}
export function goals(pair) {
  return kind(pair) === 'x' ? {
    flow: x.선택_질문_정답, trial: ['물수제비', 90], handoff: x.전달_질문_지정
  } : {
    flow: ['F18', 'right'], trial: ['F18', 'left'], handoff: ['F27', 'left']
  }
}
export function choices(pair) {
  return [0, 1].map(i => [...new Set(cases[kind(pair)].map(row => row.key[i]))])
}

// Select only one control per step. The traversal starts at the site's own default.
// Across the route, every distinct order is downloaded at least once.
export function circuit(pair, initial) {
  lookup(pair, initial)
  const [designs, sizes] = choices(pair).map((list, i) => {
    const pos = list.indexOf(initial[i])
    return [...list.slice(pos), ...list.slice(0, pos)]
  })
  return designs.flatMap((name, i) => (i % 2 ? sizes.toReversed() : sizes)
    .map(value => [name, value]))
}

export function detours(pair) {
  if (kind(pair) === 'x') return x.복귀_경로
  // Same knot and mid-band gaps on two different veneers. Return via a different edge.
  return [['F18', 'right'], ['F18', 'left'], ['F27', 'left'], ['F27', 'right'], ['F18', 'right']]
}
