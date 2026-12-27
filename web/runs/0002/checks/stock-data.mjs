import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens,visit,withBrowser,settle } from '../../../research/browser.mjs'
import { run,btn,normalized } from './common.mjs'

export const active=page=>page.getByRole('dialog')
export const query=page=>page.getByRole('searchbox')
export const sort=page=>page.getByRole('combobox',{name:/remaining length/i})
export const only=page=>page.getByRole('checkbox',{name:'Available only',exact:true})
export const reset=page=>btn(page,'Reset')
export const table=page=>page.locator('#results')
export const openList=page=>btn(page,/^Pull list|^View pull list|^Open pull list/i).first()
export const bulk=page=>btn(page,/Add all (?:\d+ )?available/i).first()
export const clear=page=>btn(active(page),/Clear (?:pull )?list|Clear all/i).first()
export const remove=(page,id)=>btn(active(page),new RegExp('Remove.*'+id,'i')).first()
export const item=(page,id)=>table(page).locator('tr').filter({has:page.getByText(id,{exact:true})})
export const choose=(page,id)=>item(page,id).getByRole('button').or(item(page,id).getByRole('checkbox')).first()
export const length=(ids,stock)=>ids.reduce((sum,id)=>sum+stock.get(id).dm,0)
export const resultIds=page=>table(page).locator('.roll-id').allTextContents()
export const pairA=['BR-1046-A','BR-1103']
export const pairB=['BR-1121','BR-2025-TOUR-117-B']
export const cotton=['BR-1046-A','BR-2025-TOUR-117-B','BR-1106','BR-1135']
export const allCotton=['BR-1046-A','BR-1046-B','BR-2025-TOUR-117-B','BR-1089','BR-1106','BR-1135','BR-2025-TOUR-117-A']

export async function originals(){
  const stock=new Map()
  const source=fileURLToPath(new URL('frozen/brief/stock/',run))
  await withBrowser('chromium',async browser=>visit(browser,source,screens[0],async (page,issues)=>{
    const rows=await page.locator('#results tr').evaluateAll(rows=>rows.map(row=>
      ['.roll-id','.name','.colour','.location','.quantity','.status'].map(key=>row.querySelector(key).innerText.trim())))
    for (const [id,name,shade,place,quantity,status] of rows) {
      const dm=Math.round(parseFloat(quantity)*10)
      stock.set(id,{name,shade,place,dm,available:status==='Available'})
    }
    assert.deepEqual(issues,[])
  }))
  assert.equal(stock.size,24)
  const available=Array.from(stock.keys()).filter(id=>stock.get(id).available)
  assert.equal(available.length,17)
  assert.equal(length(available,stock),2242)
  for (const pair of [pairA,pairB])assert.equal(length(pair,stock),441)
  assert.equal(length(cotton,stock),681)
  return stock
}

export const marked=page=>table(page).locator('tr').evaluateAll(rows=>rows.flatMap(row=>{
  const control=row.querySelector('button,input[type=checkbox]')
  const label=control?.getAttribute('aria-label') || control?.innerText || ''
  const selected=control?.checked || control?.getAttribute('aria-pressed')==='true' ||
    /^(?:Added|On list|Remove)\b/i.test(label)
  return selected?[row.querySelector('.roll-id').innerText.trim()]:[]
}).sort())

export function listItems(page){
  return active(page).locator('li,tbody tr').filter({hasText:/BR-\d/})
}

export async function snapshot(page) {
  return (await listItems(page).locator('.roll-id').allInnerTexts()).map(normalized).sort()
}

export async function checkList(page,stock,ids) {
  await active(page).waitFor()
  await settle(page)
  const rows=await listItems(page).evaluateAll(nodes=>nodes.map(el=>{
    // A labelled shelf can own several rolls. Only its direct heading applies.
    const field=selector=>el.querySelector(selector)
    const place=field('.location') || el.closest('section')?.querySelector(':scope > h3')
    const visible=node=>node && node.getClientRects().length && getComputedStyle(node).visibility==='visible'
      ? node.innerText.replace(/\s+/g,' ').trim():null
    return {
      id:visible(field('.roll-id')), name:visible(field('.name')), shade:visible(field('.colour')),
      place:visible(place), quantity:visible(field('.quantity'))
    }
  }))
  assert.deepEqual(rows.map(row=>row.id).sort(),[...ids].sort())
  for(const row of rows){
    const {name,shade,place,dm,available}=stock.get(row.id)
    assert.ok(available)
    assert.deepEqual(row,{id:row.id,name,shade,place,quantity:(dm/10).toFixed(1)+' m'})
  }
  if(ids.length){
    // Do not accept a row's length in place of the list total.
    const text=normalized(await active(page).locator('header').innerText())
    assert.match(text,new RegExp('(?:^|\\D)'+ids.length+'\\s*rolls?\\b','i'))
    assert.match(text,new RegExp('(?:^|[^0-9])'+(length(ids,stock)/10).toFixed(1).replace('.','\\.')+'\\s*m\\b'))
  }
}
