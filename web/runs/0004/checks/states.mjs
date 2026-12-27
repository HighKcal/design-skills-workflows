// Seek leads at rest, in a photo and after an edit. No pass count is an accessibility grade.
// Supplemental diagnostics use fresh pages. Never add styles to a review capture.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdtemp } from 'node:fs/promises'
import { outputFolder, screens, visit, withBrowser } from '../../../research/browser.mjs'
import { audit, layout } from '../../../research/signals.mjs'
import { nameSamples } from '../../../research/focus/names.mjs'
import { textIntersections } from '../../../research/text-intersection.mjs'
import { pairs, versions } from '../frozen/bench/decision.mjs'
import { article, engines } from './matrix.mjs'
import { center, stable } from './facts.mjs'
import { storyUI, choose } from './story.mjs'
import { inViewer } from './article-paths.mjs'
import { objectUI, guard, inspect, dismiss } from './objects.mjs'
import { prepareSheet } from './object-scenes.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const use = items => args.some(a => items.includes(a)) ? items.filter(v => args.includes(v)) : items
for (const arg of args) assert.ok([...engines, ...pairs, '--render', '--large', '--credits'].includes(arg))
const save = args.includes('--render')
  ? await mkdtemp(join(await outputFolder('work/0004'), 'states-')) : null
if (save) console.error(save)

async function observe(page, key, state) {
  await page.mouse.move(0, 0)
  await stable(page, 160)
  const scope = await page.locator('dialog:visible').count() ? page.locator('dialog:visible') : page.locator('body')
  // Use separate leaf blocks. Hidden explanations inside a control can still appear in Range rectangles.
  const tags = 'h1,h2,h3,h4,p,a,button,label,summary,output'
  const hits = await textIntersections(scope.locator(':is(' + tags + '):visible:not(:has(:is(' + tags + ')))'))
  const body = await page.evaluate(() => [document.documentElement, document.body, document.querySelector('h1'),
    document.querySelector('button')].map(el => el && getComputedStyle(el).fontSize))
  const { overflow, cut } = await layout(page)
  if (save) await page.screenshot({ path: join(save, [...Object.values(key), state].join('-') + '.png'), caret: 'hide' })
  const axe = key.engine === 'chromium' && key.size === 100 ? await audit(page) : null
  const labels = axe?.violations.find(test => test.id === 'label-content-name-mismatch')
  const names = labels ? await nameSamples(page, labels.targets.map(path => {
    assert.equal(path.length, 1)
    return path[0]
  })) : []
  return { state, body, overflow, cut, ...hits, axe, names }
}

async function journey(page, key, report) {
  if (key.size !== 100) {
    await page.evaluate(value => document.documentElement.style.setProperty('font-size', value + '%', 'important'), key.size)
  }
  await report(await observe(page, key, 'start'))
  if (article(key.pair)) {
    const ui = await storyUI(page)
    await ui.buttons.nth(3).click()
    await inViewer(ui, 3)
    await report(await observe(page, key, 'photo'))
    await ui.close.click()
    await ui.popup.waitFor({ state: 'hidden' })
    await stable(page)
    for (const i of [1, 3, 1]) await choose(ui, i)
  } else {
    const ui = await objectUI(page)
    await inspect(ui, guard(24781))
    await report(await observe(page, key, 'photo'))
    await dismiss(ui)
    await prepareSheet(ui)
    await center(ui.sheet)
  }
  await report(await observe(page, key, 'result'))
  if (args.includes('--credits') && article(key.pair)) {
    await page.locator('footer').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await report(await observe(page, key, 'credits'))
  }
}

let errors = 0
for (const engine of use(engines)) await withBrowser(engine, async browser => {
  for (const pair of use(pairs)) for (const screen of screens) for (const side of versions) {
    const size = args.includes('--large') ? 200 : 100
    const key = { engine, pair, side, width: screen.width, size }
    const steps = []
    try {
      const issues = await visit(browser, join(root, side, 'out', pair), screen, async (page, issues) => {
        await journey(page, key, value => steps.push(value))
        return issues
      })
      const names = ['start', 'photo', 'result']
      if (args.includes('--credits') && article(pair)) names.push('credits')
      assert.deepEqual(steps.map(s => s.state), names)
      console.log(JSON.stringify({ ...key, steps, issues }))
    } catch (error) {
      errors++
      console.log(JSON.stringify({ ...key, steps, error: error.message.slice(0, 420) }))
    }
  }
})
if (errors) process.exitCode = 1
