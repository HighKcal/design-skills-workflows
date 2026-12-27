import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { engines } from './matrix.mjs'

// This check describes the input that reached each real field and the evidence
// from the browser. The pass/fail interpretation belongs in the signed review.
export function noteReport(rows, pasted) {
  const sides = rows.some(r => r.side.startsWith('pair/')) ? ['pair/A', 'pair/B'] : ['before', 'after']
  const expected = new Set()
  for (const engine of engines) for (const width of [390, 1440])
    for (const pair of ['objects1', 'objects2']) for (const side of sides)
      expected.add([engine, width, pair, side].join(' '))
  const sequence = pasted ? ['spaces', 'nel', 'mark', 'restore'] : ['ordinary', 'nel', 'format', 'mark', 'restore']
  const results = {}
  for (const { engine, width, pair, side, issues, samples } of rows) {
    assert.ok(expected.delete([engine, width, pair, side].join(' ')), 'Repeated or unplanned visit')
    assert.deepEqual(issues, [])
    assert.deepEqual(samples.map(r => [r.role, r.type]),
      ['warm', 'study'].flatMap(role => sequence.map(type => [role, type])))
    const site = results[pair + '/' + side] ??= {}
    for (const item of samples) {
      const { type, evidence, same, disabled, observed, received, kept, text } = item
      assert.ok(same && typeof disabled === 'boolean')
      if (pasted && type !== 'restore') assert.deepEqual(evidence, { copied: true, edited: true })
      else assert.equal(evidence, undefined)
      if (type === 'nel') assert.deepEqual(observed, ['85'])
      assert.ok(received === 0 || received === 1 && !disabled)
      if (received && type === 'nel') {
        assert.equal(kept, true)
        assert.equal(text.split('<U+0085>').length, 2)
      }
      if (received && ['mark', 'restore'].includes(type)) assert.equal(kept, true)
      const counts = site[type] ??= { samples: 0, disabled: 0, received: 0 }
      counts.samples++
      counts.disabled += Number(disabled)
      counts.received += received
    }
  }
  assert.equal(expected.size, 0, 'Missing visit')
  return results
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const rows = args.filter(name => name !== '--paste').flatMap(name =>
    readFileSync(name, 'utf8').trim().split('\n').map(line => JSON.parse(line)))
  console.log(JSON.stringify(noteReport(rows, args.includes('--paste')), null, 2))
}
