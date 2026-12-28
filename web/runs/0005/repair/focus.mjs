// Read the same active option in three ways: printed words, visible label and indicator.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {visit,settle,withBrowser} from '../../../research/browser.mjs'
import {digest} from '../checks/receipts.mjs'
import {engines} from '../checks/facts.mjs'
import {reach} from '../checks/keys.mjs'
import {connect} from '../checks/sites.mjs'
import {state} from '../checks/observe.mjs'
import {sites,workspace} from './workspace.mjs'
import {radio,variants} from './radio.mjs'

export function view(input,site) {
  if (input !== document.activeElement || !input.checked) throw Error('Expected active checked radio')
  const label = input.closest('label')
  const face = site==='ay1' ? label : input.nextElementSibling
  const style = getComputedStyle(face)
  const ink = style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3
  const bleed = ink ? parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset) : 0
  const box = r => [r.left,r.top,r.right,r.bottom]
  const free = r => Math.min(r.left,innerWidth-r.right,r.top,innerHeight-r.bottom)
  const seen = r => {
    const top = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    return !!top && label.contains(top)
  }
  const words = []
  const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim() || node.parentElement.closest('svg,.sr,.sr-only,[hidden]')) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const rect of range.getClientRects()) if (rect.width && rect.height) {
      words.push({text:node.data.trim(),box:box(rect),visible:free(rect)>=0 && seen(rect)})
    }
  }
  const r = label.getBoundingClientRect(), f = face.getBoundingClientRect()
  return {viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],
    extra:document.documentElement.scrollWidth-innerWidth,
    name:input.name,value:input.value,focusVisible:input.matches(':focus-visible'),
    label:box(r),face:box(f),kind:style.outlineStyle,width:style.outlineWidth,
    color:style.outlineColor,ink,bleed,words,
    text:words.length>0 && words.every(w=>w.visible),
    body:free(r)>=0 && seen(r),ring:ink && free(f)>=bleed}
}

export async function reading(page, ui, site, column, expected) {
  const checked = ui.control(column,expected[column])
  const v = await checked.evaluate(view,site)
  assert.ok(v.words.length && v.words.map(w=>w.text).join('').toLowerCase()
    .includes(String(expected[column]).toLowerCase()),JSON.stringify([site,column,expected,v]))
  assert.equal(v.extra,0)
  return v
}

export async function moves(ui, column, initial) {
  const current = ui.control(column, initial[column])
  const dir = await current.evaluate(el => {
    const set = [...document.querySelectorAll('input[type=radio]')].filter(i=>i.name===el.name)
    return set.indexOf(el)===0 ? 'ArrowRight' : 'ArrowLeft'
  })
  await reach(current)
  return dir
}

export const course = [[768,900],[320,640],[568,320],[1440,900]]

export async function resize(page, ui, site, column, capture) {
  const pair = site.slice(1)
  const first = await moves(ui,column,ui.initial)
  const input = async key => {
    await page.keyboard.press(key)
    await settle(page)
    return ui.read()
  }
  const origin = await input(first)
  assert.notEqual(origin[column], ui.initial[column])
  assert.equal(origin[1-column],ui.initial[1-column])
  let dest
  const states = []
  async function read(tag, expected) {
    await state(page,ui,pair,expected)
    const row = {tag,key:expected,...await reading(page,ui,site,column,expected)}
    await capture(row)
    states.push(row)
  }
  await read('start',origin)
  for (const [width,height] of course) {
    await page.setViewportSize({width,height})
    await read('resize',origin)
    const changed = await input('ArrowRight')
    assert.notEqual(changed[column],origin[column])
    assert.equal(changed[1-column],origin[1-column])
    dest ??= changed
    assert.deepEqual(changed,dest)
    await read('right',dest)
    assert.deepEqual(await input('ArrowLeft'),origin)
    await read('back',origin)
  }
  return states
}

export async function run(engine, subset=sites, arms=variants) {
  assert.ok(engines.includes(engine) && subset.length && arms.length)
  const {folder,make,finish} = await workspace('focus')
  await mkdir(join(folder,'shots'))
  const records = []
  await withBrowser(engine,async browser=>{
    for (const site of subset) for (const arm of arms) {
      const source = await make(site,arm,radio(arm))
      for (const column of [0,1]) {
        await visit(browser,source,{width:1440,height:900},async (page,issues) => {
          const ui = await connect(page,source,site.slice(1))
          const states = await resize(page,ui,site,column,async row=>{
            const [width] = row.viewport
            if (width===568 || !row.text || !row.body || (row.ink && !row.ring)) {
              const file = [site,arm,column,width,row.tag].join('-')+'.png'
              const shot = await page.screenshot({animations:'disabled',caret:'hide'})
              await writeFile(join(folder,'shots',file),shot,{flag:'wx'})
              row.file = file
              row.digest = digest(shot)
              assert.deepEqual((await reading(page,ui,site,column,row.key)).scroll,row.scroll)
            }
          })
          assert.deepEqual(issues,[])
          records.push({site,arm,column,states})
        })
      }
      console.log(site, arm,records.length)
    }
    await finish({engine,version:browser.version(),course,records})
  })
  return folder
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [engine,...subset]=process.argv.slice(2)
  await run(engine,subset.length ? subset : sites)
}
