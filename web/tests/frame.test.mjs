import {test} from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser} from '../research/browser.mjs'
import {heldFrames} from '../research/frame.mjs'

for (const engine of ['chromium','firefox','webkit'])
  test(engine+' reads the current document with a resource still pending',async()=>{
    await withBrowser(engine,async browser=>{
      const viewport={width:640,height:400}
      const page=await browser.newPage({viewport,deviceScaleFactor:1})
      const gate=Promise.withResolvers(), began=Promise.withResolvers()
      await page.route('**/*',async route=>{
        if (route.request().url().endsWith('empty.js')) {
          began.resolve()
          await gate.promise
          return route.fulfill({contentType:'text/javascript',body:'/* done */'})
        }
        return route.fulfill({contentType:'text/html',body:
          '<body style="background:#08c"><script async src="empty.js"></script>'})
      })
      try {
        await page.goto('http://127.0.0.1/',{waitUntil:'domcontentloaded'})
        await began.promise
        for (const [color,wanted] of [['#08c',[0,136,204]],['#dc0',[221,204,0]]]) {
          await page.evaluate(color=>{
            document.body.style.background=color
            return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
          },color)
          const frames=await heldFrames(page,300)
          assert.ok(frames.count>0)
          const jpeg=frames.last
          const {rgb,w,h,phase}=await page.evaluate(async data=>{
            const pic=new Image()
            pic.src='data:image/jpeg;base64,'+data
            await pic.decode()
            const ctx=document.createElement('canvas').getContext('2d')
            ctx.drawImage(pic,0,0)
            return {rgb:[...ctx.getImageData(20,20,1,1).data].slice(0,3),
              w:pic.naturalWidth,h:pic.naturalHeight,phase:document.readyState}
          },jpeg.toString('base64'))
          assert.deepEqual({width:w,height:h},viewport)
          assert.equal(phase,'interactive')
          assert.ok(rgb.every((v,i)=>Math.abs(v-wanted[i])<=5),String(rgb))
        }
      } finally {
        gate.resolve()
        await page.waitForLoadState()
      }
    })
  })
