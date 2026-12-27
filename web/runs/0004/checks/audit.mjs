import assert from 'node:assert/strict'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { screens, visit, withBrowser } from '../../../research/browser.mjs'
import { visitFile } from '../../../research/local-file.mjs'
import { pairs } from '../frozen/bench/decision.mjs'
import { photos } from './facts.mjs'
import { changesOfDirection } from './navigation.mjs'
import { coreStory } from './story.mjs'
import { articleHistory, byKeys, seeDetails, touchOffers } from './article-paths.mjs'
import { catalogue, corrections, lessonHistory, pickTwo } from './lesson-paths.mjs'
import { assignments, combinations, engines, widths, article, checkCoverage, attention, rowKey } from './matrix.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const accept = values => !values.some(k => args.includes(k)) ? values : values.filter(k => args.includes(k))
for (const arg of args) assert.ok([...engines, ...pairs, '--orders'].includes(arg), arg)
assert.deepEqual(screens.map(r => r.width), widths)

function probe(page, job) {
  const { pair, name, warm, study } = job
  const action = name.endsWith('keys') ? 'keys' : name.endsWith('touch') ? 'touch' : 'pointer'
  if (article(pair)) {
    if (name.startsWith('viewer-')) return seeDetails(page, action)
    if (name === 'back') return articleHistory(page)
    if (name === 'keys') return byKeys(page)
    if (name === 'touch') return touchOffers(page)
    return coreStory(page)
  }
  if (name.startsWith('catalogue')) return catalogue(page, action)
  if (name.startsWith('order-')) return pickTwo(page, photos[warm], photos[study])
  if (name === 'back') return lessonHistory(page)
  return corrections(page, action)
}

async function run(browser, job) {
  const { name, pair, width, side } = job
  const location = join(root, side, 'out', pair)
  const method = name === 'file' ? visitFile : visit
  const options = { acceptDownloads: !article(pair) }
  if (name.endsWith('touch')) Object.assign(options, { hasTouch: true, reducedMotion: 'no-preference' })
  try {
    const screen = screens.find(item => item.width === width)
    return await method(browser, location, screen, async (page, issues) => {
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      const start = await overflow()
      const result = await probe(page, job)
      return { ...job, result, issues, reversals: changesOfDirection(page), overflow: Math.max(start, await overflow()) }
    }, options)
  } catch (error) {
    return { ...job, error: error.message.slice(0, 700), at: error.stack.split('\n')
      .filter(s => s.includes('/checks/')).slice(0, 3).map(x => x.replaceAll(root, '')) }
  }
}

const jobs = (args.includes('--orders') ? combinations() : assignments())
  .filter(j => accept(engines).includes(j.engine) && accept(pairs).includes(j.pair))
const rows = []
for (const engine of engines) {
  const pending = jobs.filter(o => o.engine === engine)
  if (!pending.length) continue
  await withBrowser(engine, async browser => {
    for (const job of pending) {
      const record = await run(browser, job)
      record.attention = attention(record)
      rows.push(record)
      console.log(JSON.stringify(record))
      if (record.attention.length) console.error(rowKey(record), ...record.attention)
    }
  })
}
checkCoverage(jobs, rows)
const count = rows.filter(r => r.attention.length).length
console.error(rows.length + ' paths measured, ' + count + ' marked for review.')
if (rows.some(r => r.error)) process.exitCode = 1
