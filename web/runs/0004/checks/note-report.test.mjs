import { test } from 'node:test'
import assert from 'node:assert/strict'
import { noteReport } from './note-report.mjs'

function synthetic() {
  const rows = []
  for (const pair of ['objects1', 'objects2']) for (const side of ['pair/B', 'pair/A'])
    for (const engine of ['chromium', 'firefox', 'webkit']) for (const width of [390, 1440]) {
      const samples = ['warm', 'study'].flatMap(role =>
        ['spaces', 'nel', 'mark', 'restore'].map(type => {
          const blocked = type === 'spaces' || type === 'nel' && side === 'pair/A'
          const evidence = type === 'restore' ? undefined : { copied: true, edited: true }
          const observed = type === 'nel' ? ['85'] : type === 'spaces' ? ['20', '20'] : ['61']
          const entry = { role, type, same: true, evidence, observed,
            disabled: blocked, received: Number(!blocked) }
          if (!blocked) entry.kept = true
          if (!blocked && type === 'nel') entry.text = 'Tracing note: <U+0085>'
          return entry
        }))
      rows.push({ pair, side, engine, width, issues: [], samples })
    }
  return rows
}

test('a blank-line download is counted separately from ordinary corrections', () => {
  const rows = synthetic()
  const reports = noteReport(rows.toReversed(), true)
  assert.deepEqual(reports['objects1/pair/B'].nel, { samples: 12, disabled: 0, received: 12 })
  assert.deepEqual(reports['objects1/pair/A'].nel, { samples: 12, disabled: 12, received: 0 })
  assert.deepEqual(reports['objects1/pair/A'].restore, { samples: 12, disabled: 0, received: 12 })
})

test('clipboard input, received value, output and coverage must all be observed', () => {
  for (const change of [
    rows => rows.pop(),
    rows => { rows[2] = rows[3] },
    rows => { rows[0].samples[1].evidence.copied = false },
    rows => { rows[0].samples[1].evidence.edited = false },
    rows => { rows[0].samples[1].same = false },
    rows => { rows[0].samples[1].observed = ['a'] },
    rows => { rows[0].samples[1].text = 'Missing evidence' },
    rows => { rows[0].samples[1].disabled = true },
    rows => { rows[0].samples.reverse() }
  ]) {
    const rows = synthetic()
    change(rows)
    assert.throws(() => noteReport(rows, true))
  }
})
