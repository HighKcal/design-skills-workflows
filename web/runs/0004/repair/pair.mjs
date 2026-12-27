import { results } from './output.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {withBrowser,visit,settle,screens} from '../../../research/browser.mjs'
import {sites} from './paths.mjs'
const folder=fileURLToPath(new URL('.',import.meta.url))
const css=await readFile(folder+'story.css','utf8')
for(const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async b=>{
  for(const vp of [...screens].reverse())for(const scale of [200,100])for(const variant of ['raw','repair']){
   const result={engine,...vp,scale,variant}
   await visit(b,sites.story,vp,async p=>{
     if(scale!==100)await p.evaluate(n=>document.documentElement.style.setProperty('font-size',n+'%','important'),scale)
     if(variant==='repair')await p.addStyleTag({content:css})
     await settle(p)
     await p.locator('[data-open=both]').click()
     await p.mouse.move(0,0)
     for(const phase of ['near','whole']){
       await settle(p)
       const current=result[phase]=await p.evaluate(()=>{
         const viewer=document.querySelector('#viewer')
         const plates=[...document.querySelectorAll('.plate')]
         const tools=document.querySelector('.tools').getBoundingClientRect()
         return {overflow:viewer.scrollWidth-viewer.clientWidth,
           images:plates.map(el=>{
             const image=el.querySelector('img')
             const b=el.querySelector('button').getBoundingClientRect()
             const caption=el.querySelector('figcaption').getBoundingClientRect()
             return {src:image.getAttribute('src'),decoded:image.complete&&image.naturalWidth>0,
              size:[b.width,b.height].map(Math.round),
              beforeCredit:b.bottom<=caption.top+.5,beforeTools:caption.bottom<=tools.top+.5}
           })}
       })
       if(vp.width===320&&scale===200)
         await p.screenshot({path:results+[engine,'paired',variant,phase].join('-')+'.png'})
       assert.deepEqual(current.images.map(el=>el.src),['assets/04.jpg','assets/05.jpg'])
       if(phase==='near')await p.locator('#scale').click()
     }
     if(variant==='repair')for(const i of [0,1]){
       const button=p.locator('.plate button').nth(i)
       await button.click()
       await settle(p)
       assert.equal(await p.locator('#viewer.whole').count(),i)
     }
     await p.locator('#dismiss').click()
     await p.locator('#viewer').waitFor({state:'hidden'})
   })
   console.log(JSON.stringify(result))
  }
})
