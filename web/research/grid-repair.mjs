// Post-observation experiment on a fresh context. No change to any recorded design.
import assert from 'node:assert/strict'
import { visit,withBrowser,settle,screens } from './browser.mjs'
import { textIntersections } from './text-intersection.mjs'
import { textBounds } from './text-visibility.mjs'
import { large,menu,opener,panel,ids,reader } from '../runs/0002/checks/journal-data.mjs'

const original='runs/0002/after/out/journal1'
const samples=[screens[3],{width:320,height:568},{width:360,height:640},{width:375,height:667},
  screens[1],{width:667,height:375},screens[2],{width:781,height:640},screens[0]]
const variants={
  control:'/* unchanged */',
  alignment:'#preview-intro {align-content:safe center}',
  minimum:'#preview-intro {min-block-size:max-content}',
  content:'#preview-intro {height:fit-content}',
  tracks:'.preview-sheet {grid-auto-rows:minmax(min-content,auto)}'
}
async function observe(page){
  const body=page.locator('.preview-sheet')
  const intro=page.locator('#preview-intro')
  const labels=panel(page).locator('#preview-title,#preview-intro,dt,dd')
  await settle(page)
  const {pairs,withText}=await textIntersections(labels)
  assert.equal(withText,8)
  const stats=await body.evaluate(el=>({
    rows:getComputedStyle(el).gridTemplateRows,
    scroll:el.scrollHeight-el.clientHeight,
    overflow:el.scrollWidth-el.clientWidth
  }))
  const height=(await intro.boundingBox()).height
  const limit=await body.evaluate(el=>el.getBoundingClientRect().bottom)
  // Check the bottom after scrolling and restore the top before the next variant.
  const initial=await body.evaluate(el=>el.scrollTop)
  await body.evaluate(el=>{el.scrollTop=el.scrollHeight})
  await settle(page)
  const last=await intro.evaluate(el=>{
    const range=new Range()
    range.selectNodeContents(el)
    return [...range.getClientRects()].at(-1).bottom
  })
  await body.evaluate((el,y)=>{el.scrollTop=y},initial)
  const lastLineReachable=last<=limit+0.5
  const readerVisible=(await textBounds(reader(page))).inside>0
  return {intersections:pairs.length,height,...stats,readerVisible,lastLineReachable}
}
for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  let checked=0
  for(const viewport of samples)await visit(browser,original,viewport,async(page,issues)=>{
    for(const enlarged of [false,true]){
      if(enlarged)await large(page).click()
      await menu(page).click()
      for(const target of ids){
        await opener(page,target).click()
        await panel(page).waitFor()
        const variantsToTry=viewport===screens[3] && target==='037' && enlarged ?
          Object.entries(variants):[['control',variants.control],['tracks',variants.tracks]]
        const result={engine,viewport,enlarged,target}
        for(const [key,css] of variantsToTry){
          const node=await page.addStyleTag({content:css})
          result[key]=await observe(page)
          await node.evaluate(el=>el.remove())
        }
        console.log(JSON.stringify(result))
        checked++
        await page.keyboard.press('Escape')
        await panel(page).waitFor({state:'hidden'})
        await settle(page)
      }
    }
    assert.deepEqual(issues,[])
  })
  assert.equal(checked,samples.length*2*6)
})
