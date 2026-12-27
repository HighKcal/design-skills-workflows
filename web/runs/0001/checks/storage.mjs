// Isolated failure injection on this synthetic local site. Never touches a real profile.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { button } from './common.mjs'

for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
  for(const side of ['before','after']) for(const quota of [false,true]) {
    const dir=fileURLToPath(new URL('../'+side+'/out/cinema',import.meta.url))
    await visit(browser,dir,screens[1],async (page,issues)=>{
      if (quota) await page.evaluate(()=>{
        Storage.prototype.setItem=()=>{ throw new DOMException('Simulated storage limit','QuotaExceededError') }
      })
      const schedule=page.getByRole('region',{name:/상영표/})
      const dialog=page.getByRole('dialog')
      await button(schedule,/해류의 집.*소개/).first().click()
      await button(dialog,/11:00.*담기|담기.*11:00/).click()
      await settle(page)
      const messages=await dialog.getByRole('status').allTextContents()
      const noticeOutside=await page.locator('header').innerText()
      await page.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
      await button(page,/^내 일정\s*1/).click()
      const terms=(await dialog.innerText()).split('\n').filter(line=>/저장|유지/.test(line))
      await page.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
      await settle(page)
      await page.reload()
      await settle(page)
      const persisted=await button(page,/^내 일정\s*1/).count()===1
      assert.equal(persisted,!quota)
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({engine,side,quota,messages,warningInHeader:/저장 공간/.test(noticeOutside),terms,persisted}))
    })
  }
})
