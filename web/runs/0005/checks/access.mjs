// Exercise real inputs on fresh contexts. Keep technical signals separate from reader evidence.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { sources } from './sources.mjs'
import { setTimeout as wait } from 'node:timers/promises'
import { outputFolder, visit, withBrowser, screens, settle } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { visitFile } from '../../../research/local-file.mjs'
import { audit } from '../../../research/signals.mjs'
import { containsFocus } from '../../../research/focus/tab.mjs'
import { engines, goals, pairs } from './facts.mjs'
import { connect } from './sites.mjs'
import { photo, state, choose } from './observe.mjs'
import { keys, reach, names } from './keys.mjs'
import { revisit } from './restoration.mjs'
import { receive, validateReceipt } from './receipts.mjs'

const {root,labels,args:parameters} = sources(process.argv.slice(2))
const [engine,...args] = parameters
const selected = args.filter(arg => !arg.startsWith('--'))
assert.ok(engines.includes(engine))
if (!selected.length) selected.push(...pairs)
assert.ok(selected.every(p => pairs.includes(p)) && new Set(selected).size === selected.length)
const scratch = await mkdtemp(join(await outputFolder('work/0005'), 'access-'))
const tasks = ['keys','direct','return','change','default']
if (engine === 'chromium') tasks.push('touch','labels')
const only = args.filter(arg => arg.startsWith('--')).map(arg => arg.slice(2))
assert.ok(only.every(key => tasks.includes(key)))
const rows = []
console.log('Access',relative(process.cwd(),scratch))

async function route(browser,pair,side,mode,index) {
  const source = join(root,side,'out',pair)
  const viewport = screens[index]
  const width = viewport.width
  const out = await outputFolder(join(scratch,[pair,side,width,mode].join('-')))
  const report = { pair, side, width, mode }
  const target = goals(pair)
  let tracker
  const start = page => { tracker = watchDownloads(page) }
  const check = async (page, issues) => {
    if (!tracker) start(page)
    try {
      const ui = await connect(page,source,pair)
      report.initial = (await state(page,ui,pair,ui.initial)).geometry
      const capture = async (name, expected) => {
        const before = await state(page,ui,pair,expected)
        await photo(page,out,name)
        await state(page,ui,pair,expected)
        return { key:expected, geometry:before.geometry }
      }
      const receipt = async (key,action = () => ui.save.click()) => {
        const packet = await receive(tracker, action)
        await state(page,ui,pair,key)
        return validateReceipt(pair,key,packet)
      }
      if (mode === 'keys') {
        report.focus = await keys(page,ui,pair,out)
        report.file = await receipt(report.focus.expected, () => page.keyboard.press('Enter'))
      } else if (mode === 'labels') {
        report.controls = await names(page,ui,pair)
        report.first = await audit(page)
        await choose(page,ui,pair,target.handoff)
        report.selection = await audit(page)
      } else if (mode === 'return') {
        await choose(page,ui,pair,target.handoff)
        report.before = await capture('prior', target.handoff)
        await page.goto('about:blank')
        await page.goBack()
        report.returned = await revisit(page,ui,pair,tracker,out,'returned')
        await ui.option(0,report.returned.key[0]).click()
        report.repeated = await revisit(page,ui,pair,tracker,out,'reselected')
        for (const row of [report.returned, report.repeated]) {
          if (!row.agreement) console.log('DISAGREEMENT',row.key,row.matches,row.received.key)
        }
        await choose(page,ui,pair,target.flow)
        await choose(page,ui,pair,target.handoff)
        report.changed = await receipt(target.handoff)
      } else if (mode === 'change') {
        await choose(page,ui,pair,target.handoff)
        const focus = ui.control(0,target.handoff[0])
        await reach(focus)
        report.stops = []
        for (const current of [screens[3],screens[2],screens[index===1 ? 0 : 1],viewport]) {
          await page.setViewportSize(current)
          await settle(page)
          await wait(150)
          const key = await ui.read()
          const position = ui.option(0,target.handoff[0])
          const here = await position.boundingBox()
          report.stops.push({ width:current.width, focus:await containsFocus(focus), here,
            ...await capture('resize-'+current.width, key) })
          await photo(page,out,'window-'+current.width,false)
        }
        report.file = await receipt(await ui.read())
      } else {
        const touch = mode === 'touch'
        await choose(page,ui,pair,target.flow,touch)
        await choose(page,ui,pair,target.trial,touch)
        await choose(page,ui,pair,target.flow,touch)
        report.restore = await capture('flow',target.flow)
        await choose(page,ui,pair,target.handoff,touch)
        report.final = await capture('handoff',target.handoff)
        report.file = await receipt(target.handoff, touch ? () => ui.save.tap() : undefined)
      }
      assert.deepEqual(issues, [])
      rows.push(report)
    } catch (error) {
      await photo(page,out,'inspect').catch(()=>{})
      throw error
    } finally { tracker.close() }
  }
  const options = { acceptDownloads:true }
  if (mode === 'touch') Object.assign(options,{ hasTouch:true, isMobile:true })
  if (mode === 'default') options.reducedMotion = 'no-preference'
  if (mode === 'direct') await visitFile(browser,source,viewport,check,options)
  else await visit(browser,source,viewport,check,options,start)
}

await withBrowser(engine,async browser => {
  for (const pair of selected) for (const side of labels) for (const mode of tasks) {
    if (only.length && !only.includes(mode)) continue
    const widths = mode === 'touch' ? [1] : ['default','labels'].includes(mode) ? [0,1,2,3] : [0,1]
    for (const index of widths) {
      console.log(pair,side,mode,screens[index].width)
      await route(browser,pair,side,mode,index)
      await writeFile(join(scratch,'progress.json'),JSON.stringify(rows,null,2)+'\n')
    }
  }
  const report = {engine,version:browser.version(),selected,only,rows}
  await writeFile(join(scratch,'access.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
})
console.log(rows.length,'fresh contexts, return paths with discrepancies:',
  rows.filter(r => r.mode === 'return' && (!r.returned.agreement || !r.repeated.agreement)).length)
