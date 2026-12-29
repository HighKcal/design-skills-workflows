// Normal use through all selections, plus offline, resize, touch and default motion samples.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { visitFile } from '../../../research/local-file.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { activate, connect, save, select } from './journey.mjs'
import { engines, pairs, run, series, sides, targets } from './plans.mjs'

async function geometry(page) {
  return page.evaluate(() => ({
    position: [scrollX, scrollY],
    width: innerWidth,
    overflow: Math.max(0, document.documentElement.scrollWidth-innerWidth)
  }))
}

export async function matrix(browser, source, pair, viewport, mode = 'all') {
  const goals = targets(pair)
  const reports = []
  const touch = mode === 'touch'
  const options = {acceptDownloads:true}
  if (touch) options.hasTouch = true
  if (mode === 'motion') options.reducedMotion = 'no-preference'
  const open = mode === 'file' ? visitFile : visit
  let files
  const listen = page => { files = watchDownloads(page) }
  try {
    await open(browser, source, viewport, async (page, issues) => {
      if (!files) listen(page)
      const ui = await connect(page, pair)
      await ui.verify(goals.initial)
      const first = await geometry(page)
      const path = mode === 'all' ? series(pair, Number(viewport.width === 390))
        : [goals.one, goals.two]
      for (const [step, key] of path.entries()) {
        const order = mode === 'file' ? [1,0] : [0,1]
        const changes = await select(ui, key, {order, touch})
        if (!step && mode === 'resize') {
          for (const size of [screens[2], screens[3], screens[0], viewport]) {
            await page.setViewportSize(size)
            await settle(page)
            await ui.verify(key)
            reports.push({key, resize:await geometry(page)})
          }
        }
        if (mode === 'all' && !step) await select(ui, key, {repeat:true})
        const state = await geometry(page)
        const {receipt} = await save(ui, key, files, () => activate(ui.save, touch))
        reports.push({key, changes, ...state, receipt})
      }
      if (mode === 'all') {
        await select(ui, goals.initial, {order:[1,0]})
        reports.push({key:goals.initial, returned:await geometry(page)})
      }
      reports.unshift({initial:goals.initial, ...first})
      assert.deepEqual(issues, [])
    }, options, listen)
  } finally {
    files?.close()
  }
  return reports
}

export async function batch(selected, extra, names = engines) {
  const dir = await mkdtemp(join(await outputFolder('work/0006'), 'matrix-'))
  console.log(relative(process.cwd(),dir))
  const items = []
  for (const engine of names) await withBrowser(engine, async browser => {
    for (const pair of selected) for (const side of sides) {
      const site = join(run, side, 'out', pair)
      const cases = extra ? [['file', 3], ['resize', 1], ['file', 2]] : [['all', 0], ['all', 1]]
      if (extra && engine === 'chromium') cases.push(['touch', 1], ['motion', 1])
      for (const [mode, i] of cases) {
        const viewport = screens[i]
        const item = {engine, side, pair, mode, width:viewport.width}
        items.push(item)
        try {
          item.reports = await matrix(browser, site, pair, viewport, mode)
          const count = item.reports.filter(r => r.receipt).length
          assert.equal(new Set(item.reports.filter(r => r.receipt).map(r => r.receipt.sha256)).size, count)
          console.log(pair, side, engine, mode, item.width, count)
        } catch(error) {
          item.error = error.stack
          console.error(pair, side, engine, mode, item.width, error.message.slice(0, 230))
        }
      }
    }
  })
  await writeFile(join(dir,'matrix.json'), JSON.stringify(items,null,2)+'\n',{flag:'wx'})
  assert.ok(items.every(r => !r.error),'inspect unfinished visits')
  return items
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const selected = args.filter(a => a !== '--extra')
  assert.ok(selected.length && selected.every(p => pairs.includes(p)))
  const rows = await batch(selected, args.includes('--extra'))
  const shots = rows.flatMap(r => r.reports)
  console.log(rows.length,'visits',shots.filter(r => r.receipt).length,'files',
    shots.filter(r => (r.overflow || r.resize?.overflow || r.returned?.overflow)).length,'width warnings')
}
