// Two Tab routes produce identical selections. Which one will Right change?
import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {settle,withBrowser,visit,screens} from '../../../research/browser.mjs'
import {engines,kind} from '../checks/facts.mjs'
import {state} from '../checks/observe.mjs'
import {reach} from '../checks/keys.mjs'
import {connect} from '../checks/sites.mjs'
import {groupPath} from '../checks/targets.mjs'
import {digest} from '../checks/receipts.mjs'
import {workspace,sites} from './workspace.mjs'
import {radio} from './radio.mjs'
import {reading} from './focus.mjs'
import {bands,colors} from './ink.mjs'

const screen = page => page.screenshot({animations:'disabled',caret:'hide'})

// An outline property alone is insufficient. Toggle just its ink, preserving size.
// Keep full-viewport stability separate from each side. A selected swatch may use
// the outline property, so we only probe the known Tab-width focus declaration.
async function paint(page, site, normal, observation, folder, column) {
  const face = await page.evaluateHandle(isLabel => {
    const active = document.activeElement
    return isLabel ? active.parentElement : active.nextElementSibling
  },site==='ay1')
  try {
    const previous = await face.evaluate(node=>node.getAttribute('style'))
    let hidden
    try {
      await face.evaluate(el=>{
        el.setAttribute('style',(el.getAttribute('style')??'')+';outline-color:transparent!important')
        if (getComputedStyle(el).outlineColor!=='rgba(0, 0, 0, 0)') throw Error('Outline stayed visible')
      })
      await settle(page)
      hidden = await screen(page)
    } finally {
      await face.evaluate((node,s)=>{
        if (s===null) node.removeAttribute('style')
        else node.setAttribute('style',s)
      },previous)
    }
    await settle(page)
    const restored = await screen(page)
    const {viewport,face:rect,bleed,color} = observation
    const regions = bands(rect,bleed,...viewport)
    const sources = [normal,hidden,restored].map(bytes=>bytes.toString('base64'))
    const sides = await page.evaluate(colors,{regions,sources,viewport,color})
    await writeFile(join(folder,column+'-hidden.png'),hidden,{flag:'wx'})
    await writeFile(join(folder,column+'-restored.png'),restored,{flag:'wx'})
    return {sides,hidden:digest(hidden),restored:digest(restored)}
  } finally {
    await face.dispose()
  }
}

async function runPath(page,site,column,folder,source) {
  const pair = site.slice(1)
  const ui = await connect(page,source,pair)
  if (kind(pair)==='y') {
    await reach(ui.control(1,'right'))
    await page.keyboard.press('ArrowLeft')
    await state(page,ui,pair,ui.initial.with(1,'left'))
    await page.keyboard.press('Tab')
  }
  const shots = {}
  const path = await groupPath(page,pair,ui,column,async tag=>{
    await wait(240)
    const key = await ui.read()
    const observation = await reading(page,ui,site,column,key)
    const bytes = await screen(page)
    const probe = tag==='back' && observation.ink ? await paint(page,site,bytes,observation,folder,column) : null
    const file = column+'-'+tag+'.png'
    await writeFile(join(folder,file),bytes,{flag:'wx'})
    assert.deepEqual(await reading(page,ui,site,column,key),observation)
    shots[tag]={...observation,probe,file,digest:digest(bytes)}
  })
  return {column,path,shots,tabMatch:shots.entry.digest===shots.back.digest}
}

const [engine,...ids]=process.argv.slice(2)
assert.ok(engines.includes(engine))
const {make,folder,finish} = await workspace('targets')
const records=[]
await withBrowser(engine,async browser=>{
  for (const site of ids.length ? ids : sites) for (const arm of ['original','follow']) {
    const source = await make(site,arm,radio(arm))
    for (const viewport of screens.slice(0,2)) {
      const {width} = viewport
      const name = [site,arm,width].join('-')
      const dest = join(folder,name)
      await mkdir(dest)
      const paths = []
      for (const column of [0,1]) await visit(browser,source,viewport,async (page,issues)=>{
        paths.push(await runPath(page,site,column,dest,source))
        assert.deepEqual(issues,[])
      })
      const [a,b] = paths
      assert.deepEqual(a.path.back.key,b.path.back.key)
      assert.notDeepEqual(a.path.next.key,b.path.next.key)
      const same = a.shots.back.digest===b.shots.back.digest
      records.push({site,arm,width,name,paths,same})
      console.log(name,'same image',same,'Tab match',...paths.map(p=>p.tabMatch))
    }
  }
  await finish({engine,version:browser.version(),records})
})
