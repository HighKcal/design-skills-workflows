import {test} from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser,visit,settle} from '../research/browser.mjs'
import {layout} from '../research/signals.mjs'

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' independent fitting hides diameter while common scale retains it',async()=>{
    await withBrowser(engine,async browser=>{
      for(const width of [320,390,1440]){
        await visit(browser,'research/framing/scale',{width,height:900},async(page,errors)=>{
          for(const factor of [100,200]){
            await page.evaluate(k=>document.documentElement.style.fontSize=k+'%',factor)
            await settle(page)
            assert.deepEqual(await layout(page),{overflow:0,cut:[]})
            const samples=await page.locator('figure').evaluateAll(items=>items.map(item=>{
              const shape=item.querySelector('use')
              const {width,height}=shape.getBoundingClientRect()
              return {width,height,text:item.querySelector('figcaption').innerText}
            }))
            const values=[85,65,100,85,65,100]
            assert.equal(samples.length,values.length)
            const base=samples[0].width
            assert.ok(base>0)
            for(const [i,sample] of samples.entries()){
              assert.equal(sample.text,values[i]+' mm')
              const scale=i<3?1:values[i]/100
              assert.ok(Math.abs(sample.width-base*scale)<.1,engine+' '+width+' item '+i)
              assert.ok(sample.height>0)
            }
          }
          assert.deepEqual(errors,[])
        })
      }
    })
  })
}
