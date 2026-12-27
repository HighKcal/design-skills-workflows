import { test } from 'node:test'
import assert from 'node:assert/strict'
import framing from '../research/framing/detail.js'

const { planDetail } = framing
const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) < epsilon, [a, b].join(' vs '))
const same = (a, b) => {
  assert.equal(a.length, b.length)
  a.forEach((value, i) => near(value, b[i]))
}

test('centering a single point can clip the other marks, even at a feasible zoom', () => {
  const args = [[1200, 1200], [350, 350], [716, 453, 1088, 757]]
  const chosen = [938, 555]
  const large = planDetail(...args, 4, chosen)
  assert.ok(!large.possible && !large.inside)
  same(large.visible, [788, 405, 1088, 705])
  near(large.maxZoom, 1200 / 372)
  const moved = planDetail(...args, 3, chosen)
  assert.ok(moved.possible && !moved.inside)
  same(moved.visible, [738, 355, 1138, 755])
  const framed = planDetail(...args, 3)
  same(framed.center, [902, 605])
  same(framed.visible, [702, 405, 1102, 805])
  assert.ok(framed.inside)
  assert.ok(planDetail(...args, large.maxZoom).inside)
  assert.ok(planDetail(...args, 2, chosen).inside)
})

test('Fit, letterboxing, portrait and edge clamps use the unscaled source coordinates', () => {
  const fit = planDetail([240, 600], [700, 300], [180, 40, 222, 230], 1)
  same(fit.imageSize, [120, 300])
  same(fit.visible, [0, 0, 240, 600])
  same(fit.offset, [0, 0])
  const right = planDetail([600, 240], [300, 500], [560, 8, 600, 150], 3)
  same(right.imageSize, [900, 360])
  same(right.visible, [400, 0, 600, 240])
  same(right.offset, [600, 0])
  assert.ok(right.inside)
  const bottom = planDetail([240, 600], [300, 300], [22, 560, 115, 600], 4)
  same(bottom.visible, [0, 450, 150, 600])
  assert.ok(bottom.inside)
})

test('possible agrees with independent width and height inequalities and pan limits', () => {
  let value = 2938483
  const integer = max => {
    value = value * 16807 % 2147483647
    return value % max
  }
  for (let i = 0; i < 10000; i++) {
    const [w, h, x, y] = Array.from({ length: 4 }, () => 2 + integer(2000))
    const z = 1 + integer(14) / 2
    const l = integer(w), t = integer(h)
    const r = l + 1 + integer(w - l), b = t + 1 + integer(h - t)
    const room = Math.max(w * y, h * x)
    const possible = (r - l) * y * z <= room && (b - t) * x * z <= room
    const source = [w, h], frame = [x, y], rect = [l, t, r, b]
    const optimal = planDetail(source, frame, rect, z)
    assert.equal(optimal.possible, possible)
    assert.equal(optimal.inside, possible)
    const result = planDetail(source, frame, rect, z, [integer(w + 1), integer(h + 1)])
    assert.equal(result.possible, possible)
    const [a, c, d, e] = result.visible
    assert.ok(a >= 0 && c >= 0 && d <= w + 1e-8 && e <= h + 1e-8)
    near(d - a, Math.min(w, room / (y * z)))
    near(e - c, Math.min(h, room / (x * z)))
    assert.equal(result.inside, a <= l + 1e-8 && c <= t + 1e-8 && d >= r - 1e-8 && e >= b - 1e-8)
  }
})

test('unsupported sizes and coordinates fail before recommending a detail view', () => {
  const args = [[600, 240], [300, 500], [10, 8, 600, 150], 3, [540, 110]]
  for (const [index, item] of [[0, [0, 1]], [0, [1, NaN]], [0, Array(2)], [1, [1, 0]], [1, ['3', 5]],
    [2, [0, 1, 5, 1]], [2, [3, 0, 601, 20]], [3, 0.4], [3, Infinity], [3, 1e308],
    [4, [-1, 0]], [4, [0, 241]], [4, NaN]]) {
    assert.throws(() => planDetail(...args.with(index, item)))
  }
})
