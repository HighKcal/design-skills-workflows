import { deepEqual, equal } from 'node:assert/strict'
import { resolve } from 'node:path'
import { withBrowser, visit, settle } from '../../browser.mjs'
import { watchDownloads } from '../../downloads.mjs'

const root = resolve("research/focus/restore/same")

for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine, async browser => {
  for (const source of ['query','state','hash']) for (const mode of ['show','radio','view','full']) {
    await visit(browser, root, {width:390,height:844}, async (page, problems) => {
      const downloads = watchDownloads(page)
      const trace = {}
      async function record(step) {
        await settle(page)
        const [dom, events, url, state] = await page.evaluate(() => [inspectChoice(),
          window.events.splice(0), location.pathname + location.search + location.hash, history.state])
        const target = ['start','back'].includes(step) ? 'A' : 'B'
        equal(url, {query:'/?pick=' + target, hash:'/#' + target, state:'/'}[source])
        deepEqual(state, source === 'state' ? {pick:target} : null)
        const files = await downloads.during(() => page.getByRole('button').click(), {quiet:75})
        deepEqual(files.map(f => f.name), ['pick.txt'])
        trace[step] = [dom + files[0].bytes.toString(), events, url, state]
      }
      await record('start')
      await page.getByLabel('B').check()
      await record('choose')
      await page.goBack()
      await record('back')
      await page.goForward()
      await record('forward')
      downloads.close()
      deepEqual(problems, [])
      console.log(JSON.stringify({engine,version:browser.version(),source,mode,...trace}))
      equal(trace.start[0], 'AAAA')
      equal(trace.choose[0], 'BBBB')
      equal(trace.forward[0], 'BBBB')
      equal(trace.back[0], {show:'ABBB',radio:'AABB',view:'AAAB',full:'AAAA'}[mode])
      const traversal = source === 'hash' ? ['popstate','hashchange'] : ['popstate']
      const types = step => trace[step][1].map(event => event[0])
      deepEqual(types('start'), ['pageshow'])
      deepEqual(types('choose'), source === 'hash' ? traversal : [])
      for (const step of ['back','forward']) deepEqual(types(step), traversal)
    }, {}, page => page.addInitScript(spec => { window.spec = spec }, {source,mode}))
  }
})
