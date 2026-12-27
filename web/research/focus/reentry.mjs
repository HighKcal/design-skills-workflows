import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { withBrowser } from '../browser.mjs'
import { tabRoute } from './tab.mjs'

export const fixture = '<!doctype html><button id="first">First</button><button id="next">Next</button>' +
  '<textarea id="note"></textarea><a id="one" href="#a">One</a><a id="two" href="#b">Two</a>'

export async function reentry(browser, width, edit, reverse) {
  const page = await browser.newPage({ viewport: { width, height: 844 } })
  try {
    await page.setContent(fixture)
    const note = page.locator('#note')
    assert.equal((await tabRoute(note, { limit: 3 })).reached, true)
    if (edit === 'type') await page.keyboard.type('A short draft')
    else if (edit === 'insert') await page.keyboard.insertText('A short draft')
    else assert.equal(edit, 'none')
    const path = await tabRoute(page.locator('#first'), { reverse, limit: 24 })
    return { width, edit, reverse, ...path }
  } finally { await page.close() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const engine of ['chromium', 'firefox', 'webkit']) await withBrowser(engine, async browser => {
    for (const width of [390, 1440]) for (const edit of ['none', 'type', 'insert'])
      for (const reverse of [false, true]) {
        const result = await reentry(browser, width, edit, reverse)
        console.log(JSON.stringify({ engine, version: browser.version(), ...result }))
      }
  })
}
