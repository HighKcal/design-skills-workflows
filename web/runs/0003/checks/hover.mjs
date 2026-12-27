// Probe one specific pair of rows after manually checking the solid backgrounds.
// Do not assume this works over photographs, translucent overlays or gradient fills.
import assert from 'node:assert/strict'
import {withBrowser,screens,settle} from '../../../research/browser.mjs'
import {visitCopy} from '../../../research/clipboard.mjs'
import {contrast,opaqueRGB} from '../../../research/contrast.mjs'
import {site} from './driver.mjs'
import {engines} from './conditions.mjs'

for(const engine of engines)await withBrowser(engine,async browser=>{
  for(const viewport of screens)for(const side of ['before','after']){
    await visitCopy(browser,site(side,'fair2'),viewport,async(page,issues)=>{
      const row=page.locator('#sessions tr').last()
      const name=row.locator('label')
      assert.match(await name.innerText(),/Accordion Books/)
      const cell=row.locator('td').first()
      const value=side==='before'?cell.locator('.value'):cell
      const sample=async state=>{
        await settle(page)
        const data=await value.evaluate(el=>{
          const style=getComputedStyle(el)
          const stack=[]
          for(let layer=el;layer;layer=layer.parentElement){
            const css=getComputedStyle(layer)
            if(css.backgroundImage!=='none'||css.opacity!=='1'||css.mixBlendMode!=='normal')
              throw Error('Check background layers')
            if(css.backgroundColor!=='rgba(0, 0, 0, 0)')stack.push(css.backgroundColor)
          }
          return {text:el.firstChild.textContent,ink:style.color,size:style.fontSize,
            background:stack[0],hover:el.closest('tr').querySelector('label').matches(':hover')}
        })
        assert.equal(data.text.trim(),'0')
        const ratio=contrast(opaqueRGB(data.ink),opaqueRGB(data.background))
        return {state,...data,ratio}
      }
      await name.scrollIntoViewIfNeeded()
      await page.mouse.move(0,0)
      const values=[await sample('rest')]
      await name.hover()
      values.push(await sample('hover'))
      await page.mouse.move(0,0)
      values.push(await sample('away'))
      const pointer=await page.evaluate(()=>matchMedia('(hover:hover)').matches)
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({engine,width:viewport.width,side,pointer,values}))
    })
  }
})
