// Follow the caller from the saved list after removing the underlying showing.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { focusSample } from '../../../research/signals.mjs'
import { button } from './common.mjs'

const trials = [
  {time:'11:00',enter:false,repeat:false},
  {time:'13:30',enter:true,repeat:true}
]
for(const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
  for (const {time,enter,repeat} of trials) for (const side of ['before','after']) for(const keep of [false,true]) for(const viewport of [screens[0],screens[3]]) {
    const dir=fileURLToPath(new URL('../'+side+'/out/cinema',import.meta.url))
    await visit(browser,dir,viewport,async (page,issues)=>{
      const schedule=page.getByRole('region',{name:/상영표/})
      const dialog=page.getByRole('dialog').last()
      const at = verb=>new RegExp(verb+'.*'+time+'|'+time+'.*'+verb)
      const act=target=>enter?target.press('Enter'):target.click()
      await act(button(schedule,at('담기')))
      if (keep) await act(button(schedule,/담기.*15:00|15:00.*담기/))
      await act(button(page,keep?/^내 일정\s*2/:/^내 일정\s*1/))
      const opener=button(dialog,/작품 소개/).first()
      if (repeat) {
        await act(opener)
        await button(dialog,at('빼기')).waitFor()
        await page.keyboard.press('Escape')
        await opener.waitFor()
        await settle(page)
      }
      await act(opener)
      await act(button(dialog,at('빼기')))
      await page.keyboard.press('Escape')
      if (keep) await button(dialog,/빼기.*15:00|15:00.*빼기/).waitFor()
      else await button(dialog,'상영표 보기').waitFor()
      await settle(page)
      const returnTo=await focusSample(page)
      const remaining=await page.getByRole('dialog').count()
      const open=await page.getByRole('dialog').allInnerTexts()
      assert.equal(remaining,1)
      assert.equal(open.join('').includes('15:00'),keep)
      assert.ok(!open.join('').includes(time))
      await page.keyboard.press('Tab')
      const next=await focusSample(page)
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({engine,side,time,enter,repeat,width:viewport.width,keep,remaining,returnTo,next}))
    })
  }
})
