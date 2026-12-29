import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coherent, readFilePlan } from './return.mjs'
import { expected, targets } from './plans.mjs'
import { fileFacts } from './festival.mjs'

const ui = {pair:'x1', fileFacts:p => fileFacts(p, 'mask')}
const plan = key => ({key, matches:[key]})
const packet = key => readFilePlan(ui, {name:'same.txt',
  bytes:Buffer.from(ui.fileFacts(expected(ui.pair, key)).join('\n'))})

test('allow a consistent reset or retention, including with identical suggested names', () => {
  const {initial, one} = targets('x1')
  for (const key of [initial, one]) {
    const received = [packet(key)]
    assert.deepEqual(received[0].matches, [key])
    assert.ok(coherent({seen:plan(key), received, afterSave:plan(key)}))
  }
})

test('separate mismatched fields, stale plan, wrong file and download-side repair', () => {
  const {initial, one, two} = targets('x1')
  const base = {seen:plan(one), received:[packet(one)], afterSave:plan(one)}
  for (const change of [
    {seen:{key:initial, matches:[one]}}, {seen:{key:one, matches:[initial]}},
    {seen:{key:one, matches:[]}}, {received:[packet(two)]}, {received:[]},
    {received:[packet(one),packet(one)]}, {afterSave:plan(initial)}
  ]) assert.equal(coherent({...base,...change}), false)
})
