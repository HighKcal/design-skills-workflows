import assert from 'node:assert/strict'
import test from 'node:test'
import { cases, choices, circuit, detours, goals, lookup, pairs } from './facts.mjs'

test('all defaults visit every job and return without coupling the two controls', () => {
  for (const p of pairs) {
    const data = cases[p[0]]
    const [names, options] = choices(p)
    assert.equal(names.length, 4)
    assert.equal(options.length, p[0] === 'x' ? 3 : 2)
    for (const { key } of data) {
      const path = circuit(p, key)
      assert.deepEqual(path[0], key)
      assert.deepEqual(path.toSorted(), data.map(row => row.key).sort())
      for (const [i, now] of path.entries()) {
        const prev = path.at(i - 1)
        assert.equal(now.filter((value, j) => prev[j] !== value).length, 1)
        lookup(p, now)
      }
    }
    for (const key of [...Object.values(goals(p)), ...detours(p)]) lookup(p, key)
    assert.deepEqual(detours(p)[0], detours(p).at(-1))
  }
  assert.throws(() => lookup('x1', ['여울', '70']))
  assert.throws(() => lookup('y2', ['F27', 'top']))
})

test('the full curtain is counted in street order, including the partial repeat', () => {
  for (const { key: [,length], fish, counts } of cases.x) {
    assert.equal(fish.length, length / 10 - 1)
    assert.deepEqual(counts, [['청록',0],['주홍',0],[10,2],[20,2]].map(
      ([value,i]) => fish.filter(row => row[i] === value).length))
  }
  const a = lookup('x2', ['물수제비',70])
  const b = lookup('x2', ['물장구',70])
  assert.deepEqual(a.counts, b.counts)
  assert.deepEqual(a.fish.map(([c,,l]) => [c,l]), b.fish.map(([c,,l]) => [c,l]))
  assert.ok(a.fish.every((fish,i) => fish[1] !== b.fish[i][1]))
  assert.equal(lookup('x1', goals('x1').handoff).seq, 'FHEHFH')
})

test('the knot and five readings are mirrored around the chosen edge', () => {
  for (const { first, onLid, checks, knot, band } of cases.y) {
    const rows = [...onLid.band, onLid.knot]
    const index = first === 'left' ? 0 : 1
    assert.equal(rows.length, 6)
    assert.deepEqual(rows.map(([l,r]) => l + r), Array(6).fill(200))
    assert.deepEqual(rows.map(row => row[index] - 100 * index), [...band, knot[0]])
    const gap = ([l,r]) => r - l
    assert.deepEqual([onLid.y, gap(onLid.knot), gap(onLid.band[2])], checks)
  }
  const a = lookup('y1', ['F18','right'])
  const b = lookup('y1', ['F27','left'])
  assert.deepEqual(a.checks.slice(1), b.checks.slice(1))
  assert.notEqual(a.onLid.y, b.onLid.y)
  assert.notDeepEqual(a.onLid.band, b.onLid.band)
})

test('technical reruns use one explicit set of sources, with no labels in the selection', async () => {
  const {sources} = await import('./sources.mjs')
  const active = sources(['chromium','--paired','x2'])
  assert.deepEqual(active.labels,['A','B'])
  assert.deepEqual(active.args,['chromium','x2'])
  const originals = sources(['chromium','x2'])
  assert.deepEqual(originals.labels,['before','after'])
  assert.deepEqual(originals.args,active.args)
  assert.equal(active.root,originals.root+'pair/')
  assert.throws(()=>sources(['--paired','--paired']))
})
