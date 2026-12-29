// Supplemental layout and accessibility observations, always on a separate visit.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { audit, layout } from '../../../research/signals.mjs'
import { nameSamples } from '../../../research/focus/names.mjs'
import { textIntersections } from '../../../research/text-intersection.mjs'
import { connect, select } from './journey.mjs'
import { pairs, run, sides, targets } from './plans.mjs'

export async function enlarge(page) {
  // A text stress test at fixed viewport size. Freeze each size first to avoid compounding.
  await page.evaluate(() => {
    const all = [...document.querySelectorAll('body, body *')].filter(e => e instanceof HTMLElement)
    const sizes = all.map(el => parseFloat(getComputedStyle(el).fontSize))
    all.forEach((el,i) => el.style.setProperty('font-size',sizes[i]*1.25+'px','important'))
  })
  await settle(page)
}

async function edge(page, end) {
  await page.evaluate(end => scrollTo({top:end ? document.documentElement.scrollHeight : 0,
    behavior:'instant'}), end)
  await settle(page)
  return page.evaluate(() => {
    const last = selector => [...document.querySelectorAll(selector)].at(-1)?.getBoundingClientRect().bottom
    const bar = document.querySelector('.export')
    const limit = bar && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight
    const pull = last('#drawers > li, #pulls > li')
    const drop = last('#benches > li, #drops > li')
    return {y:scrollY, limit, pull, drop}
  })
}

async function inspect(page, path, name, scan) {
  const top = await edge(page, false)
  const geometry = await layout(page)
  const groups = await textIntersections(page.locator('label:has(input[type=radio])'))
  const take = (which, fullPage=false) => page.screenshot({path:join(path,name+'-'+which+'.png'),fullPage})
  await take('top')
  await take('full',true)
  const end = await edge(page, true)
  await take('end')
  await edge(page, false)
  const result = {top,end,geometry,groups}
  if (scan) result.axe = await audit(page)
  return result
}

async function wrappers(page) {
  // Follow up on the two generic wrappers flagged by the scan.
  // Test only these wrappers, leaving every interactive name unchanged.
  const reports = []
  for (const selector of ['div.identity[aria-label]','div.shows[aria-label]']) {
    const element = page.locator(selector)
    if (!await element.count()) continue
    const [start] = await nameSamples(page,[selector])
    const bare = selector.split('[')[0]
    try {
      await element.evaluate(el => el.removeAttribute('aria-label'))
      const [next] = await nameSamples(page,[bare])
      assert.deepEqual(next.fragments,start.fragments)
      reports.push({start,next})
    } finally {
      await page.locator(bare).evaluate((el,name) => el.setAttribute('aria-label',name),start.ariaLabel)
    }
    assert.deepEqual(await nameSamples(page,[selector]),[start])
  }
  return reports
}

async function batch(selected) {
  assert.ok(selected.every(p => pairs.includes(p)))
  const dir = await mkdtemp(join(await outputFolder('work/0006'),'access-'))
  console.log(relative(process.cwd(),dir))
  const result = []
  await withBrowser('chromium',async browser => {
    for (const pair of selected) for (const side of sides) for (const size of screens) {
      const site = join(run,side,'out',pair)
      const id = [pair,side,size.width].join('-')
      const row = {id}
      result.push(row)
      try {
        await visit(browser,site,size,async (page,issues) => {
          const ui = await connect(page,pair)
          const {initial,one} = targets(pair)
          await ui.verify(initial)
          row.start = await inspect(page,dir,id+'-start',size.width !== 768)
          row.wrappers = await wrappers(page)
          await select(ui,one)
          row.use = await inspect(page,dir,id+'-use',size.width !== 768)
          if (size.width <= 390) {
            await enlarge(page)
            row.large = await inspect(page,dir,id+'-large',false)
          }
          assert.deepEqual(issues,[])
          console.log(id, row.use.axe?.violations.map(v => v.id) || 'layout')
        })
      } catch (error) {
        row.error = error.stack
        console.error(id,error.message.slice(0,170))
      }
    }
  })
  await writeFile(join(dir,'access.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  assert.ok(result.every(r => !r.error))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  await batch(args.length ? args : pairs)
}
