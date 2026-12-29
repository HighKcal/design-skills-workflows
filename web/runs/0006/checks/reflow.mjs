// Repeat the change in width without the controlled initial scroll from keys.mjs.
// This is a layout diagnostic. "Outside" alone is not a verdict about a product.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { screens, settle } from '../../../research/browser.mjs'
import { arrive, focusInfo, move } from './keys.mjs'
import { probes } from './probe.mjs'

export async function reflow({page, ui, goals, capture, row}) {
  const key = goals.initial.slice()
  const group = 1
  const shot = async name => {
    await wait(250)
    await settle(page)
    const item = ui.control(group, key)
    const box = await focusInfo(item)
    const labels = await item.evaluate(el => {
      const label = el.labels?.[0] || el
      const walk = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
      const parts = []
      while (walk.nextNode()) {
        const node = walk.currentNode
        if (!node.textContent.trim()) continue
        const range = new Range()
        range.selectNodeContents(node)
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue
          const y = [rect.top,rect.bottom]
          parts.push({text:node.textContent.trim(), y,
            inside:rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth})
        }
      }
      return parts
    })
    await ui.verify(key)
    return {...box, labels, key:key.slice(), file:(await capture(name)).file}
  }
  row.route = await arrive(ui.control(group, key))
  if (row.path !== 'primary') {
    await move(ui,key,group,1)
    await move(ui,key,group,-1)
    if (row.path === 'wheel') {
      row.from = await page.evaluate(() => scrollY)
      await page.mouse.wheel(0,-10000)
    }
  }
  row.first = await shot('first')
  const other = screens[Number(row.width === screens[0].width)]
  assert.notEqual(other.width,row.width)
  await page.setViewportSize(other)
  row.resized = await shot('resized')
  row.key = await move(ui, key, group, 1)
  row.next = await shot('next')
  return [row.first,row.resized,row.next].map(s => s.inside)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await probes('reflow', reflow, process.argv.slice(2), ['primary','moved','wheel'])
  for (const name of ['first','resized','next']) console.log(name,rows.filter(r => r[name].inside).length,'of',rows.length)
}
