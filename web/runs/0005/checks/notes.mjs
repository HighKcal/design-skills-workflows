// Save actual files from another visit at each task's primary width.
// Match the incoming key by its visible controls and downloaded facts.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { sources } from './sources.mjs'
import { outputFolder, screens, visit, withBrowser } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { pairs, goals, kind } from './facts.mjs'
import { journey } from './travel.mjs'
import { connect } from './sites.mjs'
import { digest, receive, validateReceipt } from './receipts.mjs'

const {root,labels,args:parameters} = sources(process.argv.slice(2))
const args = parameters
const selected = args.length ? args : pairs
assert.ok(selected.every(p => pairs.includes(p)))
const out = await mkdtemp(join(await outputFolder('work/0005'), 'notes-'))
console.log('Receipts', relative(process.cwd(), out))
await withBrowser('chromium', async browser => {
  for (const pair of selected) for (const side of labels) {
    const source = join(root,side,'out',pair)
    const id = digest(await readFile(join(source,'index.html')))
    const viewport = screens[kind(pair) === 'x' ? 1 : 0]
    const notes = {}
    for (const role of ['flow','handoff']) {
      let files
      await visit(browser,source,viewport,async (page,issues) => {
        try {
          const ui = await connect(page, source, pair)
          const move = journey(page,ui)
          const target = goals(pair)
          await move.select(target.flow)
          await move.edge('top')
          if (role === 'flow') await move.select(target.trial)
          const key = target[role]
          await move.select(key)
          await move.rest()
          const packet = await receive(files, () => move.click(ui.save))
          assert.deepEqual(await ui.read(), key)
          notes[role] = { width: viewport.width, ...validateReceipt(pair,key,packet) }
          await writeFile(join(out,id + '-' + role + '.txt'),packet.bytes,{flag:'wx'})
          assert.deepEqual(issues,[])
        } finally { files.close() }
      },{acceptDownloads:true},page => { files = watchDownloads(page) })
    }
    await writeFile(join(out,id+'.json'),JSON.stringify({id,notes},null,2)+'\n',{flag:'wx'})
    console.log(pair, id.slice(0,9), notes.flow.bytes, notes.handoff.bytes)
  }
})
