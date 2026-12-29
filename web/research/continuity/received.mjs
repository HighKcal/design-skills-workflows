// One receive stage and deterministic TXT files from our own local sites.
// A preceding action is context, not proof that the action produced a download.
import assert from 'node:assert/strict'

export function compareDeliveries(rows, inspected, samples) {
  assert.equal(rows.at(-1)?.complete, true, 'incomplete visit')
  const answers = rows.filter(r => r.answer && r.filesShown !== undefined)
  assert.equal(answers.length, 1, 'one receive stage per visit')
  const {stage, filesShown} = answers[0]
  assert.ok(Number.isInteger(filesShown) && filesShown >= 0)
  assert.ok(samples.length && samples.every(s => typeof s.key === 'string' && s.key &&
    /^[a-f0-9]{64}$/.test(s.sha256)), 'expected one independent digest for each request')
  const attempts = rows.filter(r => r.attempt != null)
  assert.ok(attempts.every((r, i) => r.stage === stage && Number.isSafeInteger(r.attempt) &&
    r.attempt > (attempts[i - 1]?.attempt ?? 0)))
  assert.deepEqual(attempts.map(r => r.attempt), inspected.map(i => i.attempt), 'replay attempts')
  for (const i of inspected) {
    // true and false require seeing what was actuated. null means unknown.
    assert.ok([true, false, null].includes(i.save))
    if (i.save === true) assert.ok(i.key && typeof i.key === 'string')
  }
  const saves = inspected.filter(i => i.save)
  const files = rows.filter(r => r.file)
  const shown = files.filter(f => f.visible && f.stage === stage && !f.failed)
  const complete = files.length === samples.length && shown.length === files.length && filesShown === shown.length
  const selection = saves.length === samples.length && saves.every((s, i) => s.key === samples[i].key)
  const distinct = new Set(samples.map(s => s.sha256)).size === samples.length
  const contents = complete && shown.every((r, i) => r.sha256 === samples[i].sha256)
  const nearby = complete && selection && shown.every((r, i) => r.after === saves[i].attempt)
  const inspectedAll = inspected.every(i => i.save !== null)
  return {
    complete, selection, distinct, contents, nearby, inspectedAll,
    aligned: contents && selection && distinct && nearby && inspectedAll
  }
}
