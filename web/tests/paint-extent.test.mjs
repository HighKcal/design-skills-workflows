import assert from 'node:assert/strict'
import {test} from 'node:test'
import {withBrowser} from '../research/browser.mjs'
import {paintExtent, replayDifference} from '../research/paint.mjs'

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

test('invalid levels cannot silently remove weak contributions',async()=>{
  for(const levels of [[1],[0],[2,2],[255,2],[256],[2.1],new Array(3),null,'2']){
    await assert.rejects(paintExtent(null,null,levels),/ascending byte levels/)
  }
})

for(const engine of ['chromium','firefox','webkit'])test(engine+' keeps faint paint and strong paint separate',async()=>{
  await withBrowser(engine,async browser=>{
    const page=await browser.newPage({viewport:{width:120,height:120}})
    await page.setContent(`<!doctype html><style>
      html{background:white}body{margin:0}
      main{width:40px;height:40px;background:rgb(239 239 239)}
      b{display:block;width:20px;height:15px;margin-left:10px;background:rgb(55 55 55)}
    </style><main><b></b></main>`)
    const loc=page.locator('main')
    const raw=await paintExtent(page,loc)
    const {levels,...again}=await paintExtent(page,loc,[16,17,200,201])
    assert.deepEqual(raw,again)
    const all={left:0,top:0,bottom:40,width:40,height:40,count:1600}
    const dark={left:10,top:0,bottom:15,width:20,height:15,count:300}
    assert.deepEqual(levels,[{min:16,extent:all},{min:17,extent:dark},
      {min:200,extent:dark},{min:201,extent:null}])
    assert.equal(await loc.getAttribute('style'),null)
    await page.close()
  })
})

test('a single changed pixel, matching pixels and a shape change stay distinct',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage({viewport:{width:160,height:80}})
    await page.setContent('<style>body{margin:0}div{position:absolute;top:25px;left:70px;height:1px;width:1px}</style><div></div>')
    const start=await page.screenshot()
    assert.deepEqual(await replayDifference(page,start,start),{count:0,peak:0})
    await page.addStyleTag({content:'div{background:rgb(249 255 255)}'})
    const changed=await page.screenshot()
    assert.deepEqual(await replayDifference(page,start,changed),
      {left:70,top:25,width:1,height:1,bottom:26,scaleX:1,scaleY:1,count:1,peak:6})
    await page.setViewportSize({width:161,height:80})
    await assert.rejects(replayDifference(page,changed,await page.screenshot()),/dimensions/)
  })
})
