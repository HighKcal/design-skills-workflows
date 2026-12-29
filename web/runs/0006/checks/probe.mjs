// Shared context for keyboard and history probes. Preserve contrary observations.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder, screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { connect } from './journey.mjs'
import { engines, pairs, run, sides, targets } from './plans.mjs'

export async function probes(name, probe, selected, paths = ['primary'], names = engines) {
  assert.ok(selected.length && selected.every(p => pairs.includes(p)))
  const dir = await mkdtemp(join(await outputFolder('work/0006'), name+'-'))
  console.log(relative(process.cwd(),dir))
  const report = []
  for (const engine of names) await withBrowser(engine, async browser => {
    for (const pair of selected) for (const side of sides) {
      const site = join(run, side, 'out', pair)
      for (const size of screens.slice(0,2)) for (const path of paths) {
        const row = {pair, side, engine, width:size.width, path}
        const id = Object.values(row).join('-')
        report.push(row)
        try {
          const prepare = page => page.addInitScript(() => {
            window.showEvents = []
            addEventListener('pageshow', event => window.showEvents.push(event.persisted))
          })
          await visit(browser, site, size, async (page, issues) => {
            const goals = targets(pair)
            const ui = await connect(page, pair)
            const capture = async what => {
              await settle(page)
              const file = id+'-'+what+'.png'
              const bytes = await page.screenshot({path:join(dir, file)})
              return {file, bytes}
            }
            const files = watchDownloads(page)
            try {
              await ui.verify(goals.initial)
              const result = await probe({page, ui, goals, capture, files, row})
              assert.deepEqual(issues, [])
              console.log(id, result)
            } finally { files.close() }
          }, {acceptDownloads:true}, prepare)
        } catch (error) {
          row.error = error.stack
          console.error(id, error.message.slice(0, 170))
        }
      }
    }
  })
  await writeFile(join(dir, name+'.json'), JSON.stringify(report,null,2)+'\n', {flag:'wx'})
  assert.ok(report.every(row => !row.error), 'inspect incomplete probes')
  return report
}
