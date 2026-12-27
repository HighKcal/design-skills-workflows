import assert from 'node:assert/strict'
import { settle } from '../../../research/browser.mjs'
import { journeys,btn,nextKey } from './common.mjs'
import { article,ids,large,menu,opener,originals,panel,reader,selected,verifyDetail } from './journal-data.mjs'

const data=await originals()
await journeys('journal',async({page,act,inspect,notes})=>{
  const original=await article(page).innerHTML()
  const dialog=panel(page)
  const entry=opener(page,'034')
  const state=async()=>({
    selected:await selected(page),
    preview:(await dialog.isVisible())?await reader(page).getAttribute('href'):null,
    large:await large(page).getAttribute('aria-pressed')
  })
  const expected={selected:'#read-037',preview:null,large:'false'}
  await act(menu(page))
  await page.waitForURL('**/#index-037')
  await inspect('05-index',expected,state)
  await act(entry)
  await verifyDetail(page,data['034'])
  await inspect('06-preview',{...expected,preview:'#read-034'},state)
  await act(btn(dialog,/닫기/))
  await dialog.waitFor({state:'hidden'})
  await settle(page)
  notes.close=await nextKey(page,entry)
  await act(large(page))
  await act(menu(page))
  await act(entry)
  await verifyDetail(page,data['034'])
  await inspect('07-large',{...expected,preview:'#read-034',large:'true'},state)
  await page.goBack()
  await dialog.waitFor({state:'hidden'})
  notes.back=await nextKey(page,entry)
  assert.equal(await selected(page),'#read-037')
  assert.equal(await large(page).getAttribute('aria-pressed'),'true')
  for (const id of ids){
    await act(opener(page,id))
    await verifyDetail(page,data[id])
    assert.equal(await article(page).innerHTML(),original)
    assert.equal(await selected(page),'#read-037')
    assert.equal(await reader(page).getAttribute('href'),'#read-'+id)
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    await settle(page)
  }
  await act(entry)
  await act(reader(page))
  await page.waitForURL('**/#read-034')
  await dialog.waitFor({state:'hidden'})
  await settle(page)
  assert.equal(await article(page).locator('h1').textContent(),data['034'].title)
  assert.equal(await selected(page),'#read-034')
  assert.equal(await large(page).getAttribute('aria-pressed'),'true')
  await page.goBack()
  await settle(page)
  notes.backFromArticle={hash:new URL(page.url()).hash,inPreview:await dialog.isVisible()}
  if(await dialog.isVisible()){
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
  }
  await settle(page)
  assert.equal(await selected(page),'#read-037')
  notes.continue=await nextKey(page,entry)
})
