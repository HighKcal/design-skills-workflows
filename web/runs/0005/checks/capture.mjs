// Render the two first views, two auxiliary widths and the three matching scenes per width.
// Run before pairing, or via research.replay for a fresh local copy after the decision.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { outputFolder, screens, visit, withBrowser } from '../../../research/browser.mjs'
import { prepareVisit } from '../../../research/first-use.mjs'
import { captureRoot } from '../../../research/outputs.mjs'
import { scene } from '../../../research/scene.mjs'
import { pairs, sides, goals, lookup } from './facts.mjs'
import { journey } from './travel.mjs'
import { connect } from './sites.mjs'
import { state } from './observe.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const digest = data => createHash('sha256').update(data).digest('hex')
const dest = await captureRoot(new URL('../', import.meta.url))
const scratch = await mkdtemp(join(await outputFolder('work/0005'), 'pictures-'))
const target = dest || scratch
const selected = process.argv.slice(2).filter(a => !a.startsWith('--') && !a.startsWith('work/replays/'))
if (!selected.length) selected.push(...pairs)
assert.equal(new Set(selected).size, selected.length)
assert.ok(selected.every(task => pairs.includes(task)))
console.log('Inspection', relative(process.cwd(), scratch))

async function render(browser, source, out, pair, widthIndex) {
  const viewport = screens[widthIndex]
  const { width } = viewport
  const label = n => String(n).padStart(2,'0') + '-' + width
  const history = []
  await visit(browser, source, viewport, async (page, problems) => {
    const ui = await connect(page, source, pair)
    const move = journey(page, ui)
    const shot = async (name, key, position) => {
      await wait(300)
      const expected = { key: lookup(pair, key).key, position }
      await scene(page, { name, out, expected, observe: async () => {
        // Match the rendering and quantities too, even when two jobs share totals.
        const current = await state(page,ui,pair,key)
        const pos = await page.evaluate(() => {
          const doc = document.scrollingElement
          return { top: Math.round(doc.scrollTop), bottom: Math.round(doc.scrollHeight-doc.scrollTop-doc.clientHeight) }
        })
        const actual = position === 'top' || position === 'bottom'
          ? Math.abs(pos[position]) <= 1 ? position : pos
          : pos.top
        return { key: current.key, position: actual }
      } })
      history.push({ name, key, steps: move.inputs(), y: await page.evaluate(() => scrollY) })
    }
    await shot(label(widthIndex + 1), ui.initial, 'top')
    if (widthIndex < 2) {
      const { flow, handoff } = goals(pair)
      const number = width === 390 ? 5 : 8
      await move.select(flow)
      await move.edge('top')
      await shot(label(number) + '-flow', flow, 'top')
      await move.select(handoff)
      await move.rest()
      await shot(label(number + 1) + '-handoff', handoff, await page.evaluate(() => Math.round(scrollY)))
      await move.edge('bottom')
      await shot(label(number + 2) + '-end', handoff, 'bottom')
    }
    assert.deepEqual(problems, [])
  })
  // An independently opened context receives the handoff exactly as the reader will.
  if (widthIndex < 2) {
    const { name, key, steps, y } = history[2]
    await visit(browser, source, viewport, async (page, problems) => {
      assert.ok(await prepareVisit(page, steps))
      const ui = await connect(page, source, pair)
      await state(page,ui,pair,key)
      assert.equal(await page.evaluate(() => scrollY), y)
      const png = await page.screenshot({ caret: 'hide' })
      await state(page,ui,pair,key)
      assert.equal(await page.evaluate(() => scrollY), y)
      const bytes = await readFile(join(out, name + '.png'))
      history[2].reproduced = bytes.equals(png)
      if (!history[2].reproduced) {
        const file = join(scratch, relative(target, out).replaceAll('/','-') + '-' + width + '-again.png')
        await writeFile(file, png, { flag: 'wx' })
        console.log('Inspect pixel differences', relative(process.cwd(), file))
      }
      assert.deepEqual(problems, [])
    })
  }
  return history
}

await withBrowser('chromium', async browser => {
  for (const pair of selected) for (const side of sides) {
    const out = await outputFolder(join(target, side, 'views', pair))
    const source = join(root, side, 'out', pair)
    const files = {}
    for (const file of ['index.html','style.css','main.js']) files[file] = digest(await readFile(join(source,file)))
    const id = files['index.html']
    const history = []
    for (let i=0; i<screens.length; i++) history.push(...await render(browser, source, out, pair, i))
    history.sort((a,b) => a.name.localeCompare(b.name))
    for (const entry of history) {
      const { name, key, steps, y } = entry
      entry.png = digest(await readFile(join(out,name+'.png')))
      entry.stamp = digest(JSON.stringify([id, name, key, steps, y, entry.png]))
    }
    await writeFile(join(scratch, id + '.json'), JSON.stringify({ id, files, history }, null, 2) + '\n', { flag:'wx' })
    console.log(relative(process.cwd(), out), history.length, 'scenes')
  }
})
