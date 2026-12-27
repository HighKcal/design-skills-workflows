// One unobstructed vertical sample through the search outline, independent of focus success.
import assert from 'node:assert/strict'
import { screens,settle,withBrowser,visit } from '../../../research/browser.mjs'
import { file,identifiers,focused } from './common.mjs'
import { query } from './stock-data.mjs'

for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
  const reader=await browser.newPage()
  try {
    for(const id of identifiers('stock'))for(const side of ['before','after']){
      await visit(browser,file(id,side),screens[0],async(page,issues)=>{
        await page.keyboard.press('/')
        await page.keyboard.type('Cotton')
        await settle(page)
        assert.ok(await focused(query(page)))
        const search=page.locator('.search')
        const {x,y,height}=await search.boundingBox()
        const {color,thickness}=await search.evaluate(el=>{
          const style=getComputedStyle(el)
          return {color:style.outlineColor,thickness:parseFloat(style.outlineWidth)}
        })
        const bytes=await page.screenshot({clip:{x:x+20,y:y-10,width:242,height:height+20}})
        const sample=await reader.evaluate(async ({color,png})=>{
          const img=new Image()
          img.src='data:image/png;base64,'+png
          await img.decode()
          const canvas=document.createElement('canvas')
          canvas.width=img.width
          canvas.height=img.height
          const ctx=canvas.getContext('2d')
          ctx.fillStyle=color
          ctx.fillRect(0,0,1,1)
          const reference=ctx.getImageData(0,0,1,1).data
          ctx.drawImage(img,0,0)
          const data=ctx.getImageData(210,0,1,img.height).data
          const rows=Array.from({length:img.height},(_,i)=>i)
            .filter(i=>reference.every((v,k)=>data[4*i+k]===v))
          return {above:rows.filter(i=>i<10).length,below:rows.filter(i=>i>=img.height-10).length}
        },{color,png:bytes.toString('base64')})
        console.log(JSON.stringify({engine,id,side,thickness,...sample}))
        assert.deepEqual(issues,[])
      })
    }
  }finally{await reader.close()}
})
