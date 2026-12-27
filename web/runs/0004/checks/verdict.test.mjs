import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { single, live } from './schedule.mjs'
import { pairs } from '../frozen/bench/decision.mjs'
import { evaluate, readout, signedReview } from './verdict.mjs'

const hash = s => createHash('sha256').update(s).digest('hex')
function fixture() {
  const technical = {}
  for (const id of pairs) {
    const ratings = { content: true, photo: true, choice: true, access: true }
    if (id.startsWith('objects')) ratings.file = true
    technical[id] = { A: { ...ratings }, B: { ...ratings } }
  }
  return {
    technical,
    single: single.map(({ id, view, side }) => view === 'F'
      ? { id, action: 'yes', cues: [true, true], context: true, seen: [side === 'A', true], visible: [true, true] }
      : { id, action: 'open', cues: [false, false], available: [false, false, false] }),
    live: live.map(({ id, first }) => {
      const vote = first === 'A' ? 'first' : 'second'
      return { id, clarity: vote, craft: vote, taste: 'first', first: [true, true], second: [true, true] }
    })
  }
}
const order = ['after', 'before']

test('chronological choices, anonymous labels and real names are distinct', () => {
  const input = fixture()
  const winner = evaluate(input, order)
  const reversed = evaluate(input, order.toReversed())
  assert.equal(winner.primary.verdict, 'adopt')
  assert.equal(reversed.primary.verdict, 'keep')
  assert.deepEqual(winner.repeated, { story: 'after', objects: 'after' })
  assert.deepEqual(reversed.repeated, { story: 'before', objects: 'before' })
  assert.deepEqual(winner.sequence.clarity, { first: 8, second: 8, other: 0 })
  assert.deepEqual(winner.sequence.taste, { first: 16, second: 0, other: 0 })
  assert.deepEqual(winner.display, reversed.display)
  const judge = input.live.find(r => r.id === 'v05')
  assert.equal(live.find(r => r.id === judge.id).first, 'B')
  judge.second[0] = null
  const result = evaluate(input, order)
  assert.deepEqual(result.primary.results.story1.live.after, [3, 4])
  assert.deepEqual(result.primary.results.story1.live.before, [4, 4])
  input.technical.objects1.A.file = false
  assert.equal(evaluate(input, order).primary.verdict, 'keep')
})

test('single-image judgments and taste cannot compensate for or undo a practical decision', () => {
  const input = fixture()
  input.single[0].context = null
  input.live.forEach(r => { r.taste = 'weak' })
  const changed = evaluate(input, order)
  assert.equal(changed.repeated.story, 'unknown')
  assert.equal(changed.initial.story1.after.missing, 1)
  assert.equal(changed.primary.verdict, 'adopt')
})

test('the sealed review, every displayed row and the recorded decision must agree', () => {
  const input = fixture()
  const display = readout(input)
  const review = [...display.firstRows, ...display.votes, ...display.technical,
    '```json', JSON.stringify(input), '```'].join('\n') + '\n'
  const state = { stage: 'closed', order, review: hash(review), decision: 'adopt' }
  assert.equal(signedReview(review, state).primary.verdict, 'adopt')
  assert.throws(() => signedReview(review + ' ', state))
  assert.throws(() => signedReview(review, { ...state, stage: 'reviewing' }))
  assert.throws(() => signedReview(review, { ...state, decision: 'keep' }))
  for (const section of Object.values(display)) {
    const changed = review.replace(section[0], section[1])
    assert.throws(() => signedReview(changed, { ...state, review: hash(changed) }))
  }
  for (const change of [
    i => { i.single[0].id = 'r02' },
    i => { i.live = i.live.toReversed() },
    i => { i.live[0].craft = 'A' },
    i => { i.live[0].second[0] = 'unknown' },
    i => { i.technical.story2.A = {} },
    i => { i.technical.objects1.A.file = undefined },
    i => { delete i.technical.story1 }
  ]) {
    const edited = structuredClone(input)
    change(edited)
    assert.throws(() => evaluate(edited, order))
  }
})
