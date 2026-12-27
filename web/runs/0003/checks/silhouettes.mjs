import {distanceControl} from './distance.mjs'
// Extra diagnosis of SVG geometry on fresh, local pages. No changes to the authors' files.
import assert from 'node:assert/strict'
import {settle,visit,withBrowser,screens} from '../../../research/browser.mjs'
import {paintExtent} from '../../../research/paint.mjs'
import {theatre} from '../frozen/bench/reference.mjs'
import {site} from './driver.mjs'

const engine=process.argv[2]??'firefox'
const id=process.argv[3]??'theatre1'
assert.ok(['theatre1','theatre2'].includes(id))
const targets={
  'theatre1/before':['#actors use[id$="-figure"]','#actors'],
  'theatre1/after':['.animal use','#shadows'],
  'theatre2/before':['#players .silhouette','#stage','#players .marker'],
  'theatre2/after':['#actors .shadow .cutout','#actors','#actors .reference']
}
// A first repaint may fail the strict restoration check on a textured screen.
// Record such attempts. Only accept a self-consistent before/hide/restore triplet.
async function stablePixels(page,item){
  for(let attempt=1;attempt<=3;attempt++){
    const result=await paintExtent(page,item,[16,32,64,128])
    if(result.status!=='inconclusive'||attempt===3)return {...result,attempt}
  }
}
const spread=values=>Math.max(...values)-Math.min(...values)
await withBrowser(engine,async browser=>{
  for(const viewport of screens)for(const side of ['before','after']){
    await visit(browser,site(side,id),viewport,async(page,issues)=>{
      const [figure,stage,reference]=targets[id+'/'+side]
      const subjects=page.locator(figure)
      assert.equal(await subjects.count(),3)
      for(const distance of [100,80,50,60]){
        const {hit,pressed}=distanceControl(page,id,side,distance)
        await hit.click()
        await page.locator(stage).evaluate(el=>el.scrollIntoView({block:'center'}))
        await settle(page)
        assert.ok(await pressed())
        const ink=[],reported=[],lines=[]
        for(const item of await subjects.all()){
          const box=await stablePixels(page,item)
          assert.equal(box.status,'pixels-changed',[viewport.width,distance,side,ink.length,box.status].join('/'))
          assert.ok(box.count>0 && box.top>0 && box.bottom<viewport.height,'Check viewport clipping')
          ink.push(box)
          reported.push(await item.boundingBox())
        }
        if(reference){
          const markers=page.locator(reference)
          assert.equal(await markers.count(),3)
          for(const item of await markers.all()){
            const line=await stablePixels(page,item)
            lines.push(line)
          }
        }
        const expected=theatre(distance).rows.map(row=>row.height)
        const scale=ink.reduce((sum,r)=>sum+r.height,0)/expected.reduce((a,b)=>a+b)
        const residual=Math.max(...ink.map((r,i)=>Math.abs(r.height-scale*expected[i])))
        console.log(JSON.stringify({id,side,engine,width:viewport.width,distance,expected,lines,
          residual,feet:spread(ink.map(r=>r.bottom)),domFeet:spread(reported.map(r=>r.y+r.height)),
          ink,attempts:ink.map(r=>r.attempt),heights:ink.map(r=>r.height),reported:reported.map(r=>r.height)}))
      }
      assert.deepEqual(issues,[])
    })
  }
})
