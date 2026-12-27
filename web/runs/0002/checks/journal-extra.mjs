// Supplemental, not a point system. Compare the same records via available controls.
// Collect the computed arrow colors that automated contrast checks left unresolved.
import assert from 'node:assert/strict'
import { visit,withBrowser,screens,settle } from '../../../research/browser.mjs'
import { btn,file,identifiers } from './common.mjs'
import { menu,large,opener,panel,verifyDetail,originals,selected,reader } from './journal-data.mjs'

const library=await originals()
async function arrows(page){
  return page.locator('.jump span[aria-hidden=true],dialog[open] span[aria-hidden=true]').evaluateAll(nodes=>
    nodes.filter(n=>n.innerText.trim() && n.getClientRects().length).map(node=>{
      const front=getComputedStyle(node).color
      let back=null
      for(let ancestor=node;ancestor;ancestor=ancestor.parentElement){
        const css=getComputedStyle(ancestor)
        if(css.opacity!=='1'||css.filter!=='none'||css.mixBlendMode!=='normal'||css.backgroundImage!=='none'){
          back='inspect in context'
          break
        }
        if(!back && css.backgroundColor!=='rgba(0, 0, 0, 0)')back=css.backgroundColor
      }
      return {text:node.innerText.trim(),front,back}
    }))
}
let failures=0
for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  for(const id of identifiers('journal'))for(const side of ['before','after'])for(const viewport of screens){
    const row={engine,id,side,width:viewport.width}
    try{
      await visit(browser,file(id,side),viewport,async(page,issues)=>{
        await large(page).click()
        await menu(page).click()
        await page.waitForURL('**/#index-037')
        await opener(page,'034').click()
        await verifyDetail(page,library['034'])
        row.arrows=await arrows(page)
        const next=btn(panel(page),/다음/)
        row.direct=await next.count()===1
        for(const target of ['033','032']){
          if(row.direct)await next.click()
          else {
            await page.keyboard.press('Escape')
            await panel(page).waitFor({state:'hidden'})
            await opener(page,target).click()
          }
          await verifyDetail(page,library[target])
          assert.equal(await selected(page),'#read-037')
          assert.equal(await reader(page).getAttribute('href'),'#read-'+target)
        }
        await reader(page).click()
        await page.waitForURL('**/#read-032')
        await panel(page).waitFor({state:'hidden'})
        assert.equal(await selected(page),'#read-032')
        await page.goBack()
        await settle(page)
        row.back=new URL(page.url()).hash
        row.preview=await panel(page).isVisible()
        if(row.preview){
          await page.keyboard.press('Escape')
          await panel(page).waitFor({state:'hidden'})
        }
        await settle(page)
        row.focus=await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')||document.activeElement?.localName)
        assert.equal(await selected(page),'#read-037')
        assert.equal(await large(page).getAttribute('aria-pressed'),'true')
        assert.deepEqual(issues,[])
      })
      row.done=true
    }catch(e){row.done=false;row.error=e.message.slice(0,300);failures++}
    console.log(JSON.stringify(row))
  }
})
if(failures)throw Error(failures+' supplemental routes need inspection')
