// Look beyond the active button. A sticky header or footer can obscure its roll's identity.
import assert from 'node:assert/strict'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { file,identifiers,btn,reach } from './common.mjs'
import { openList,active,clear,bulk,marked,choose,originals,checkList } from './stock-data.mjs'

async function rowContext(page){
  return page.evaluate(()=>{
    const focus=document.activeElement
    const row=focus.closest('li,tr')
    const id=row?.querySelector('.roll-id')
    if(!id)return null
    const result={id:id.innerText.trim(),obstructed:[]}
    // Probe the centre and upper/lower bands of each text line, not the empty cell edges.
    for(const name of ['roll-id','name','colour','quantity','location']){
      const field=row.querySelector('.'+name)
      if(!field)continue // Group headings can sit outside the row.
      const walk=document.createTreeWalker(field,NodeFilter.SHOW_TEXT)
      const range=new Range()
      let blocked=false
      for(let text=walk.nextNode();text;text=walk.nextNode()){
        if(!text.textContent.trim())continue
        range.selectNodeContents(text)
        for(const rect of range.getClientRects()){
          if(!rect.width||!rect.height)continue
          for(const y of [0.2,0.5,0.8]){
            const top=document.elementFromPoint(rect.left+rect.width/2,rect.top+y*rect.height)
            if(!field.contains(top))blocked=true
          }
        }
      }
      if(blocked)result.obstructed.push(name)
    }
    return result
  })
}

const stock=await originals()
const available=[...stock.keys()].filter(id=>stock.get(id).available)
for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  for(const id of identifiers('stock'))for(const side of ['before','after']){
    for(const viewport of [screens[3],screens[0]])await visit(browser,file(id,side),viewport,async(page,issues)=>{
      const result={engine,id,side,width:viewport.width}
      const key=async k=>{await page.keyboard.press(k);await settle(page)}
      await reach(page,choose(page,'BR-1121'))
      result.add1121=await rowContext(page)
      await bulk(page).click()
      const list=active(page)
      await openList(page).click()
      await checkList(page,stock,available)
      await reach(page,btn(list,/^Close/i).first())
      for(const [direction,n] of [['Tab',17],['Shift+Tab',16]]){
        const rows=[],extra=[]
        for(let i=0;rows.length<n && i<n+4;i++){
          await key(direction)
          const row=await rowContext(page)
          if(row)rows.push(row)
          else extra.push(await list.evaluate(d=>{
            const el=document.activeElement
            if(!d.contains(el))throw Error('Focus left pull list')
            return el.id||el.className||el.localName
          }))
        }
        assert.equal(new Set(rows.map(row=>row.id)).size,n)
        result[direction+'Stops']=extra
        result[direction]=rows.filter(row=>row.obstructed.length)
      }
      await key('Escape')
      await list.waitFor({state:'hidden'})
      const disabled=[]
      for(let i=0;i<20;i++){
        await key('Tab')
        const item=await page.evaluate(()=>{
          const el=document.activeElement
          if(!el.closest('#results')||el.getAttribute('aria-disabled')!=='true')return null
          return el.closest('tr').querySelector('.roll-id').innerText.trim()
        })
        if(!item)break
        disabled.push(item)
      }
      result.disabled=disabled
      await openList(page).click()
      await clear(page).click()
      await btn(list,/Back to results/i).click()
      await list.waitFor({state:'hidden'})
      await settle(page)
      assert.deepEqual(await marked(page),[])
      result.button=(await openList(page).innerText()).replace(/\s+/g,' ')
      // The inventory header should still show 224.2 m available. Inspect only the list status.
      const status=page.getByRole('status').and(page.locator('#list-update,#pull-update,#added'))
      assert.equal(await status.count(),1)
      result.message=await status.textContent()
      result.hasOldTotal=(await status.ariaSnapshot()).includes('224.2')
      assert.deepEqual(issues,[])
      console.log(JSON.stringify(result))
    })
  }
})
