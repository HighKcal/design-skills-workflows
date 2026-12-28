// All combinations, actual browser downloads, return trips and same-value selections.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { sources } from './sources.mjs'
import { outputFolder, visit, withBrowser, screens } from '../../../research/browser.mjs'
import { matchConditions } from '../../../research/coverage.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { cases, circuit, detours, engines, pairs, kind } from './facts.mjs'
import { connect } from './sites.mjs'
import { photo, state, choose } from './observe.mjs'
import { receive, validateReceipt } from './receipts.mjs'

const {root,labels,args:parameters} = sources(process.argv.slice(2))
const [engine,...selected] = parameters
assert.ok(engines.includes(engine))
// Separate diagnostic visit. Leave the unmodified path and the review scenes alone.
const reverseGuides = selected.at(-1) === '--reverse-guides'
if (reverseGuides) {
  selected.pop()
  assert.ok(selected.length && selected.every(p=>kind(p)==='y'))
}
if (!selected.length) selected.push(...pairs)
assert.ok(selected.every(p => pairs.includes(p)) && new Set(selected).size === selected.length)
const scratch = await mkdtemp(join(await outputFolder('work/0005'), 'matrix-'))
const info = { engine, reverseGuides, trials: [], observations: [] }
console.log('Matrix', relative(process.cwd(),scratch))

async function trial(browser,pair,side,viewport) {
  const site = join(root,side,'out',pair)
  const width = viewport.width
  const stamp = { pair, side, width }
  const out = await outputFolder(join(scratch,[pair,side,width].join('-')))
  const result = { ...stamp, states: [], detours: [] }
  let tracker
  await visit(browser, site, viewport, async (page, issues) => {
    try {
      const ui = await connect(page,site,pair)
      if (ui.guides && kind(pair) === 'y') {
        const initial = await ui.guides.isChecked()
        if (reverseGuides) await page.locator('label').filter({has:ui.guides}).click()
        result.guides = reverseGuides ? !initial : initial
        await state(page,ui,pair,ui.initial)
      } else assert.ok(!reverseGuides)
      const path = circuit(pair,ui.initial)
      for (const [index, key] of path.entries()) {
        await choose(page,ui,pair,key)
        for (const col of [0,1]) {
          await ui.option(col,key[col]).click()
          await state(page,ui,pair,key)
        }
        const observed = await state(page,ui,pair,key)
        const file = String(index + 1).padStart(2,'0')
        if (result.guides !== undefined) assert.equal(await ui.guides.isChecked(),result.guides)
        await photo(page,out,file)
        const packet = await receive(tracker, () => ui.save.click())
        const receipt = validateReceipt(pair,key,packet)
        await writeFile(join(out,file+'.txt'),packet.bytes,{flag:'wx'})
        await state(page,ui,pair,key)
        info.observations.push({ ...stamp, design:key[0], setting:key[1], sha256:receipt.sha256 })
        result.states.push({ observed, receipt })
      }
      await choose(page,ui,pair,ui.initial)
      for (const key of detours(pair)) result.detours.push((await choose(page,ui,pair,key)).key)
      assert.deepEqual(issues, [])
      info.trials.push(result)
    } catch (e) {
      await photo(page,out,'investigate').catch(()=>{})
      throw e
    } finally { tracker.close() }
  }, {acceptDownloads:true}, page => {tracker = watchDownloads(page)})
  console.log(pair,side,width,result.states.length,'jobs',result.detours.length,'additional stops')
}

const expected = []
await withBrowser(engine, async browser => {
  info.version = browser.version()
  for (const pair of selected) for (const side of labels) for (const viewport of screens.slice(0,2)) {
    for (const {key} of cases[kind(pair)]) expected.push({
      pair,side,width:viewport.width,design:key[0],setting:key[1]
    })
    await trial(browser,pair,side,viewport)
  }
})
matchConditions(['pair','side','width','design','setting'],expected,info.observations)
await writeFile(join(scratch,'matrix.json'),JSON.stringify(info,null,2)+'\n',{flag:'wx'})
console.log(info.engine, info.version, info.observations.length, 'validated observations')
