// Flat controls only. Scroll the requested element into view and confirm a
// hit on that control. The page still needs visual review of other paint layers.
import assert from 'node:assert/strict'
import { contrast, opaqueRGB } from './contrast.mjs'
import { settle } from './browser.mjs'

export async function visibleContrast(page,selector){
  const target=page.locator(selector)
  await target.evaluate(el=>el.scrollIntoView({block:'center'}))
  await settle(page)
  const sample=await target.evaluate(el=>{
    const r=el.getBoundingClientRect()
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    const visible=(el.closest('label')||el).contains(hit)
    let background
    for(let node=el;node;node=node.parentElement){
      const s=getComputedStyle(node)
      if(s.opacity!=='1'||s.backgroundImage!=='none'||s.filter!=='none')return {visible,unexpected:node.id}
      if(!background&&s.backgroundColor!=='rgba(0, 0, 0, 0)')background=s.backgroundColor
    }
    return {visible,foreground:getComputedStyle(el).color,background}
  })
  assert.ok(sample.visible&&sample.background,selector+' '+JSON.stringify(sample))
  return contrast(opaqueRGB(sample.foreground),opaqueRGB(sample.background))
}
