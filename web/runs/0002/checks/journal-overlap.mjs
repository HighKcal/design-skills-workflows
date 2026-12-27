// Follow-up on an observed collision. A detected intersection prompts a visual check.
import assert from 'node:assert/strict'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { textIntersections } from '../../../research/text-intersection.mjs'
import { file,identifiers } from './common.mjs'
import { ids,large,menu,opener,panel } from './journal-data.mjs'

for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  for(const id of identifiers('journal'))for(const side of ['before','after'])for(const viewport of screens){
    await visit(browser,file(id,side),viewport,async(page,issues)=>{
      for(const enlarged of [false,true]){
        if(enlarged)await large(page).click()
        await menu(page).click()
        for(const target of ids){
          await opener(page,target).click()
          const popup=panel(page)
          await popup.waitFor()
          await settle(page)
          const labels=popup.locator('#preview-title, #preview-intro, dt, dd')
          const result=await textIntersections(labels)
          assert.equal(result.blocks,8)
          assert.equal(result.withText,8)
          console.log(JSON.stringify({engine,id,side,width:viewport.width,enlarged,target,pairs:result.pairs}))
          await page.keyboard.press('Escape')
          await popup.waitFor({state:'hidden'})
          await settle(page)
        }
      }
      assert.deepEqual(issues,[])
    })
  }
})
