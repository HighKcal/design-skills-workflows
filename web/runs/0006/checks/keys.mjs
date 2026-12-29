// First follow keys alone. In a different visit align scroll for a controlled visual check.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { screens, settle } from '../../../research/browser.mjs'
import { tabRoute, containsFocus } from '../../../research/focus/tab.mjs'
import { save } from './journey.mjs'
import { probes } from './probe.mjs'

export async function arrive(item) {
  const route = await tabRoute(item, {limit:24})
  assert.ok(route.reached, 'tab path ' + JSON.stringify(route))
  await settle(item.page())
  return route
}

export async function focusInfo(item) {
  assert.equal(await containsFocus(item), true)
  return item.evaluate(el => {
    const name = el.localName === 'select' ? el : el.labels?.[0] || el
    const box = name.getBoundingClientRect()
    return {focus:el.matches(':focus-visible'), label:name.innerText.trim().replace(/\s+/gu,' '),
      top:box.top, bottom:box.bottom, left:box.left, right:box.right, y:scrollY,
      inside:box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight}
  })
}

export async function move(ui, key, group, delta) {
  const i = ui.axes[group].indexOf(key[group]) + delta
  assert.ok(i >= 0 && i < ui.axes[group].length)
  const input = ui.combo?.[group] ? (delta > 0 ? 'ArrowDown' : 'ArrowUp')
    : (delta > 0 ? 'ArrowRight' : 'ArrowLeft')
  await ui.page.keyboard.press(input)
  await settle(ui.page)
  key[group] = ui.axes[group][i]
  await ui.verify(key)
  return input
}

export async function keys({page, ui, goals, capture, files, row}) {
  const key = goals.initial.slice()
  const inspect = async (group, what, by) => {
    const item = group === -1 ? ui.save : ui.control(group, key)
    await ui.verify(key)
    const data = await focusInfo(item)
    const {bytes, file} = await capture(what)
    row.steps.push({file, by, group, key:key.slice(), ...data})
    return bytes
  }
  row.steps = []
  row.names = []
  for (const [i,name] of ui.groupNames.entries()) {
    const role = ui.combo?.[i] ? 'combobox' : 'group'
    const group = page.getByRole(role, {name:new RegExp('^'+name.replace(/[?]/g,'\\?')+'$','i')})
    row.names.push(await group.ariaSnapshot())
  }
  row.names.push(await ui.save.ariaSnapshot())
  if (row.path === 'primary') {
    for (const i of [0,1]) {
      const route = await arrive(ui.control(i, key))
      await inspect(i, 'entry'+i, route)
      await inspect(i, 'next'+i, await move(ui, key, i, 1))
    }
    const path = await arrive(ui.save)
    await inspect(-1, 'save', path)
    const {receipt} = await save(ui, key, files, () => page.keyboard.press('Enter'))
    row.receipt = receipt
    return key.join(' ') + ' ' + receipt.name
  }
  // Match only the scroll offset. Do not fabricate two selection states or force focus.
  const shots = []
  await ui.control(0, key).evaluate(el => {
    const parent = el.localName === 'select' ? el : el.labels?.[0] || el
    parent.scrollIntoView({block:'center', behavior:'instant'})
  })
  await settle(page)
  const offset = await page.evaluate(() => scrollY)
  const idle = await page.evaluate(() => document.activeElement === document.body)
    ? await capture('idle') : null
  for (const i of [0,1]) {
    const item = ui.control(i, key)
    const steps = [await arrive(item)]
    for (const delta of [1,-1]) steps.push(await move(ui, key, i, delta))
    await page.evaluate(top => scrollTo({top, behavior:'instant'}), offset)
    await settle(page)
    assert.deepEqual(key, goals.initial)
    shots.push(await inspect(i, 'focus'+i, steps))
    // Show what the next input really changes from each screenshot.
    const by = await move(ui, key, i, 1)
    await inspect(i, 'proof'+i, by)
    await move(ui, key, i, -1)
  }
  const [a,,b] = row.steps
  row.aligned = a.inside && b.inside && a.y === b.y
  row.identical = shots[0].equals(shots[1])
  row.sameAsIdle = [a,b].map((step,i) => idle && step.y === offset && step.inside
    ? shots[i].equals(idle.bytes) : null)
  // A resize can leave a focused control offscreen. Test the next key as well.
  const size = screens[Number(row.width === screens[0].width)]
  await page.setViewportSize(size)
  await settle(page)
  await inspect(1, 'resize', size)
  await inspect(1, 'resize-next', await move(ui, key, 1, 1))
  return {aligned:row.aligned, identical:row.identical}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await probes('keys', keys, process.argv.slice(2), ['primary','aligned'])
  console.log(rows.length,'visits', rows.filter(r => r.receipt).length, 'receipts',
    rows.filter(r => r.aligned && r.identical).length, 'aligned and identical')
}
