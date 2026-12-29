import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cp, mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder } from '../../../research/browser.mjs'
import { firstUse } from '../../../research/first-use.mjs'
import { inspect } from './revisit.mjs'
import { run } from './plans.mjs'

test('record and replay a native project and two different files from the same page', async () => {
  const base = await mkdtemp(join(await outputFolder('work/0006'), 'practice-'))
  const settings = {width:1440, stages:['look','use','receive'].map(mode => ({mode,question:mode}))}
  await writeFile(join(base,'plan.json'),JSON.stringify(settings),{flag:'wx'})
  await cp(join(run,'before/out/y1'),join(base,'site'),{recursive:true})
  const folder = await firstUse(relative(process.cwd(),base), async function* () {
    yield 'answer one'
    yield 'c 338 251 | key End | key Enter | c 1075 251'
    yield 'answer two'
    yield 'c 1216 133'
    yield 'c 1213 251'
    yield 'c 1216 133'
    yield 'answer three'
  }(), () => {})
  // Independent browser captures from the same two combinations.
  const report = await inspect(relative(process.cwd(),folder), 'y1', [
    {key:'Atlas case 11:40',sha256:'e8e7da5fe6a71bc3bf0013ab702163c84ae2f2ef7e0deee33ccdddc741ccdd37'},
    {key:'Atlas case 14:10',sha256:'26ddb358559af0d1bb12fa8beed3c46c8213f9de3bb50334059471def337226d'}
  ])
  assert.ok(report.aligned)
  assert.equal(report.replay.files,2)
  assert.equal(report.replay.pictures,5)
  // Do not decide visual equivalence in this test of attempts, panel state and receipt data.
  assert.deepEqual(Object.keys(report.replay.differences),report.replay.changed)
  for (const [name,difference] of Object.entries(report.replay.differences)) {
    console.log(folder,name,difference)
    assert.ok(Number.isSafeInteger(difference.count))
  }
  assert.ok(report.frames.every(f => f.matches.length === 1 && f.matches[0] === f.key))
  assert.deepEqual(report.inspected.map(s => s.save),[true,false,true])
  assert.deepEqual(report.selected.map(s => s.key),['Pocket ledger 09:20','Atlas case 11:40','Atlas case 14:10'])
})
