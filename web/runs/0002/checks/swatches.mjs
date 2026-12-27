// Separate sample material and dimensions from pixel rounding at different positions.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { screens,visit,withBrowser } from '../../../research/browser.mjs'
import { run,file,identifiers } from './common.mjs'

const base=fileURLToPath(new URL('frozen/brief/stock/',run))
const observe=(browser,dir,viewport)=>visit(browser,dir,viewport,async(page,issues)=>{
  const result=await page.locator('#results tr').evaluateAll(rows=>rows.map(row=>{
    const el=row.querySelector('.swatch')
    const {width,height,x,y}=el.getBoundingClientRect()
    const style=['','::before','::after'].map(part=>{
      const css=getComputedStyle(el,part)
      return [css.backgroundColor,css.backgroundImage,css.mixBlendMode,css.boxShadow,
        css.clipPath,css.opacity,css.visibility,css.content]
    })
    return {id:row.querySelector('.roll-id').textContent.trim(),width,height,style,x,y}
  }))
  assert.equal(result.length,24)
  assert.deepEqual(issues,[])
  return result
})

const material=rows=>rows.map(({id,style})=>({id,style}))
for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  for(const viewport of screens){
    const expected=await observe(browser,base,viewport)
    for(const id of identifiers('stock'))for(const side of ['before','after']){
      const actual=await observe(browser,file(id,side),viewport)
      assert.deepEqual(material(actual),material(expected))
      const resized=actual.filter((swatch,i)=>swatch.width!==expected[i].width || swatch.height!==expected[i].height)
      const sample=s=>[s.x,s.y,s.width,s.height]
      console.log(JSON.stringify({engine,width:viewport.width,id,side,compared:actual.length,
        resized:resized.length,first:[sample(expected[0]),sample(actual[0])]}))
    }
  }
})
