// Additional diagnosis of the view the reader lands on. No script-driven focusing.
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {outputFolder,screens,settle,visit,withBrowser} from '../../../research/browser.mjs'
import {site} from './driver.mjs'
import {distanceControl} from './distance.mjs'

const out=process.argv.includes('--render')?
  await mkdtemp(join(await outputFolder('work/0003/diagnostics'),'landing-')):null
if(out)console.error(out)
const parts={
  'theatre1/before':['#chick-figure','#chick-crown','#chick-height','#verdict'],
  'theatre1/after':['.animal','.name svg','.lane .height b','#verdict'],
  'theatre2/before':['.silhouette','#players use[href="#crown"]','.measurement strong span','#announcement'],
  'theatre2/after':['.shadow .cutout','.lane .value','.lane .value','#cast .phrase']
}
const bounds=async loc=>loc.evaluate(el=>{
  const r=el.getBoundingClientRect()
  return {top:r.top,bottom:r.bottom,above:Math.max(0,-r.top),below:Math.max(0,r.bottom-innerHeight)}
})
await withBrowser('chromium',async browser=>{
  for(const viewport of [...screens,{width:390,height:568}])for(const [name,selectors] of Object.entries(parts)){
    const [id,side]=name.split('/')
    const buttons=id==='theatre2'&&side==='before'
    for(const way of buttons?['forward','tap']:['forward','wrap','tap']){
      const tap=way==='tap'
      await visit(browser,site(side,id),viewport,async(page,issues)=>{
        const {hit,pressed}=distanceControl(page,id,side,50)
        const steps=buttons?['Tab','Tab','Tab','Tab','Enter']:
          way==='wrap'?['Tab','ArrowLeft']:['Tab','ArrowRight','ArrowRight','ArrowRight']
        if(tap)await hit.tap()
        else for(const key of steps)await page.keyboard.press(key)
        await settle(page)
        assert.ok(await pressed(),name+' '+way+' 50cm')
        const [figure,mark,value,announcement]=await Promise.all(selectors.map(s=>bounds(page.locator(s).last())))
        const control=await bounds(hit)
        const row={...viewport,id,side,way,scroll:await page.evaluate(()=>scrollY),figure,mark,value,announcement,control}
        if(out&&viewport.width<=390)await page.screenshot({
          path:join(out,[id,side,way,viewport.width,viewport.height].join('-')+'.png')
        })
        assert.deepEqual(issues,[])
        console.log(JSON.stringify(row))
      },{hasTouch:tap})
    }
  }
})
