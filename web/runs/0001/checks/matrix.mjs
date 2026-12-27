// Check every legal quote through the UI. No site function is imported or invoked.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens, visit, withBrowser } from '../../../research/browser.mjs'
import { inks, papers, sides, total } from './price.mjs'

for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine, async browser => {
  for (const side of ['before','after']) {
    const dir = fileURLToPath(new URL('../'+side+'/out/print',import.meta.url))
    await visit(browser,dir,screens[0],async (page,issues) => {
      const qty = page.getByRole('spinbutton',{name:'수량'}).or(page.getByRole('textbox',{name:'수량'}))
      const amount = page.locator('#amount')
      async function select(name) {
        const radio = page.getByRole('radio',{name:new RegExp('^'+name)})
        await radio.locator('..').click()
        assert.equal(await radio.isChecked(),true)
      }
      let checked=0
      for (const paper of papers) for (const ink of inks) for (const face of sides) {
        for (const name of [paper,ink,face]) await select(name)
        for (let n=50; n<=500; n+=10) {
          await qty.fill(String(n))
          const expected = total(paper,ink,face,n).toLocaleString('ko-KR') + '원'
          assert.equal((await amount.innerText()).replace(/\s/g,''),expected,
            [engine,side,paper,ink,face,n].join(' '))
          checked++
        }
      }
      assert.equal(checked,552)
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({side,engine,checked}))
    })
  }
})
