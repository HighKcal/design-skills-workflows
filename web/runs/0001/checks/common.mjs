import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { outputFolder, screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { captureRoot } from '../../../research/outputs.mjs'
import { audit, layout } from '../../../research/signals.mjs'

export const button = (parent, name) => parent.getByRole('button',{name,exact:typeof name === 'string'})

export async function compare(task, journey) {
  const output=await captureRoot(new URL('../',import.meta.url))
  let failures = 0
  const engines = process.argv.includes('--quick') ? ['chromium'] : ['chromium','firefox','webkit']
  for (const engine of engines) await withBrowser(engine, async browser => {
    const cases = screens.map(viewport => ({viewport,options:{}}))
    cases.push({viewport:screens[1],options:{hasTouch:true,reducedMotion:'no-preference'}})
    for (const {viewport,options} of cases) {
      if (process.argv.includes('--quick') && (viewport.width !== 390 || options.hasTouch)) continue
      for (const side of ['before','after']) {
        const folder = fileURLToPath(new URL('../'+side+'/',import.meta.url))
        const evidence = {task, side, engine, width:viewport.width, touch:!!options.hasTouch,
          layout:{}, audits:{}, observations:{}}
        const record = async (page, name, shot) => {
          await settle(page)
          evidence.layout[name] = await layout(page)
          if (engine==='chromium' && !options.hasTouch && viewport.width===390 && shot && output) {
            const dir=await outputFolder(output+'/'+side+'/views/'+task)
            await writeFile(dir+'/'+shot+'-'+name+'.png', await page.screenshot({animations:'disabled'}),{flag:'wx'})
          }
          if (engine==='chromium' && !options.hasTouch && [390,1440].includes(viewport.width) && process.argv.includes('--audit')) {
            evidence.audits[name]=await audit(page)
          }
        }
        try {
          await visit(browser,folder+'out/'+task,viewport,async(page,issues)=>{
            const act = target => options.hasTouch ? target.tap() : target.click()
            await record(page,'start')
            await journey({page,act,side,record,notes:evidence.observations})
            assert.deepEqual(issues,[])
          },options)
          evidence.journey='completed'
        } catch (error) {
          evidence.journey='failed'
          evidence.error=error.message.slice(0,350)
          failures++
        }
        console.log(JSON.stringify(evidence))
      }
    }
  })
  if (failures) throw new Error(failures+' unfinished journeys in '+task)
}
