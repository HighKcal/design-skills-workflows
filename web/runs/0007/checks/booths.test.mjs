import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spec } from './records.mjs'
import { boothKey } from './booths.mjs'

test('a pair of observed assignments must name both rows, even if counts never move', () => {
  const task = spec('y1')
  const { G3, S3, S1 } = task.values
  for (const [id, pair] of Object.entries(task.values)) {
    const rows = Object.values(pair)
    assert.equal(boothKey(task, rows), id)
    const simpler = rows.map(({ opening_sound, ...rest }) => rest)
    assert.equal(boothKey(task, simpler, false), id)
    assert.throws(() => boothKey(task, simpler))
  }
  for (const bad of [
    [G3.A, S3.B],
    [S3.A, S1.B],
    [G3.A, { ...G3.B, opening_sound: G3.A.opening_sound }],
    [{ ...S3.A, trays: ['H1', 'H3', 'H3'] }, S3.B],
    [G3.A, G3.B, G3.A],
    [G3.A]
  ])
    assert.throws(() => boothKey(task, bad))
})
