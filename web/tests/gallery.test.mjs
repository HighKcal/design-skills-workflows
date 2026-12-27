import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { realpath,stat } from 'node:fs/promises'
import { screens,settle,withBrowser } from '../research/browser.mjs'
import { layout } from '../research/signals.mjs'

const web=fileURLToPath(new URL('../',import.meta.url))
const gallery=new URL('../gallery/index.html',import.meta.url)
async function checkLinks(page) {
  for(const href of await page.locator('a[href]').evaluateAll(links=>links.map(a=>a.href))){
    const filename=fileURLToPath(new URL(href))
    assert.ok(filename.startsWith(web),href)
    assert.equal(await realpath(filename),filename)
    assert.ok((await stat(filename)).isFile())
  }
}

for(const engine of ['chromium','firefox','webkit'])test(engine+' gallery, previews and original launches',async()=>{
  await withBrowser(engine,async browser=>{
    for(const viewport of screens){
      const context=await browser.newContext({viewport,reducedMotion:'reduce',locale:'ko-KR'})
      const faults=[]
      try {
        const page=await context.newPage()
        page.setDefaultTimeout(5000)
        page.on('pageerror',error=>faults.push(error.message))
        page.on('request',request=>{
          if(!/^(?:file|data|about):/.test(request.url())) faults.push(request.url())
        })
        await page.goto(gallery.href)
        const method=page.locator('#about')
        await method.press('Enter')
        await page.getByRole('dialog').waitFor()
        await page.keyboard.press('Escape')
        assert.ok(await method.evaluate(node=>node===document.activeElement))
        const rows=await page.locator('#cases button').all()
        assert.ok(rows.length>=2)
        for (const row of rows) {
          await row.click()
          assert.equal(await row.getAttribute('aria-pressed'),'true')
          for(const button of await page.locator('#editions button').all()){
            await button.click()
            assert.equal(await button.getAttribute('aria-pressed'),'true')
            const address=await page.locator('#open').evaluate(link=>link.href)
            await checkLinks(page)
            assert.ok(page.frames().some(f=>f.parentFrame()&&f.url()===address) ||
              await page.waitForEvent('framenavigated',{predicate:f=>f.url()===address,timeout:4000}))
            const preview=page.frames().find(f=>f.url()===address)
            await preview.locator('body').waitFor({state:'attached'})
            for(const [device,w,h] of [['desktop',1440,900],['mobile',390,844]]){
              await page.locator('#'+device).click()
              await settle(page)
              assert.deepEqual(await preview.evaluate(()=>[innerWidth,innerHeight]),[w,h])
              assert.equal((await layout(page)).overflow,0)
              assert.equal(await page.locator('#devices button[aria-pressed=true]').count(),1)
              const frame=await page.locator('iframe').boundingBox()
              assert.ok(frame.width>220 && frame.x+frame.width<=viewport.width)
            }
          }
        }
        const open=page.waitForEvent('popup')
        await page.locator('#open').click()
        const real=await open
        await real.waitForLoadState()
        assert.equal(real.url(),await page.locator('#open').evaluate(link=>link.href))
        assert.ok(await real.title())
        await real.close()
        assert.deepEqual(faults,[])
      } finally { await context.close() }
    }
  })
})
