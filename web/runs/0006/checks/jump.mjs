// Optional in-page links in the paper brief. Measure which node disappears.
// The browser may place the OS focus elsewhere while activeElement reports body.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {screens, settle} from '../../../research/browser.mjs'
import {arrive, move} from './keys.mjs'
import {probes} from './probe.mjs'

export async function jump({page,ui,goals,row,capture,files}) {
  const links = page.locator('a[href^="#"]:visible')
  row.links = await links.allInnerTexts()
  if (!row.links.length) return 'no visible jump links'
  assert.equal(row.links.length,2)
  const key = goals.initial.slice()
  const press = async name => {
    await page.keyboard.press(name)
    await settle(page)
    await ui.verify(key)
  }
  const inspect = async step => {
    await settle(page)
    await ui.verify(key)
    const item = await page.evaluate(() => {
      const el = document.activeElement
      return {tag:el.localName, id:el.id, to:el.getAttribute('href'),
        value:el.value, css:el.matches(':focus-visible'), scroll:scrollY,
        inDocument:document.hasFocus(),hash:location.hash}
    })
    row[step] = {...item, file:(await capture(step)).file}
    return item.tag
  }
  row.route = []
  for (const group of [0,1]) {
    row.route.push(await arrive(ui.control(group,key)), await move(ui,key,group,1))
  }
  row.route.push(await arrive(links.first()))
  if (row.path==='back') {
    await press('Enter')
    await inspect('heading')
    row.route.push(await arrive(links.last()))
  }
  assert.equal(await inspect('initial'),'a')
  await page.setViewportSize(screens[0])
  await inspect('wide')
  row.remaining = await links.allInnerTexts()
  const next = []
  for (let n=0; n<3; n++) {
    await press('Tab')
    next.push(await inspect('next'+n))
  }
  // Check the route back to the primary action, including the document boundary.
  row.recover = await arrive(ui.save)
  await inspect('again')
  assert.equal((await files.during(async()=>{}, {timeout:0})).length,0)
  return [row.initial.to, row.wide.tag, next, row.recover.steps.length]
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows = await probes('jump',jump,['y1','y2'],['out','back'])
  assert.ok(rows.some(r=>r.recover), 'no jump links exercised')
  console.log(rows.length,'visits',rows.filter(r=>r.recover).length,'links followed to resize')
}
