// Reading elsewhere is also a valid action. A resize alone must not mean "return".
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'
import {visit,withBrowser,settle} from '../../../research/browser.mjs'
import {engines} from '../checks/facts.mjs'
import {connect} from '../checks/sites.mjs'
import {state} from '../checks/observe.mjs'
import {moves,reading} from './focus.mjs'
import {radio} from './radio.mjs'
import {workspace,sites} from './workspace.mjs'

export const methods = ['wheel','page','end','modified']
const windowSize = {width:390,height:320}

// Negative control on disposable copies only.
function always() {
  addEventListener('resize',()=>requestAnimationFrame(()=>{
    const current = document.activeElement
    if (current?.matches('input[type=radio]')) {
      current.closest('label').scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    }
  }))
}

export const trials = {follow:methods, always:methods, skip:['modified']}

export function condition(arm) {
  return (data,site)=>{
    radio('follow')(data,site)
    if (arm==='skip') {
      // Pilot order: ignore modified keydowns before checking for reading keys.
      const lines = data['main.js'].split('\n')
      const index = lines.findIndex(line=>line.includes("['PageUp','PageDown','Home','End',' ']"))
      assert.ok(index>0 && lines[index+1].includes('event.ctrlKey'))
      const [a,b] = lines.splice(index,2)
      lines.splice(index,0,b,a)
      data['main.js'] = lines.join('\n')
    }
    if (arm==='always') data['main.js'] += '\n;('+always.toString()+')()\n'
  }
}

async function leave(page, method, row) {
  const max = await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)
  const centre = (row.label[1]+row.label[3])/2 + row.scroll[1]
  const down = centre < (max+windowSize.height)/2
  let key = down ? 'End' : 'Home'
  if (method==='wheel') {
    await page.mouse.move(12,145)
    await page.mouse.wheel(0,down ? 3000 : -3000)
  } else if (method==='page') {
    key = down ? 'PageDown' : 'PageUp'
    for (let i=0;i<3;i++) {
      await page.keyboard.press(key)
      await wait(150)
    }
  } else {
    if (method==='modified') key = 'Control+'+key
    await page.keyboard.press(key)
  }
  await wait(350)
  return {down,key:method==='wheel' ? null : key,max}
}

async function trial(page,source,site,column,method) {
  const pair = site.slice(1)
  const ui = await connect(page,source,pair)
  const first = await moves(ui,column,ui.initial)
  await page.keyboard.press(first)
  await settle(page)
  const origin = await ui.read()
  assert.notEqual(origin[column],ui.initial[column])
  assert.equal(origin[1-column],ui.initial[1-column])
  const sample = async key => {
    await state(page,ui,pair,key)
    const active = await ui.control(column,key[column]).evaluate(el=>el===document.activeElement)
    return active ? {key,...await reading(page,ui,site,column,key)} : {key,focusLost:true}
  }
  const start = await sample(origin)
  assert.ok(!start.focusLost)
  const move = await leave(page,method,start)
  const away = await sample(origin)
  await page.setViewportSize({...windowSize,height:windowSize.height+1})
  await wait(120)
  const resized = await sample(origin)
  const result = {method,move,start,away,resized}
  if (away.focusLost || resized.focusLost) return result
  await page.keyboard.press('ArrowRight')
  await settle(page)
  const newKey = await ui.read()
  assert.notEqual(newKey[column],origin[column])
  assert.equal(newKey[1-column],origin[1-column])
  result.resumed = await sample(newKey)
  if (method==='wheel') {
    await ui.option(column,origin[column]).click()
    await state(page,ui,pair,origin)
    const clicked = await sample(origin)
    await page.mouse.move(2,2)
    result.pointer = {clicked,left:await sample(origin)}
  }
  return result
}

export async function run(engine,subset=sites) {
  assert.ok(engines.includes(engine))
  const {folder,make,finish} = await workspace('intent')
  const records=[]
  await withBrowser(engine,async browser=>{
    for (const site of subset) for (const arm of Object.keys(trials)) {
      const source = await make(site,arm,condition(arm))
      for (const column of [0,1]) for (const method of trials[arm]) {
        await visit(browser,source,windowSize,async (page,issues)=>{
          const row = await trial(page,source,site,column,method)
          assert.deepEqual(issues,[])
          records.push({site,arm,column,...row})
          console.log(site,arm,column,method,...[row.start,row.away,row.resized,row.resumed].map(
            r=>r?.scroll ? Math.round(r.scroll[1])+(r.text?'v':'-') : 'lost'))
        })
      }
    }
    await finish({engine,version:browser.version(),records})
  })
  return folder
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [engine,...subset]=process.argv.slice(2)
  await run(engine,subset.length ? subset : sites)
}
