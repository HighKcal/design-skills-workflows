import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkSequence } from './present.mjs'

test('a repeated or reversed screen must preserve each panel and its original source', () => {
  const data = {}
  for (let i=0; i<64; ++i) {
    const id = 'v'+String(i+1).padStart(2,'0')
    const stem = String(Math.floor(i%32/2))
    const order = i%2 === Number(i>=32) ? 'AB' : 'BA'
    data[id] = {sources:[...order].map(n => stem+'-original-'+n),
      panels:[...order].map(n => stem+'-shown-'+n), sheet:stem+order}
  }
  checkSequence(data)
  for (const column of ['sources','panels','sheet']) {
    const broken = structuredClone(data)
    broken.v63[column] = broken.v64[column]
    assert.throws(() => checkSequence(broken))
  }
  delete data.v01
  assert.throws(() => checkSequence(data))
})
