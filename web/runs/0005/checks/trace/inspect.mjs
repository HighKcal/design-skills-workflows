// Apply the same landmarks used on the synthetic controls to unmodified full-page
// shots. Always inspect the unmarked image as well. The numbers are not pass scores.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { withBrowser, outputFolder } from '../../../../research/browser.mjs'
import { screenshotReader } from './pixels.mjs'
import { kind, lookup, sides } from '../facts.mjs'
import source from '../../frozen/bench/y/facts.json' with {type:'json'}

const paths = process.argv.slice(2)
assert.ok(paths.length)
const out = await mkdtemp(join(await outputFolder('work/0005'),'marks-'))
console.log('Overlays',relative(process.cwd(),out))
const observations = []
await withBrowser('chromium',async browser => {
  const context = await browser.newContext({ offline:true, deviceScaleFactor:1 })
  try {
    const measure = await screenshotReader(context)
    for (const path of paths) {
      assert.match(path,/^work\/0005\/matrix-[\w-]+$/)
      assert.equal(await realpath(path),resolve(path))
      const {engine, trials} = JSON.parse(await readFile(join(path,'matrix.json'),'utf8'))
      assert.ok(['chromium','firefox','webkit'].includes(engine))
      for (const {pair,side,width,states} of trials) {
        if (kind(pair) !== 'y') continue
        assert.ok([...sides,'A','B'].includes(side) && [390,1440].includes(width))
        assert.equal(states.length,8)
        const folder = [pair,side,width].join('-')
        const dest = await outputFolder(join(out,engine,folder))
        for (const [idx,{observed}] of states.entries()) {
          const key = observed.key
          const [id,edge] = key
          const fact = lookup(pair,key)
          assert.equal(fact.first,observed.metrics.first)
          const name = String(idx+1).padStart(2,'0')+'.png'
          const before = join(path,folder,name)
          assert.equal(await realpath(before),resolve(before))
          const png = await readFile(before)
          const boxes = observed.metrics.areas
          const sleeve = source.sleeves.find(row => row.id === id)
          const {overlay,...result} = await measure({png,boxes,sleeve,edge})
          await writeFile(join(dest,name),Buffer.from(overlay,'base64'),{flag:'wx'})
          assert.equal(result.mmError.length,15)
          assert.equal(result.contrast.length,3)
          observations.push({before,engine,pair,side,width,key,boxes,...result})
        }
        const entries = observations.slice(-8)
        const maximum = values => values.every(Number.isFinite) ? Math.max(...values.map(Math.abs)).toFixed(2) : '?'
        console.log(engine,folder,'8 jobs, largest observed offset in mm',
          maximum(entries.flatMap(e=>e.mmError.slice(0,5))),maximum(entries.flatMap(e=>e.mmError.slice(5))),
          'all 12 dark',entries.filter(e=>e.dark===12).length)
      }
    }
  } finally { await context.close() }
})
assert.ok(observations.length)
await writeFile(join(out,'landmarks.json'),JSON.stringify(observations,null,2)+'\n',{flag:'wx'})
