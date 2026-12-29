// Independent diagnostic for the festival pages where axe could not resolve backgrounds.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder, screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { inspectBackground } from '../../../research/identity/backdrop.mjs'
import { enlarge } from './access.mjs'
import { inspectStrokes } from '../../../research/identity/strokes.mjs'
import { connect, select } from './journey.mjs'
import { run, sides, targets } from './plans.mjs'

async function visibleText(page) {
  return page.evaluate(() => {
    const parts = []
    for (const el of document.querySelectorAll('body *')) {
      if (!(el instanceof HTMLElement) || !el.getClientRects().length || el.closest('svg,script,style')) continue
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
      const size = el.getBoundingClientRect()
      if (size.width <= 2 || size.height <= 2 || getComputedStyle(el).visibility !== 'visible') continue
      let node = el
      const path = []
      while (node !== document.body) {
        const position = Array.from(node.parentNode.children).indexOf(node)+1
        path.unshift(node.localName+':nth-child('+position+')')
        node = node.parentNode
      }
      parts.push('body>'+path.join('>'))
    }
    return parts
  })
}

// An in-memory counterfactual only. Remove sky speckles, keeping type and layout.
const lights = '.sky .stars,#sky .pinpricks,#stars,#landscape :is(.sky-wide,.sky-small)>g:first-of-type'
async function investigate(page,selector,path) {
  const {report,first} = await inspectStrokes(page,selector)
  const captures = [first.before,first.masks.blank]
  assert.ok(await page.locator(lights).count())
  const style=await page.addStyleTag({content:lights+'{visibility:hidden!important}'})
  try {
    const off=await inspectStrokes(page,selector)
    assert.deepEqual(off.first.masks.targets,first.masks.targets)
    captures.push(off.first.before,off.first.masks.blank)
    for (const [i,buf] of captures.entries()) await writeFile(path+'-'+i+'.png',buf,{flag:'wx'})
    return {report,off:off.report}
  } finally {
    await style.evaluate(el=>el.remove())
    await settle(page)
  }
}

async function testLayer(page,selector,css,path) {
  const rows=[]
  for (const remove of [false,true]) {
    const style=remove?await page.addStyleTag({content:css}):null
    try {
      const {report,first}=await inspectStrokes(page,selector)
      await writeFile(path+'-'+Number(remove)+'.png',first.before,{flag:'wx'})
      rows.push({selector,remove,css,report,range:first.masks.targets[0]})
    } finally {
      if(style)await style.evaluate(el=>el.remove())
      await settle(page)
    }
  }
  assert.deepEqual(rows[0].range,rows[1].range)
  return rows
}

const dir = await mkdtemp(join(await outputFolder('work/0006'), 'ink-'))
console.log(relative(process.cwd(),dir))
const results = []
await withBrowser('chromium',async browser => {
  for (const pair of ['x1','x2']) for (const side of sides) for (const size of screens) {
    const source = join(run,side,'out',pair)
    const id = [pair,side,size.width].join('-')
    await visit(browser,source,size,async (page,errors) => {
      const ui = await connect(page,pair)
      const goal = targets(pair).one
      await select(ui,goal)
      await page.mouse.move(1,1)
      await page.evaluate(() => scrollTo({top:0,behavior:'instant'}))
      await settle(page)
      const {rows,stable,before} = await inspectBackground(page,await visibleText(page))
      await writeFile(join(dir,id+'.png'),before,{flag:'wx'})
      await ui.verify(goal)
      const text = rows.map(({glyphs,...data}) => {
        const weak = glyphs.map(g => g.weakest).filter(Boolean).sort((a,b) => a.ratio-b.ratio)[0]
        return {...data,weak}
      })
      const suspect = text.filter(row=>row.weak && row.weak.ratio<4.5)
      const details = []
      for (const [i,row] of suspect.entries()) {
        const sample=await investigate(page,row.selector,join(dir,id+'-'+i))
        assert.equal(sample.report.label,row.label)
        details.push(sample)
      }
      await ui.verify(goal)
      assert.deepEqual(errors,[])
      console.log(id,stable,text.length,text.filter(t => t.minimum === null).length,'unresolved,',
        details.length,'inspected twice',details.filter(d=>d.report.local!==null).length,'local estimates')
      const overlap=[]
      if (await page.locator('.night .story').count()) {
        // Examine two specific layout signals beyond the broad pass.
        if(size.width===320) {
          await enlarge(page)
          overlap.push(...await testLayer(page,'.wish','.moon{visibility:hidden!important}',join(dir,id+'-moon')))
        }
        if(size.width===768) {
          overlap.push(...await testLayer(page,'.story','.night::after{visibility:hidden!important}',join(dir,id+'-grain')))
        }
      }
      assert.deepEqual(errors,[])
      results.push({id,stable,text,details,overlap})
      await writeFile(join(dir,id+'.json'),JSON.stringify(results.at(-1),null,2)+'\n',{flag:'wx'})
    })
  }
})
await writeFile(join(dir,'ink.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'})
