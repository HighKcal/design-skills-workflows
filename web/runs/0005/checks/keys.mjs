import assert from 'node:assert/strict'
import { containsFocus, tabRoute } from '../../../research/focus/tab.mjs'
import { nameSamples } from '../../../research/focus/names.mjs'
import { settle } from '../../../research/browser.mjs'
import { choices } from './facts.mjs'
import { state, photo } from './observe.mjs'

async function cssPath(locator) {
  return locator.evaluate(node => {
    const chain = []
    while (node?.localName) {
      const i = Array.from(node.parentNode.children).indexOf(node)
      chain.unshift(node.localName + ':nth-child(' + (i+1) + ')')
      node = node.parentElement
    }
    return chain.join(' > ')
  })
}

export async function names(page,ui,pair) {
  const controls = []
  for (const [col, keys] of choices(pair).entries()) for (const key of keys) {
    const option = ui.option(col,key)
    const input = ui.control(col,key)
    controls.push({ key, text: await option.innerText(), path: await cssPath(input) })
  }
  controls.push({ key:'download', text:await ui.save.innerText(), path:await cssPath(ui.save) })
  const samples = await nameSamples(page,controls.map(x => x.path))
  return samples.map(({name,role,ignored},i) => {
    const { key, text } = controls[i]
    return { key, text, name, role, ignored }
  })
}

// The radio itself may be visually clipped. Measure the associated label too.
// Keep the evidence even when a focused label has no visible overlap with the window.
async function frame(locator) {
  return locator.evaluate(el => {
    const r = el.getBoundingClientRect()
    const visible = Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0))
    const extent = Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))
    const x = (r.left+r.right)/2, y = (r.top+r.bottom)/2
    const top = document.elementFromPoint(x,y)
    const active = document.activeElement
    return { focusVisible:active.matches(':focus-visible'), tag:active.localName,
      centre: !!top && el.contains(top), area: Math.round(visible*extent),
      box: [r.x,r.y,r.width,r.height].map(Math.round) }
  })
}

export async function reach(input, start='Tab') {
  const path = await tabRoute(input,{start,limit:42})
  assert.ok(path.reached, 'No keyboard route ' + JSON.stringify(path.steps.slice(-7)))
  await settle(input.page())
  assert.ok(await containsFocus(input))
  return {steps:path.steps.length, turn:path.turn}
}

export async function keys(page, ui, pair, folder) {
  const events = []
  let expected = await ui.read()
  for (const [i, options] of choices(pair).entries()) {
    const value = expected[i]
    const old = ui.control(i,value)
    const radio = await old.evaluate(el => el.matches('input[type=radio],[role=radio]'))
    let next = options[(options.indexOf(value)+1)%options.length]
    const path = await reach(radio ? old : ui.control(i,next))
    const entry = await frame(ui.option(i,radio ? value : next))
    await photo(page,folder,'entry-' + i,false)
    if (radio) {
      const order = await Promise.all(options.map(async key => ({key, index:
        await ui.control(i,key).evaluate(el => Array.from(document.querySelectorAll('input[type=radio],[role=radio]')).indexOf(el))
      })))
      assert.ok(order.every(e => e.index >= 0))
      order.sort((a,b) => a.index - b.index)
      const index = order.findIndex(e => e.key === value)
      assert.ok(index >= 0 && order.length >= 2)
      const step = index === order.length - 1 ? -1 : 1
      next = order[index+step].key
      path.action = step === 1 ? 'ArrowRight' : 'ArrowLeft'
      await page.keyboard.press(path.action)
      await settle(page)
    } else await page.keyboard.press('Space')
    expected = expected.with(i,next)
    await state(page,ui,pair,expected)
    const input = ui.control(i,next)
    const hasFocus = await containsFocus(input)
    const visible = await frame(ui.option(i,next))
    events.push({ ...path, value, next, hasFocus, entry, visible, tree:await input.ariaSnapshot() })
    await photo(page,folder,'focus-' + i,false)
  }
  const path = await reach(ui.save)
  events.push({ ...path, visible:await frame(ui.save), tree:await ui.save.ariaSnapshot() })
  await photo(page,folder,'focus-save',false)
  return {expected,events}
}
