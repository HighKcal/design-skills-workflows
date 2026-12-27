import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { withBrowser, visit, settle } from '../../../research/browser.mjs'
import { sites, path } from './paths.mjs'

const scenarios = [
  [320,568,200], [320,640,150], [340,640,200], [352,640,200], [353,640,200],
  [360,640,200], [375,667,200], [390,640,200], [412,915,200], [480,768,200]
]
const rules=await readFile(new URL('cards.css',import.meta.url),'utf8')
await withBrowser('chromium',async browser=>{
  for(const [width,height,size] of scenarios) for(const variant of ['raw','repair']){
    const result={width,height,size,variant,exceptions:[],center:null,dialog:0}
    await visit(browser,sites.cards,{width,height},async(page,issues)=>{
      await page.evaluate(n=>document.documentElement.style.setProperty('font-size',n+'%','important'),size)
      if(variant==='repair')await page.addStyleTag({content:rules})
      await path(page,'cards',async phase=>{
        await settle(page)
        if(phase==='photo') {
          result.dialog=await page.locator('dialog[open]').evaluate(el=>el.scrollWidth-el.clientWidth)
        }
        if(!/^(assigned|typed|focus|result)/.test(phase))return
        const i=/^(assigned0|typed0|focus1)$/.test(phase)?1:0
        const {label,field,mast,blocked,off}=await page.evaluate(i=>{
          const pos=el=>{const r=el.getBoundingClientRect();return [Math.floor(r.top),Math.ceil(r.bottom)]}
          const label=pos(document.querySelectorAll('.exercise label')[i])
          const field=pos(document.querySelectorAll('textarea')[i])
          const mast=pos(document.querySelector('.masthead'))[1]
          return {label,field,mast,blocked:label[0]<mast,off:field[1]>innerHeight}
        },i)
        if(phase==='result')result.center=[mast,label[0]]
        if(blocked||off)result.exceptions.push([phase,mast,label[0],field[1]])
      })
      assert.deepEqual(issues,[])
    },{acceptDownloads:true})
    console.log(JSON.stringify(result))
  }
})
