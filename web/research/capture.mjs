// Neutral evidence for makers and reviewers. No grading, no version metadata.
import { writeFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { captureRoot } from './outputs.mjs'
import { outputFolder, screens, visit, withBrowser } from './browser.mjs'

const [dir, out, engine = 'chromium'] = process.argv.slice(2)
if (!dir || !out) throw new Error('capture.mjs SITE_FOLDER OUTPUT_FOLDER [ENGINE]')
const path=relative(fileURLToPath(new URL('../',import.meta.url)),out)
if(path==='runs' || path.startsWith('runs/')){
  const match=path.match(/^runs\/(\d{4,})\/(?:before|after)\/views(?:\/|$)/)
  if(!match) throw Error('Capture only into a dedicated views directory or work folder')
  await captureRoot(new URL('../runs/'+match[1]+'/',import.meta.url),['--capture'])
}
const dest = await outputFolder(out)
await withBrowser(engine, async browser => {
  console.log(engine, browser.version())
  for (const [index, viewport] of screens.entries()) {
    await visit(browser, dir, viewport, async (page, problems) => {
      const file = dest + '/0' + (index + 1) + '-' + viewport.width + '.png'
      const png = await page.screenshot({animations:'disabled', caret:'hide'})
      await writeFile(file, png, {flag:'wx'})
      console.log(viewport.width, await page.title(), problems)
    })
  }
})
