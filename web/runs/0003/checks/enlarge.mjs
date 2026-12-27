import {distanceControl} from './distance.mjs'
// Diagnostic only. Increase the CSS root size in separate sessions, after originals.
import {mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {screens,visit,withBrowser,outputFolder,settle} from '../../../research/browser.mjs'
import {layout} from '../../../research/signals.mjs'
import {textIntersections} from '../../../research/text-intersection.mjs'
import {site} from './driver.mjs'

const id=process.argv[2]
const selectors={
  'theatre1/before':'.measurements .height,.growth>span,.choices label,#verdict',
  'theatre1/after':'.lane .height,.name,.diff,.opening,.ticket,#verdict',
  'theatre2/before':'.measurement strong,.comparison,#choices button,#announcement',
  'theatre2/after':'.lane .value,.reading .name,.initial,.difference,.ticket,#cast .phrase',
  'fair2/after':'.time,.session,.tip,#durations label,#line,#copy,#sessions td',
  'fair2/before':'#times label,#sessions label,#lengths label,#preview,#copy,td',
  'fair1/before':'.start,.session,#lengths label,#line,#copy,td',
  'fair1/after':'.total,.slot,.session-name,#lengths label,#line,#copy,#sessions td'
}
const out=process.argv.includes('--render')?
  await mkdtemp(join(await outputFolder('work/0003/diagnostics'),id+'-')):null
if(out)console.error(out)
await withBrowser('chromium',async browser=>{
  for(const viewport of screens)for(const side of ['before','after']){
    const css=selectors[id+'/'+side]
    if(!css)throw Error('Choose a registered site')
    await visit(browser,site(side,id),viewport,async(page,issues)=>{
      for(const size of [100,125,150,200]){
        await page.evaluate(n=>document.documentElement.style.setProperty('font-size',n+'%','important'),size)
        await settle(page)
        const theatre=id.startsWith('theatre')
        const radio=page.getByRole('radio',{name:/^40\s*min/})
        const {hit,pressed}=theatre?distanceControl(page,id,side,50):{
          hit:page.locator('label').filter({has:radio}),pressed:()=>radio.isChecked()
        }
        await hit.click()
        await settle(page)
        const {blocks,withText,pairs}=await textIntersections(page.locator(css))
        const {overflow,cut}=await layout(page)
        const root=await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize)
        const userText=await hit.evaluate(el=>getComputedStyle(el.querySelector('span')||el).fontSize)
        const row={id,side,width:viewport.width,size,root,userText,blocks,withText,overflow,cut:cut.length,
          checked:await pressed(),pairs:pairs.filter(p=>p.width>1&&p.height>1),issues}
        if(out && viewport.width<=390 && size>=150){
          const filename=[side,viewport.width,size].join('-')+'.png'
          await page.screenshot({path:join(out,filename),fullPage:true,animations:'disabled'})
        }
        console.log(JSON.stringify(row))
      }
    })
  }
})
