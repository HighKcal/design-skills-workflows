import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { outputFolder, screens, visit, withBrowser, settle } from '../../../research/browser.mjs'
import { captureRoot } from '../../../research/outputs.mjs'
import { plainPng } from '../../../research/review-screens.mjs'
import { scene } from '../../../research/scene.mjs'
import { photoExposures } from '../../../research/framing/exposures.mjs'
import { pairs } from '../frozen/bench/decision.mjs'
import { chapter, storyUI, choose, offer, offerState } from './story.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const persist = (dir, file, data) => writeFile(join(dir, file), data, { flag: 'wx' })
async function shot(page, out, name, probe) {
  await scene(page, { name, out, ...probe })
}

async function expose(page, out, masks, name, probe) {
  const { original, masked, inventory } = await photoExposures(page, probe)
  plainPng(original)
  plainPng(masked)
  const key = createHash('sha256').update(original).digest('hex')
  await persist(out, name + '.png', original)
  await persist(masks, key + '.png', masked)
  await persist(masks, key + '.json', JSON.stringify(inventory, null, 2))
}

async function storyShots(page, out, masks) {
  const ui = await storyUI(page)
  for (const i of [0, 1, 2]) await chapter(ui, i)
  await shot(page, out, '05-river', await chapter(ui, 3))
  await expose(page, out, masks, '06-lake', await chapter(ui, 4))
  for (const i of [1, 3, 1]) await choose(ui, i)
  await page.mouse.move(0, 0)
  await shot(page, out, '07-note', { expected: offer(1), observe: () => offerState(ui) })
}

async function render(browser, site, out, masks, pair) {
  for (const [i, vp] of screens.entries()) {
    await visit(browser, site, vp, async (page, issues) => {
      await settle(page)
      const start = await page.screenshot({ animations: 'disabled', caret: 'hide' })
      plainPng(start)
      await persist(out, '0' + (i + 1) + '-' + vp.width + '.png', start)
      if (vp.width === 390) {
        if (pair.startsWith('story')) await storyShots(page, out, masks)
        else {
          const { objectShots } = await import('./object-scenes.mjs')
          await objectShots(page, out, masks, { shot, expose })
        }
      }
      if (issues.length) console.log(pair, vp.width, issues)
    })
  }
}

const argv = process.argv.slice(2)
const dest = await captureRoot(new URL('../', import.meta.url))
const maskBase = dest && argv.includes('--replay') ? dest : await outputFolder('work/0004')
const maskRoot = await mkdtemp(join(maskBase, 'exposures-'))
const output = dest || maskRoot
const selected = argv.filter(x => pairs.includes(x))
if (!selected.length) selected.push(...pairs)
assert.equal(new Set(selected).size, selected.length)
console.log('Masks', relative(process.cwd(), maskRoot))
await withBrowser('chromium', async browser => {
  for (const name of selected) for (const side of ['before', 'after']) {
    const out = await outputFolder(join(output, side, 'views', name))
    await render(browser, join(root, side, 'out', name), out, maskRoot, name)
    console.log('Scenes', relative(process.cwd(), out))
  }
})
