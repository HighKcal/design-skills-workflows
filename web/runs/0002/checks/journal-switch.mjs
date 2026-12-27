// Reaching the same article by opening it or stepping to it can leave different keyboard paths.
import assert from 'node:assert/strict'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { file,identifiers,btn,reach } from './common.mjs'
import { large,menu,opener,panel,reader } from './journal-data.mjs'

async function current(page){
  return page.evaluate(()=>{
    const el=document.activeElement
    return [el.localName, el.id || el.className]
  })
}

async function measure(page){
  return panel(page).evaluate(p=>{
    const body=p.querySelector('[role="region"]') || p
    const range=new Range()
    range.selectNodeContents(p.querySelector('#preview-intro'))
    const last=[...range.getClientRects()].filter(r=>r.width).at(-1)
    const rect=body.getBoundingClientRect()
    const limit=Math.min(rect.bottom,p.getBoundingClientRect().bottom,innerHeight)
    return {tab:body.getAttribute('tabindex'),overflow:body.scrollHeight-body.clientHeight,
      offset:body.scrollTop,bottomGap:Math.round(limit-last.bottom)}
  })
}

for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  for(const id of identifiers('journal'))for(const side of ['before','after']){
    for(const path of ['direct','previous','reload','reloadDirect']){
      const result={engine,id,side,path}
      await visit(browser,file(id,side),screens[3],async(page,issues)=>{
        const key=k=>page.keyboard.press(k)
        const enter=async el=>{await reach(page,el);await key('Enter');await settle(page)}
        await enter(large(page))
        await enter(menu(page))
        const start=path==='direct'?'037':path==='previous'?'036':'034'
        await enter(opener(page,start))
        await panel(page).waitFor()
        if(path==='previous'||path==='reload'){
          const arrow=btn(panel(page),path==='previous'?/이전/:/다음/)
          if(!await arrow.count()){
            result.status='no-adjacent-control'
            assert.deepEqual(issues,[])
            return
          }
          await enter(arrow)
        }
        const target=path==='reload'?'#read-033':path==='reloadDirect'?'#read-034':'#read-037'
        assert.equal(await reader(page).getAttribute('href'),target)
        if(path.startsWith('reload')){
          await page.reload()
          await settle(page)
          await page.waitForTimeout(400)
          result.open=await panel(page).isVisible()
          result.focus=await current(page)
          if(result.open){
            assert.equal(await reader(page).getAttribute('href'),target)
            await key('Tab')
            await settle(page)
            result.tab=await current(page)
            await key('Escape')
            await panel(page).waitFor({state:'hidden'})
            await settle(page)
            result.exit=await current(page)
          }
        }else{
          result.initial=await measure(page)
          await key(path==='direct'?'Tab':'Shift+Tab')
          await settle(page)
          result.focus=await current(page)
          await key('End')
          await page.waitForTimeout(500)
          await settle(page)
          result.end=await measure(page)
        }
        assert.deepEqual(issues,[])
        result.status='observed'
      })
      console.log(JSON.stringify(result))
    }
  }
})
