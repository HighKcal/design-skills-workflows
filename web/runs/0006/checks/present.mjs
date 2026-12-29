// Build visual packets in assignment order and compare the isolated left and right panels on reversal.
import assert from 'node:assert/strict'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { withBrowser } from '../../../research/browser.mjs'
import { digest, prepare } from '../../../research/observe.mjs'

export function checkSequence(index) {
  const expected = Array.from({length:64}, (_,i) => 'v' + String(i+1).padStart(2,'0'))
  assert.deepEqual(Object.keys(index), expected)
  for (let i=0; i<32; i+=2) {
    const [a,b,c,d] = [i,i+1,i+32,i+33].map(k => index[expected[k]])
    for (const col of ['sources','panels']) {
      assert.deepEqual(a[col],b[col].toReversed())
      assert.deepEqual(a[col],d[col])
      assert.deepEqual(b[col],c[col])
    }
    assert.equal(a.sheet, d.sheet)
    assert.equal(b.sheet, c.sheet)
  }
}

async function present(base) {
  assert.match(base, /^work\/0006\/readers-[\w-]+$/)
  assert.equal(await realpath(base),resolve(base))
  const items = JSON.parse(await readFile(join(base,'visual.json'),'utf8'))
  const index = {}
  await withBrowser('chromium',async browser => {
    const page = await browser.newPage({deviceScaleFactor:1})
    for (const [key,{goal,sources,hashes}] of Object.entries(items)) {
      assert.match(key, /^v\d{2}$/)
      const pngs = []
      for (const file of sources) {
        assert.match(file,/^runs\/0006\/pair\/[AB]\/views\/[xy][12]\/0[1-4]-(390|1440)-(start|use)\.png$/)
        assert.equal(await realpath(file),resolve(file))
        pngs.push(await readFile(file))
      }
      assert.deepEqual(pngs.map(digest), hashes)
      index[key] = await prepare(page,join(base,key),pngs,goal)
    }
  })
  checkSequence(index)
  await writeFile(join(base,'panels.json'), JSON.stringify(index,null,2)+'\n', {flag:'wx'})
  console.log('64 sheets, reversed panels and repeated presentations checked')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await present(process.argv[2])
