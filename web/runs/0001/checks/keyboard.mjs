// Control the route to the same item. Never programmatically put focus on the target.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { focusSample } from '../../../research/signals.mjs'
import { button } from './common.mjs'

const focused = control => control.evaluate(el => document.activeElement === el)
async function byTab(page, control, key='Tab') {
  for (let count=0; count<45; count++) {
    if (await focused(control)) return
    await page.keyboard.press(key)
  }
  throw new Error('Keyboard could not reach ' + control.toString())
}

for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser => {
  for (const side of ['before','after']) for (const jump of [false,true]) {
    const folder=fileURLToPath(new URL('../'+side+'/out/cinema',import.meta.url))
    await visit(browser,folder,screens[1],async (page,issues)=>{
      const schedule=page.getByRole('region',{name:/상영표/})
      const saturday=button(schedule,/15\s*\(토\)/)
      const sand=button(schedule,'모래관')
      const open=button(schedule,/부표.*소개/).first()
      const toggle=button(schedule,/담기.*13:30|13:30.*담기/)
      const enter=async target=>{await byTab(page,target); await page.keyboard.press('Enter')}
      if (jump) await enter(page.getByRole('link',{name:'상영표',exact:true}))
      await enter(saturday)
      await enter(sand)
      await byTab(page,open)
      await settle(page)
      const initial=await focusSample(page)
      await page.keyboard.press('Enter')
      const dialog=page.getByRole('dialog')
      await dialog.waitFor()
      await page.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
      await settle(page)
      const returned=await focused(open)
      await page.keyboard.press('Tab')
      const adjacent=await focused(toggle)
      const next=await focusSample(page)
      await enter(toggle)
      const plan=button(page,/^내 일정\s*1/)
      await byTab(page,plan,'Shift+Tab')
      await page.keyboard.press('Enter')
      await dialog.waitFor()
      assert.match(await dialog.innerText(),/13:30/)
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({engine,side,jump,returned,adjacent,initial,next,saved:true}))
    })
  }
})
