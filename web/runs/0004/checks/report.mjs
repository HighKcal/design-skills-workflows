// Combine machine observations. No product grades or A/B assignment here.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { checkDownload } from '../frozen/bench/download/check.mjs'
import { article, assignments, attention, combinations, checkCoverage, rowKey } from './matrix.mjs'
import { photos } from './facts.mjs'
import { guard, row, blank } from './objects.mjs'
import { note } from './object-scenes.mjs'

export function fileChecks(job) {
  const { name, result, warm, study } = job
  if (article(job.pair) || name.startsWith('catalogue') || job.error) return []
  if (name.startsWith('order-')) {
    assert.equal(name, 'order-' + warm + '-' + study)
    return [[result, {
      warm: row(photos[warm], 'Line ' + (warm + 1) + ' → fold in 2.'),
      study: row(photos[study], 'Loop ' + (study + 1) + ' → fold in 2.')
    }, []]]
  }
  if (name === 'back') {
    if (result.returned?.verdict) return [[result.returned, result.after, [note.old]]]
    return []
  }
  const start = { warm: row(guard(24781), note.warm), study: row(guard(25672), note.study) }
  const edit = { ...start, warm: row(guard(24781), note.edit) }
  const replaced = { ...edit, study: row(guard(25675), note.other) }
  return [[result['filled-24781'], start, [note.old]],
    [result.revision, edit, [note.old, note.warm]], [result.second, replaced, [note.old, note.warm, note.study]]]
}

export function verifyEvidence(file, expected, staleNotes) {
  // audit.mjs retains UTF-8 text for these particular eight sites. If the bytes
  // do not round-trip, keep the raw output locally for separate inspection.
  const bytes = Buffer.from(file.text)
  assert.equal(bytes.length, file.length)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256)
  const result = checkDownload(bytes, expected, { staleNotes })
  for (const key of ['verdict', 'reasons', 'encoding', 'layout']) assert.deepEqual(file[key], result[key])
  return result.verdict
}

export function report(logs) {
  checkCoverage([...assignments(), ...combinations()], logs)
  const totals = {
    cases: logs.length, executionErrors: 0, flags: [], reversals: [], files: 0, validated: 0,
    byEngine: {}, disabledOrBlocked: 0, duplicatesDisabled: 0, invitations: {}, sheets: {}
  }
  for (const o of logs.toSorted((a, b) => rowKey(a).localeCompare(rowKey(b)))) {
    const flags = attention(o)
    assert.deepEqual(o.attention, flags)
    const order = o.name.startsWith('order-')
    const section = order ? 'orders' : o.engine
    totals.byEngine[section] = (totals.byEngine[section] ?? 0) + 1
    if (flags.length) totals.flags.push([rowKey(o), flags])
    if (o.error) { totals.executionErrors++; continue }
    if (o.reversals) totals.reversals.push([rowKey(o), o.reversals])
    const entries = fileChecks(o)
    for (const entry of entries) {
      totals.files++
      if (verifyEvidence(...entry) === 'pass') totals.validated++
    }
    const r = o.result
    if (!order && o.name !== 'back' && entries.length) {
      totals.disabledOrBlocked += Object.values(r).filter(x => x !== r.duplicate &&
        (x.disabled || x.received === 0)).length
      if (r.duplicate.disabled) totals.duplicatesDisabled++
    }
    if (o.name !== 'back') continue
    const key = o.pair + '/' + o.side
    if (article(o.pair)) {
      const counts = totals.invitations[key] ??= { restored: 0, cleared: 0, different: 0 }
      for (const { state, i } of r) {
        if (state.chosen.length === 0) counts.cleared++
        else if (state.chosen[0] === i) counts.restored++
        else counts.different++
      }
    } else {
      const counts = totals.sheets[key] ??= { blank: 0, other: 0 }
      if (JSON.stringify(r.after) === JSON.stringify(blank())) counts.blank++
      else counts.other++
    }
  }
  return totals
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = process.argv.slice(2).flatMap(name =>
    readFileSync(name, 'utf8').trim().split('\n').map(line => JSON.parse(line)))
  const totals = report(rows)
  console.log(JSON.stringify(totals, null, 2))
  if (totals.executionErrors || totals.validated !== totals.files) process.exitCode = 1
}
