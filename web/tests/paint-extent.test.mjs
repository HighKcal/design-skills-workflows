import assert from 'node:assert/strict'
import {test} from 'node:test'
import {withBrowser} from '../research/browser.mjs'
import {paintExtent} from '../research/paint.mjs'

const html=`<!doctype html><style>
body{margin:0}
svg{display:block}
.mask{position:absolute;left:0;top:0;width:100%;height:50px;background:white;pointer-events:none}
</style>
<svg height="0" width="0"><symbol id="token" viewBox="0 0 10 10"><path d="M0 0H10V10H0Z"/></symbol></svg>
<svg width="120" height="80"><use href="#token"/></svg><div class="mask"></div>`

for(const engine of ['chromium','firefox','webkit'])test(engine+' visible paint of centered, covered SVG content',async()=>{
  await withBrowser(engine,async browser=>{
    for(const scale of [1,2]){
      const page=await browser.newPage({viewport:{width:320,height:400},deviceScaleFactor:scale})
      try{
        await page.setContent(html)
        const target=page.locator('use')
        const mask=page.locator('.mask')
        const expected={left:20,top:50,width:80,height:30,bottom:80,status:'pixels-changed',
          count:2400*scale*scale,scaleX:scale,scaleY:scale}
        assert.deepEqual(await paintExtent(page,target),expected)
        assert.equal(await target.getAttribute('style'),null)
        await mask.evaluate(el=>el.style.height='100px')
        assert.deepEqual(await paintExtent(page,target),{status:'no-pixel-change'})
        await mask.evaluate(el=>el.hidden=true)
        assert.deepEqual(await paintExtent(page,target),{...expected,top:0,height:80,count:6400*scale*scale})
      }finally{await page.close()}
    }
  })
})
