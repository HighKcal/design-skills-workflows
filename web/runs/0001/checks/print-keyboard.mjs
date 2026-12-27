import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens, settle, visit, withBrowser } from '../../../research/browser.mjs'
import { focusSample } from '../../../research/signals.mjs'
import { button } from './common.mjs'

const focused = locator => locator.evaluate(el => document.activeElement === el)
async function reach(page, target, key='Tab') {
  for (let i=0;i<32;i++) {
    if (await focused(target)) {
      await settle(page)
      return {tabs:i,...await focusSample(page)}
    }
    await page.keyboard.press(key)
  }
  throw Error('Could not reach '+target)
}

for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
  for (const side of ['before','after']) for (const viewport of [screens[0],screens[1],screens[3]]) {
    const dir = fileURLToPath(new URL('../'+side+'/out/print',import.meta.url))
    const focus={}
    await visit(browser,dir,viewport,async (page,issues)=>{
      const qty = page.getByRole('spinbutton',{name:'수량'}).or(page.getByRole('textbox',{name:'수량'}))
      const store = button(page,/^견적 보관|^보관 중|^보관 완료|^보관본 교체/)
      const recall = button(page,/불러오기/)
      const amount = page.locator('#amount')
      const saved = page.locator('#saved-total,#stored-total')
      const radio = name => page.getByRole('radio',{name:new RegExp('^'+name)})
      const key = value=>page.keyboard.press(value)
      const type = async value=>{
        assert.ok(await focused(qty))
        await key('Control+a')
        await page.keyboard.type(String(value))
      }
      for (const [start,match] of [['백색 면지','귀리 재생지'],['먹','군청'],['단면','양면']]) {
        await reach(page,radio(start))
        await key('ArrowRight')
        assert.ok(await radio(match).isChecked())
      }
      focus.quantity=await reach(page,qty)
      await type(55)
      assert.equal(await store.isDisabled(),true)
      assert.ok(await page.getByRole('alert').isVisible())
      await type(200)
      focus.store=await reach(page,store)
      await key('Enter')
      assert.equal(await saved.innerText(),'49,600원')
      await settle(page)
      focus.afterSave=await focusSample(page)
      await key('Tab')
      await settle(page)
      focus.next=await focusSample(page)
      focus.change=await reach(page,qty,'Shift+Tab')
      await type(500)
      assert.equal((await amount.innerText()).replace(/\s/g,''),'112,000원')
      focus.restore=await reach(page,recall)
      await key('Enter')
      await settle(page)
      assert.equal(await qty.inputValue(),'200')
      assert.equal((await amount.innerText()).replace(/\s/g,''),'49,600원')
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({side,engine,width:viewport.width,focus,restored:true}))
    })
  }
})
