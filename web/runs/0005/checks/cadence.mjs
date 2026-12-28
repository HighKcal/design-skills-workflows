// Diagnostic unrelated to preference scores. Two writers reported that 12 rapid
// clicks did not always lead to 12 downloads. Compare a plain static link too.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { outputFolder, visit, withBrowser, screens } from '../../../research/browser.mjs'
import { readDownload } from '../../../research/downloads.mjs'
import { connect } from './sites.mjs'
import { goals, sides } from './facts.mjs'
import { validateReceipt } from './receipts.mjs'

const base = fileURLToPath(new URL('../', import.meta.url))
const task = process.argv[2] || 'x1'
assert.ok(['x1','x2'].includes(task))
const scratch = await mkdtemp(join(await outputFolder('work/0005'), 'cadence-'))
console.log('Cadence',relative(process.cwd(),scratch))
const plain = await outputFolder(join(scratch,'plain'))
// The same HTTP server only serves a fixed set of web assets.
await writeFile(join(plain,'job.html'),'sample')
await writeFile(join(plain,'index.html'),'<!doctype html><meta name="viewport" content="width=device-width"><a style="display:block;padding:25px" download="job.txt" href="job.html">TXT</a>')
await withBrowser('chromium',async browser => {
  for (const delay of [0,150]) for (const name of ['plain',...sides]) {
    const source = name === 'plain' ? plain : join(base,name,'out',task)
    await visit(browser,source,screens[1],async(page,issues) => {
      const ui = name === 'plain' ? undefined : await connect(page,source,task)
      const key = goals(task).handoff
      if (ui) {
        for (const col of [1,0]) await ui.option(col,key[col]).tap()
        assert.deepEqual(await ui.read(), key)
      }
      const link = ui ? ui.save : page.locator('a')
      await link.scrollIntoViewIfNeeded()
      const {x,y,width,height} = await link.boundingBox()
      const tasks = []
      await link.evaluate(el=>{
        window.labClicks = []
        el.addEventListener('click',e=>window.labClicks.push({t:Math.round(e.timeStamp),real:e.isTrusted}))
      })
      page.on('download',d=>tasks.push(readDownload(d).catch(error=>({error}))))
      for (let i=0;i<12;i++) await page.mouse.click(x+width/2,y+height/2,{delay})
      await wait(1200)
      const clicks = await page.evaluate(()=>window.labClicks)
      assert.equal(clicks.length,12)
      assert.ok(clicks.every(c=>c.real))
      const files = await Promise.all(tasks)
      for (const file of files) {
        if (file.error) throw file.error
        if (ui) validateReceipt(task,key,file)
        else assert.equal(file.bytes.toString(),'sample')
      }
      assert.deepEqual(issues,[])
      console.log(name,delay,clicks.at(-1).t-clicks[0].t,'ms',clicks.length,'clicks',files.length,'files')
    }, {hasTouch:true, isMobile:true, acceptDownloads:true})
  }
})
