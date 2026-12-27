import assert from 'node:assert/strict'
import { withBrowser, visit, settle } from '../../../research/browser.mjs'
import { sites, path } from './paths.mjs'
import { readFile } from 'node:fs/promises'
import { textIntersections } from '../../../research/text-intersection.mjs'

const css = name=>readFile(new URL(name+'.css',import.meta.url),'utf8')
const variants = {
  story:{
    raw:'',
    row:'.viewer-shell{grid-template-rows:auto minmax(8rem,1fr) max-content auto}',
    column:'.viewer-shell{grid-template-columns:minmax(0,1fr)}',
    repair:await css('story')
  },
  list:{
    raw:'',
    gridOnly:'@media(max-width:899px){.workspace{grid-template-columns:minmax(0,1fr)}}',
    wrapOnly:'.assigned{flex-wrap:wrap}',
    repair:await css('list')
  },
  cards:{
    raw:'',
    shorter:'.masthead .wrap,.masthead nav button{min-height:max(44px,2rem)}',
    scroll:'.exercise{scroll-margin-top:2.5rem}',
    repair:await css('cards')
  }
}
for(const engine of ['chromium']) await withBrowser(engine,async browser=>{
  for(const site of Object.keys(variants)) for (const [test,css] of Object.entries(variants[site])){
    const steps = {}
    await visit(browser,sites[site],{width:320,height:640},async(page,issues)=>{
      await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'))
      if(css)await page.addStyleTag({content:css})
      await path(page,site,async phase=>{
        await settle(page)
        const use={story:['photo','full','credits'],list:['assigned0','assigned1','result','picker'],cards:['assigned0','assigned2','typed2','result','focus0']}
        if(!use[site].includes(phase))return
        const result=steps[phase]=await page.evaluate(({site,phase})=>{
          const q=s=>document.querySelector(s)
          const box=el=>el.getBoundingClientRect()
          const snap=el=>[box(el).top,box(el).bottom].map(Math.round)
          const round=n=>Math.round(n*100)/100
          const root=document.documentElement
          if(site==='story'){
            if(phase==='credits')return {title:snap(q('footer h2')),back:snap(q('.to-top'))}
            const r=box(q('#scale'))
            return {scale:[r.width,r.height].map(round),bar:round(box(q('.tools')).height),
              overlapSource:round(box(q('.plate .source')).bottom-r.top),overlapText:round(r.bottom-box(q('#passage')).top),
              drawer:q('#viewer').scrollWidth-q('#viewer').clientWidth}
          }
          if(site==='list') {
            const right=el=>round(box(el).right+scrollX)
            return {overflow:root.scrollWidth-root.clientWidth,sheet:round(box(q('#sheet')).width),
              actionEdge:right(q('.assigned .text-button')),badgeEdge:right(q('.library-photo:last-child .assignment')),
              furthestButton:Math.max(...[...document.querySelectorAll('.assigned .text-button')].map(right))}
          }
          const i=phase==='assigned0'?1:0
          const label=document.querySelectorAll('.exercise label')[i]
          const note=document.querySelectorAll('textarea')[i]
          const r=box(label)
          return {mast:snap(q('.masthead')),label:snap(label),note:snap(note),
            labelCenter:label.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)),
            focus:document.activeElement.id}
        },{site,phase})
        if(site==='list'&&phase==='picker')result.choicePairs=(await textIntersections(page.locator('#choices button'))).pairs.length
      })
      assert.deepEqual(issues,[])
    },{acceptDownloads:true})
    console.log(JSON.stringify({engine,site,test,steps}))
  }
})
