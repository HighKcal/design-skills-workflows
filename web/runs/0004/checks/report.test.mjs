import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { checkDownload } from '../frozen/bench/download/check.mjs'
import { fileChecks, verifyEvidence, report } from './report.mjs'
import { assignments, combinations } from './matrix.mjs'
import { note } from './object-scenes.mjs'

const job = { pair: 'objects1', name: 'editing', result: {} }
const receipt = (expected, staleNotes) => {
  const role = (label, { number, file, note }) => [label, number, file, note].join('\n')
  const text = [role('Warm-up', expected.warm), role('Study', expected.study),
    'Image source: The Metropolitan Museum of Art • CC0'].join('\n\n')
  const bytes = Buffer.from(text)
  return { length: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), text,
    ...checkDownload(bytes, expected, { staleNotes }) }
}

test('a recorded pass must match the bytes and the expected lesson at this step', () => {
  const [start, edit, replaced] = fileChecks(job)
  for (const [, expected, stale] of [start, edit, replaced]) {
    const file = receipt(expected, stale)
    assert.equal(verifyEvidence(file, expected, stale), 'pass')
    assert.ok(file.length > file.text.length)
    for (const changed of [
      { text: file.text.replace('Warm', 'Cold') },
      { length: file.text.length }, { sha256: '0'.repeat(64) },
      { encoding: 'utf-16' }, { layout: 'columns' }, { reasons: ['changed'] }, { verdict: 'fail' }
    ]) assert.throws(() => verifyEvidence({ ...file, ...changed }, expected, stale))
  }
  assert.deepEqual([start[1].warm.file, edit[1].warm.file, replaced[1].study.file],
    ['24781.jpg', '24781.jpg', '25675.jpg'])
  assert.deepEqual(replaced[2], [note.old, note.warm, note.study])
  const wrong = receipt(start[1], start[2])
  assert.throws(() => verifyEvidence(wrong, edit[1], edit[2]))
  assert.throws(() => verifyEvidence(receipt(edit[1], edit[2]), replaced[1], replaced[2]))
  const replayed = checkDownload(Buffer.from(wrong.text), edit[1], { staleNotes: edit[2] })
  assert.notEqual(verifyEvidence({ ...wrong, ...replayed }, edit[1], edit[2]), 'pass')
})

test('ordered pair, return, catalogue and error paths expect different evidence', () => {
  for (const entry of combinations()) {
    const [[, expected, stale]] = fileChecks(entry)
    assert.equal(verifyEvidence(receipt(expected, stale), expected, stale), 'pass')
    assert.throws(() => fileChecks({ ...entry, study: entry.warm }))
  }
  const expected = fileChecks(job)[0][1]
  const returned = receipt(expected, [])
  const back = { ...job, name: 'back', result: { returned, after: expected } }
  assert.deepEqual(fileChecks(back), [[returned, expected, [note.old]]])
  assert.deepEqual(fileChecks({ ...back, result: {} }), [])
  assert.deepEqual(fileChecks({ ...back, error: 'no page' }), [])
  assert.deepEqual(fileChecks({ ...job, name: 'catalogue-keys' }), [])
  assert.deepEqual(fileChecks({ ...job, pair: 'story1' }), [])
})

test('complete scheduling does not make failed runs or unverified flags into passes', () => {
  const rows = [...assignments(), ...combinations()].map(o =>
    ({ ...o, error: 'sample error', attention: ['execution'] }))
  const result = report(rows.toReversed())
  assert.equal(result.executionErrors, 504)
  assert.equal(result.files, 0)
  assert.equal(result.flags.length, 504)
  assert.throws(() => report(rows.slice(1)))
  rows[0].attention = []
  assert.throws(() => report(rows))
})
