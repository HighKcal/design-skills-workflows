// Record every keyboard stop. Screen readers, hit testing and focus paint have different evidence.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { settle } from '../../../research/browser.mjs'
import { nameSamples } from '../../../research/focus/names.mjs'
import { writeJSON } from './records.mjs'

function describe() {
  const el = document.activeElement
  if (!el || el === document.body) return { body: true }
  const label = el.labels?.[0] ?? el
  function style(e) {
    const s = getComputedStyle(e),
      r = e.getBoundingClientRect()
    return {
      box: [r.left, r.top, r.right, r.bottom],
      outline: [s.outlineColor, s.outlineWidth, s.outlineStyle, s.outlineOffset],
      shadow: s.boxShadow
    }
  }
  // Use a path, not text, to request the matching AX node. Repeated ids can exist.
  const path = []
  for (let n = el; n.parentElement; n = n.parentElement) {
    path.unshift(':nth-child(' + ([...n.parentElement.children].indexOf(n) + 1) + ')')
  }
  const css = 'html>' + path.join('>')
  const clips = []
  const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
  const inside = (x, y) => label.contains(document.elementFromPoint(Math.floor(x), Math.floor(y)))
  let visibleTokens = 0
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.data.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(t)
    for (const r of range.getClientRects()) {
      if (!r.width || !r.height) continue
      visibleTokens++
      const mid = (r.top + r.bottom) / 2
      const off = r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight
      const covered = ![r.left + 1, (r.left + r.right) / 2, r.right - 1].every((x) => inside(x, mid))
      if (off || covered)
        clips.push({ text: t.data.trim().slice(0, 90), off, covered, box: [r.left, r.top, r.right, r.bottom] })
    }
  }
  return {
    css,
    control: style(el),
    label: style(label),
    id: el.id,
    type: el.type,
    visible: el.matches(':focus-visible'),
    brief: label.innerText?.trim().replace(/\s+/gu, ' ').slice(0, 90),
    visibleTokens,
    clips
  }
}

export async function sample(page) {
  const target = await page.evaluate(describe)
  if (!target.body) {
    const [ax] = await nameSamples(page, [target.css])
    target.name = ax.name
    target.role = ax.role
    target.ignored = ax.ignored
    target.aria = await page.locator(target.css).ariaSnapshot()
  }
  return target
}

export async function focused(item) {
  return item.evaluate((el) => {
    const active = document.activeElement
    return (
      active === el ||
      el.contains(active) ||
      Array.from(active?.labels ?? []).some((label) => label === el || label.contains(el))
    )
  })
}

export function steps(page, dir) {
  const trail = []
  async function press(key, kind) {
    assert.match(key, /^(?:Tab|Shift\+Tab|Arrow(?:Left|Up|Down|Right)|Home|End|Enter|Space|Escape)$/)
    await page.keyboard.press(key)
    await settle(page)
    const target = await sample(page)
    const position = await page.evaluate(() => [scrollX, scrollY])
    const number = trail.length + 1
    const shot = String(number).padStart(3, '0') + '.png'
    await page.screenshot({ path: join(dir, shot), caret: 'hide' })
    const row = { number, kind, key, shot, position, target }
    trail.push(row)
    return row
  }
  async function tabTo(item, kind, key = 'Tab') {
    assert.equal(await item.count(), 1, 'one target for ' + kind)
    let bodies = 0
    for (let count = 0; count < 38; count++) {
      if (await focused(item)) return
      const current = await press(key, kind)
      if (current.target.body && ++bodies === 2) key = key === 'Tab' ? 'Shift+Tab' : 'Tab'
    }
    throw Error('check keyboard route to ' + kind)
  }
  return { press, tabTo, trail, finish: () => writeJSON(join(dir, 'stops.json'), trail) }
}
