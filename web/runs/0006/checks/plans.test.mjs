import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conditions, expected, pairs, series, targets, topic } from './plans.mjs'

test('all plans through one change per step, with each axis varying first', () => {
  for (const pair of pairs) {
    const size = topic(pair) === 'x' ? 6 : 9
    const {initial, one, two} = targets(pair)
    assert.ok(one.every((v, i) => v !== initial[i]))
    assert.ok(two[0] === one[0] && two[1] !== one[1])
    for (const outer of [0, 1]) {
      const path = series(pair, outer)
      assert.deepEqual(path[0], initial)
      assert.equal(path[0][outer], path[1][outer])
      assert.equal(path.length, size)
      assert.equal(new Set(path.map(key => key.join(' '))).size, size)
      path.forEach((key, i) => {
        assert.ok(expected(pair, key))
        if (i) assert.equal(key.filter((v, j) => v !== path[i - 1][j]).length, 1)
      })
    }
    assert.deepEqual(conditions(pair).map(a => a.length), [3, size/3])
  }
})

test('unchanged lists are insufficient to identify a plan', () => {
  const [x, y] = ['x1', 'y2'].map(p => {
    const {one, two} = targets(p)
    return [expected(p, one), expected(p, two)]
  })
  assert.equal(x[0].meeting.color, x[1].meeting.color)
  assert.notEqual(x[0].meeting.shape, x[1].meeting.shape)
  assert.equal(x[0].shows[0].title, x[1].shows[2].title)
  assert.deepEqual(y[0].pull, y[1].pull)
  assert.notDeepEqual(y[0].drops, y[1].drops)
  assert.throws(() => expected('y1', ['Atlas','case 11:40']))
  assert.throws(() => series('z1'))
})
