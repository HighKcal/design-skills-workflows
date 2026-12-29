// The same gestures are used on both sides and in the re-rendered pairs.
import assert from 'node:assert/strict'
import { isDeepStrictEqual as equal } from 'node:util'
import { settle } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { conditions, expected, series } from './plans.mjs'
import { festival } from './festival.mjs'
import { paper } from './paper.mjs'
import { tickets } from './tickets.mjs'

const sites = {x1:festival, y1:paper, x2:tickets, y2:paper}

export async function connect(page, pair) {
  assert.ok(Object.hasOwn(sites, pair))
  const ui = await sites[pair](page, pair)
  const axes = conditions(pair)
  const controls = axes.map((vs, group) => vs.map(value => ui.radio(group, value)))
  const checked = async () => Promise.all(controls.map(async (items, group) => {
    const box = ui.combo?.[group]
    if (box) {
      const names = await box.evaluate(el => [...el.selectedOptions].map(o => o.text.trim()))
      assert.equal(names.length, 1)
      assert.ok(axes[group].includes(names[0]))
      return names[0]
    }
    const indexes = await Promise.all(items.map(item => item.isChecked()))
    assert.equal(indexes.filter(Boolean).length, 1, 'one choice per group')
    return axes[group][indexes.indexOf(true)]
  }))
  const control = (i, key) => ui.combo?.[i] ?? controls[i][axes[i].indexOf(key[i])]
  const samples = series(pair).map(key => ({key, panel:ui.panelFacts(expected(pair, key))}))
  const describe = async () => {
    const key = await checked()
    const panel = await ui.panel()
    return {key, panel, matches:samples.filter(r => equal(r.panel, panel)).map(r => r.key)}
  }
  const verify = async key => {
    const seen = await describe()
    assert.deepEqual(seen.key, key, 'displayed selection')
    assert.deepEqual(seen.panel, ui.panelFacts(expected(pair, key)), 'contents of plan')
    assert.deepEqual(seen.matches, [key], 'identify the plan uniquely')
    return seen
  }
  return {...ui, pair, page, axes, checked, control, describe, verify}
}

// Move only when necessary. Act on the visible label even when the radio is visually hidden.
function point(el, scroll) {
  const label = el.localName === 'select' ? el : el.labels?.[0] || el
  const inside = r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
  if (scroll && !inside(label.getBoundingClientRect())) {
    label.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'})
    // The document may stop just under a pixel short. Bring the whole box in,
    // then check it again. Keep the original control and viewport sizes.
    const rect = label.getBoundingClientRect()
    const dy = rect.top < 0 ? Math.floor(rect.top) : Math.max(0, Math.ceil(rect.bottom - innerHeight))
    if (Math.abs(dy) === 1) window.scrollBy({top:dy, behavior:'instant'})
  }
  const r = label.getBoundingClientRect()
  const x = Math.floor(r.x + r.width/2), y = Math.floor(r.y + r.height/2)
  const hit = document.elementFromPoint(x, y)
  return {x, y, top:r.top, below:r.bottom-innerHeight, visible:inside(r), hit:!!hit && (label.contains(hit) || el.contains(hit)), scroll:scrollY}
}

export async function expose(item) {
  const page = item.page()
  await item.evaluate(point, true)
  await settle(page)
  return visiblePoint(item)
}

export async function visiblePoint(item) {
  const aim = await item.evaluate(point, false)
  assert.ok(aim.visible && aim.hit, 'check visible button and centre ' + JSON.stringify(aim))
  return aim
}

export async function activate(item, touch = false) {
  const page = item.page()
  const {x, y} = await expose(item)
  if (touch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await settle(page)
  return [x, y]
}

export async function choose(ui, i, key, touch = false) {
  const xy = await activate(ui.control(i, key), touch)
  if (!ui.combo?.[i]) return {xy}
  const index = ui.axes[i].indexOf(key[i])
  assert.ok(index >= 0)
  const keys = index === ui.axes[i].length - 1 ? ['End'] : ['Home', ...Array(index).fill('ArrowDown')]
  keys.push('Enter')
  for (const k of keys) await ui.page.keyboard.press(k)
  await settle(ui.page)
  return {xy, keys}
}

export async function select(ui, goal, {order = [0,1], repeat = false, touch = false} = {}) {
  const key = await ui.checked()
  const actions = []
  for (const i of order) {
    if (!repeat && key[i] === goal[i]) continue
    key[i] = goal[i]
    actions.push({group:i, value:key[i], ...await choose(ui, i, key, touch)})
    await ui.verify(key)
  }
  assert.deepEqual(key, goal)
  await ui.verify(goal)
  return actions
}

export function lines(bytes) {
  const txt = new TextDecoder('utf-8', {fatal:true}).decode(bytes)
  return txt.normalize('NFC').split(/\r\n?|\n/).map(s => s.trim().replace(/\s+/gu, ' ')).filter(Boolean)
}

export function verifyFile(ui, key, packet) {
  assert.match(packet.name, /\.txt$/i)
  assert.deepEqual(lines(packet.bytes), ui.fileFacts(expected(ui.pair, key)))
  return {name:packet.name, sha256:digest(packet.bytes), bytes:packet.bytes.length}
}

export async function save(ui, key, files, action = () => activate(ui.save)) {
  await ui.verify(key)
  const packets = await files.during(action)
  assert.equal(packets.length, 1, 'one actual file')
  const receipt = verifyFile(ui, key, packets[0])
  await ui.verify(key)
  return {receipt, bytes:packets[0].bytes}
}
