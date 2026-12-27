import assert from 'node:assert/strict'
import { settle } from '../../../research/browser.mjs'
import { focusSample } from '../../../research/signals.mjs'
import { journeys,btn,focused } from './common.mjs'
import {
  active,query,sort,only,reset,openList,bulk,clear,remove,choose,resultIds,marked,
  cotton,allCotton,originals,snapshot,checkList,pairA,pairB
} from './stock-data.mjs'

const stock=await originals()
const allAvailable=[...stock.keys()].filter(id=>stock.get(id).available)
const selected=[...cotton].sort()
const current=allCotton
await journeys('stock',async({page,act,inspect,notes})=>{
  const input=query(page)
  const panel=active(page)
  const open=openList(page)
  const visit=async expected=>{
    await act(open)
    await checkList(page,stock,expected)
  }
  const leave=async()=>{
    await page.keyboard.press('Escape')
    await panel.waitFor({state:'hidden'})
    await settle(page)
  }
  const empty=async()=>{
    await act(clear(page))
    await settle(page)
    const confirm=btn(panel,/^Confirm|^Yes|^Clear (?:all )?\d+ rolls/i).first()
    if(await confirm.isVisible())await act(confirm)
    if(await panel.isVisible()){
      await checkList(page,stock,[])
      await leave()
    }
  }
  const state=async()=>({
    query:await input.inputValue(),
    rows:await resultIds(page),
    list:await panel.isVisible()?await snapshot(page):await marked(page)
  })
  await input.fill('Cotton')
  assert.deepEqual(await resultIds(page),current)
  await act(choose(page,cotton[0]))
  await settle(page)
  notes.first=await open.innerText()
  assert.deepEqual(await marked(page),[cotton[0]])
  await act(bulk(page))
  await settle(page)
  notes.bulk=await open.innerText()
  await inspect('05-selected',{query:'Cotton',rows:current,list:selected},state)
  await visit(cotton)
  await inspect('06-pull',{query:'Cotton',rows:current,list:selected},state)
  await leave()
  assert.equal(await input.inputValue(),'Cotton')
  await sort(page).selectOption({label:'Shortest first'})
  await act(only(page).locator('..'))
  assert.ok(await only(page).isChecked())
  await input.fill('BR-1038')
  await page.getByRole('heading',{name:'No matching rolls'}).waitFor()
  await act(btn(page,'Show all rolls'))
  assert.equal((await resultIds(page)).length,24)
  await input.fill('Silk')
  await act(choose(page,'BR-1103'))
  await sort(page).selectOption({label:'Shortest first'})
  const filtered=await resultIds(page)
  await visit([...cotton,'BR-1103'])
  await act(remove(page,cotton[0]))
  await checkList(page,stock,[...cotton.slice(1),'BR-1103'])
  notes.afterRemoval=await focusSample(page)
  await leave()
  notes.afterClose={atList:await focused(open),focus:await focusSample(page)}
  assert.equal(await input.inputValue(),'Silk')
  assert.deepEqual(await resultIds(page),filtered)
  assert.equal(await sort(page).inputValue(),'asc')
  await act(reset(page))
  await visit([...cotton.slice(1),'BR-1103'])
  await empty()
  for(const pair of [pairA,pairB]){
    for(const id of pair)await act(choose(page,id))
    await visit(pair)
    if(pair===pairB)await inspect('07-pair',{query:'',rows:[...stock.keys()],list:[...pairB].sort()},state)
    await empty()
  }
  await act(bulk(page))
  await visit(allAvailable)
  await empty()
  assert.equal((await resultIds(page)).length,24)
})
