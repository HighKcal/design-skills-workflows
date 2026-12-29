// Make the registered views and retain the documents actually received from those visits.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { digest } from '../../../research/observe.mjs'
import { captureRoot } from '../../../research/outputs.mjs'
import { manifest, plainPng } from '../../../research/review-screens.mjs'
import { scene } from '../../../research/scene.mjs'
import { activate, connect, expose, save, select, visiblePoint } from './journey.mjs'
import { pairs, run, sides, targets } from './plans.mjs'

const root = new URL('../', import.meta.url)
const sizes = [screens[1], screens[0]]

export function title(width, stage) {
  assert.ok([390,1440].includes(width))
  assert.ok(['start','use'].includes(stage))
  const index = 1 + Number(width === 1440) + 2 * Number(stage === 'use')
  return '0' + index + '-' + width + '-' + stage
}

async function render(browser, site, folder, pair, viewport, stage) {
  const goals = targets(pair)
  const {width} = viewport
  const name = title(width, stage)
  const out = await outputFolder(join(folder,'views',pair))
  const use = stage === 'use'
  const key = use ? goals.one : goals.initial
  const result = {name, key, actions:[], files:{}}
  let files
  try {
    await visit(browser, site, viewport, async (page, issues) => {
      const ui = await connect(page, pair)
      await ui.verify(goals.initial)
      if (use) {
        if (ui.start) result.actions.push({jump:await activate(ui.start)})
        result.actions.push(...await select(ui, goals.one))
        result.aim = await expose(ui.save)
      }
      await page.mouse.move(1,1)
      await settle(page)
      const scroll = use ? result.aim.scroll : 0
      result.scroll = scroll
      await scene(page, {name, out, expected:{key,scroll}, observe:async () => {
        const observed = await ui.verify(key)
        if (use) assert.deepEqual(await visiblePoint(ui.save), result.aim)
        return {key:observed.key, scroll:await page.evaluate(() => scrollY)}
      }})
      const png = await readFile(join(out, name+'.png'))
      plainPng(png)
      result.png = digest(png)
      if (use) {
        const box = await outputFolder(join(folder,'receipts',pair,String(width)))
        for (const when of ['one','two']) {
          if (when === 'two') result.changed = await select(ui, goals.two)
          const {receipt, bytes} = await save(ui, goals[when], files)
          result.files[when] = receipt
          await writeFile(join(box, when+'.txt'), bytes, {flag:'wx'})
        }
        assert.notEqual(result.files.one.sha256, result.files.two.sha256)
      }
      assert.deepEqual(issues, [])
    }, {acceptDownloads:true}, page => { files = watchDownloads(page) })
  } finally { files?.close() }
  return result
}

async function capture(selected, dest) {
  assert.ok(selected.length && selected.every(pair => pairs.includes(pair)))
  assert.equal(selected.length, new Set(selected).size)
  const scratch = await mkdtemp(join(await outputFolder('work/0006'), 'pictures-'))
  console.log(relative(process.cwd(), scratch))
  const reports = []
  await withBrowser('chromium', async browser => {
    for (const pair of selected) for (const side of sides) {
      const site = join(run,side,'out',pair)
      const folder = join(scratch,side)
      const sources = {}
      for (const file of ['index.html','style.css','main.js']) sources[file] = digest(await readFile(join(site,file)))
      const scenes = []
      for (const stage of ['start','use']) for (const size of sizes)
        scenes.push(await render(browser,site,folder,pair,size,stage))
      const names = scenes.map(r => pair+'/'+r.name+'.png')
      const required = manifest('0006').map(([n]) => n).filter(n => n.startsWith(pair+'/'))
      assert.deepEqual(names, required)
      for (const [file,hash] of Object.entries(sources)) assert.equal(digest(await readFile(join(site,file))),hash)
      reports.push({pair, side, sources, scenes})
      const offsets = scenes.map(r => r.scroll)
      console.log(pair, side, offsets, 'four files received')
    }
  })
  await writeFile(join(scratch,'visits.json'), JSON.stringify(reports,null,2)+'\n', {flag:'wx'})
  if (!dest) return scratch
  for (const {pair, side, scenes} of reports) {
    const folder = join(side,'views',pair)
    const out = await outputFolder(join(dest,folder))
    for (const {name,png} of scenes) {
      const bytes = await readFile(join(scratch,folder,name+'.png'))
      assert.equal(digest(bytes),png)
      await writeFile(join(out,name+'.png'), bytes, {flag:'wx'})
    }
  }
  return scratch
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dest = await captureRoot(root)
  const args = process.argv.slice(2).filter(s => !s.startsWith('--') && !s.startsWith('work/replays/'))
  await capture(args.length ? args : pairs, dest)
}
