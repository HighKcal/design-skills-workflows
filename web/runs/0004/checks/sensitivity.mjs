// Re-evaluate just one assumption on a copy. The sealed review never changes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { signedReview, evaluate } from './verdict.mjs'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const state = JSON.parse(read('state.json'))
assert.equal(state.stage, 'closed')
const review = read('review.md')
const original = signedReview(review, state)
const source = review.match(/^\x60{3}json\n([\s\S]*?)\n\x60{3}$/m)[1]
const amended = JSON.parse(source)
for (const pair of ['objects1', 'objects2']) for (const label of ['A', 'B'])
  amended.technical[pair][label].file = true
const withoutNEL = evaluate(amended, state.order)
assert.equal(original.primary.verdict, 'keep')
assert.equal(withoutNEL.primary.verdict, original.primary.verdict)
assert.deepEqual(original.counts, withoutNEL.counts)
for (const [id, result] of Object.entries(original.primary.results)) {
  assert.equal(withoutNEL.primary.results[id].status, result.status)
  console.log(id, result.status, 'without U+0085', withoutNEL.primary.results[id].status)
}
console.log('Original', original.primary.verdict, 'without U+0085', withoutNEL.primary.verdict)
