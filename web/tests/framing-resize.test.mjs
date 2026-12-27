import {test} from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser,visit,settle} from '../research/browser.mjs'

const changes=[
  [[390,844],[1440,900]], [[1440,900],[390,844]],
  [[320,568],[667,375]], [[667,375],[320,568]],
  [[840,900],[841,900]], [[841,900],[840,900]],
  [[1440,900],[1440,600]], [[1440,600],[1440,900]],
  [[1280,720],[1366,650]], [[390,844],[375,480]]
]
const controls=['mark','photograph','subject','ratio','center','position','fit','inspect','SUMMARY','method']
const viewport=([width,height])=>({width,height})
async function focus(page,expected,info){
  const current=await page.evaluate(()=>{
    const target=document.activeElement
    const r=target.getBoundingClientRect()
    return {
      id:target.name||target.id||target.tagName,top:r.y,bottom:r.bottom,
      hits:[.15,.5,.85].map(y=>target.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*y)))
    }
  })
  assert.equal(current.id,expected,info)
  assert.ok(current.hits.every(Boolean),info+' '+JSON.stringify(current))
}
for(const engine of ['chromium','firefox','webkit']){
  test(engine+' keyboard selection stays visible across width, orientation and height changes',async()=>{
    await withBrowser(engine,async browser=>{
      for(const [start,away] of changes){
        await visit(browser,'research/framing',viewport(start),async(page,errors)=>{
          for(let i=0;i<5;i++)await page.keyboard.press('Tab')
          for(const id of controls){
            await page.keyboard.press('Tab')
            await settle(page)
            const info=start.join('×')+' to '+away.join('×')+' '+id
            await focus(page,id,'first '+info)
            await page.setViewportSize(viewport(away))
            await settle(page)
            await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
            await focus(page,id,'resize '+info)
            await page.setViewportSize(viewport(start))
            await settle(page)
          }
          assert.deepEqual(errors,[])
        })
      }
    })
  })
}
