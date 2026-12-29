import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { decode } from './retrace.mjs'

test('public recipes keep phase, scroll and distinct receipts but reject raw text', async () => {
  const text = await readFile(new URL('../paths.tsv',import.meta.url),'utf8')
  const rows = decode(text)
  const [first] = rows
  assert.equal(rows.reduce((n,r) => n+r.ys.length,0),255)
  assert.deepEqual(first.ys.slice(5,8),[0,268,0])
  assert.deepEqual(first.save,[8,10])
  for (const changed of [
    text.replace(first.plan[0],'text a'),
    text.replace('001,007,012','001,008,012'),
    text.replace(first.hashes[0],first.hashes[1]),
    text.replace('8,10\t','10,8\t'),
    text.replace('y1 390 one A','../ 390 one A'),
    text.replace('u02\t','u01\t')
  ]) {
    assert.notEqual(changed,text)
    assert.throws(()=>decode(changed))
  }
})
