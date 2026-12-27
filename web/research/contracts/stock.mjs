// Independent expected IDs and sums from the unmodified inventory, never from page variables.
import assert from 'node:assert/strict'
import { screens,visit,settle,withBrowser } from '../browser.mjs'
import { layout } from '../signals.mjs'
const dir=process.argv[2]
if(!dir) throw Error('stock.mjs SITE_DIRECTORY')
const records=[
  ['1046-A',284],['1038',256],['1121',239],['1046-B',218],['1094',218],
  ['2025-TOUR-117-B',202],['1081',189],['1132',171],['1049',165],['1103',157],
  ['1089',143],['1108',143],['1060',135],['1106',121],['1030',106],['1050',92],
  ['1077',86],['1135',74],['2025-TOUR-117-A',69],['1119',54],['1127',50],
  ['1062',32],['1052',25],['1027',8]
]
const allocated = ['1038','1046-B','1132','1089','1030','2025-TOUR-117-A','1062']
const lookup = new Map(records)
const all=Array.from(lookup.keys())
const cotton=['1046-A','1046-B','2025-TOUR-117-B','1089','1106','1135','2025-TOUR-117-A']
const usable = ids=>ids.filter(id=>!allocated.includes(id))
const asc = ids=>[...ids].sort((a,b)=> lookup.get(a)-lookup.get(b) || a.localeCompare(b,'en-GB'))
const length = ids=> (ids.reduce((sum,id)=>sum+lookup.get(id),0)/10).toFixed(1)

for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
  for (const viewport of screens) await visit(browser,dir,viewport,async (page,issues)=>{
    const q=page.getByRole('searchbox')
    const available=page.getByRole('checkbox',{name:'Available only',exact:true})
    const sort=page.getByRole('combobox',{name:/remaining length/i})
    const reset=page.getByRole('button',{name:'Reset',exact:true})
    const table=page.getByRole('table',{name:'Fabric rolls'})
    const verify=async ids=>{
      await settle(page)
      const displayed=await table.locator('tbody .roll-id').allTextContents()
      assert.deepEqual(displayed,ids.map(id=>'BR-'+id))
      const metrics=await page.locator('#summary strong').allTextContents()
      assert.deepEqual(metrics,[ids.length===24?'24':ids.length+' of 24',length(ids)+' m',length(usable(ids))+' m'])
      assert.equal((await layout(page)).overflow,0)
      const amounts=await table.locator('tbody .quantity').allTextContents()
      assert.deepEqual(amounts,ids.map(id=>(lookup.get(id)/10).toFixed(1)+' m'))
      const labels=await table.locator('tbody .status').allInnerTexts()
      assert.deepEqual(labels.map(label=>label.trim()),ids.map(id=>allocated.includes(id)?'Allocated':'Available'))
    }
    await verify(all)
    assert.ok(await reset.isDisabled())
    await page.keyboard.press('/')
    assert.ok(await q.evaluate(el=>el===document.activeElement))
    await page.keyboard.type('Cotton')
    await verify(cotton)
    await available.check()
    await verify(usable(cotton))
    await sort.selectOption({label:'Shortest first'})
    await verify(asc(usable(cotton)))
    await q.fill('br 2025 tour 117')
    await verify(['2025-TOUR-117-B'])
    await available.uncheck()
    await verify(['2025-TOUR-117-A','2025-TOUR-117-B'])
    await q.fill('Old gold')
    await verify(['1103'])
    await page.keyboard.press('Escape')
    await verify(asc(all))
    await reset.click()
    await verify(all)
    await available.check()
    await verify(usable(all))
    await q.fill('BR-1038')
    await page.getByRole('heading',{name:'No matching rolls'}).waitFor()
    await page.getByRole('button',{name:'Show all rolls'}).click()
    assert.ok(await q.evaluate(el=>el===document.activeElement))
    await verify(all)
    assert.deepEqual(issues,[])
    console.log(engine,viewport.width,'stock contract OK')
  })
})
