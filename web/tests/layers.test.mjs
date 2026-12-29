import assert from 'node:assert/strict'
import test from 'node:test'
import {withBrowser,settle} from '../research/browser.mjs'
import {paintExtent,replayDifference} from '../research/paint.mjs'
import {openShop} from '../research/continuity/check.mjs'
import {minimum,secondName} from '../research/surface/lettering.mjs'
import {compareLayers} from '../research/surface/layers.mjs'

const pageFor=(browser,height)=>browser.newPage({viewport:{width:320,height},
  deviceScaleFactor:1,locale:'ko-KR',reducedMotion:'reduce',offline:true})

const pickup=`<!doctype html><html lang="ko"><meta charset="utf-8">
  <style>
    body {margin:20px;color:#163c32;font:700 22px/40px "Noto Sans CJK KR",sans-serif}
    section {position:relative;width:280px;height:40px}
    .type::after {content:attr(data-note);position:absolute;left:106px;color:#b83213;visibility:hidden}
    .type[data-note]::after {visibility:visible}
    time {position:absolute;left:169px}
  </style>
  <section><span class="type" data-note="마감 임박">현장 수령</span><time>오후 6시</time></section>`

const shipping=`<!doctype html><html lang="ko"><meta charset="utf-8">
  <style>
    body {margin:20px;background:white;color:#163c32;font:700 20px/40px "Noto Sans CJK KR",sans-serif}
    section {width:280px;height:40px;position:relative}
    i {position:absolute;inset:0;background:linear-gradient(#163c32,#163c32) right top / 64px 100% no-repeat}
    .shift i {background-position:right 68px top}
    span {position:relative}
    #value {position:absolute;right:0;width:64px;text-align:center;color:white}
  </style>
  <section><i></i><span>수령 방법</span><span id="value">택배</span></section>`

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' hides generated text with its owner or declines to measure it',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await pageFor(browser,88)
      await page.setContent(pickup)
      await settle(page)
      const run=()=>compareLayers(page,{notice:'.type',time:'time'},[['notice','time']])
      await assert.rejects(compareLayers(page,{blank:'.type',time:'time'},[['blank','time']]),/Reserved label/)
      const shot=await page.screenshot()
      const checkShot=async()=>{
        await settle(page)
        const diff=await replayDifference(page,shot,await page.screenshot())
        assert.equal(diff.count,0)
      }
      const visible=await run()
      assert.ok(visible.pairs[0].common[1]>0)
      const change=async(content,probe)=>{
        const style=await page.addStyleTag({content})
        try{await probe()}finally{await style.evaluate(el=>el.remove())}
        assert.equal(await page.locator('style').count(),1)
        await checkShot()
      }
      await change('.type[data-note]::after{visibility:inherit}',async()=>{
        await checkShot()
        assert.deepEqual(await run(),visible)
      })
      await change('.type[data-note]::after{visibility:hidden}',async()=>{
        assert.deepEqual((await run()).pairs[0].common,[0,0])
      })
      for(const suffix of ['','::after']){
        await change('body .type[data-note]'+suffix+'{visibility:visible!important}',async()=>{
          await assert.rejects(run,/in hidden layer/)
        })
      }
    })
  })

  test(engine+' finds missing delivery text on its own background even when pair counts match',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await pageFor(browser,88)
      await page.setContent(shipping)
      const inspect=async()=>{
        await settle(page)
        const word=page.locator('#value')
        assert.equal(await word.innerText(),'택배')
        const read=words=>compareLayers(page,{words,plate:'i'},[['words','plate']])
        const group=await read('span')
        const only=await read('#value')
        assert.deepEqual(group.pairs[0].common,[0,0])
        assert.deepEqual(only.pairs[0].common,[null,null])
        return {group,only,box:await word.boundingBox(),actual:await paintExtent(page,word)}
      }
      const {actual,...before}=await inspect()
      assert.equal(actual.status,'pixels-changed')
      await page.evaluate(()=>document.body.className='shift')
      const {actual:gone,...after}=await inspect()
      assert.deepEqual(after,before)
      assert.equal(gone.status,'no-pixel-change')
      await page.evaluate(()=>document.body.className='')
      assert.deepEqual(await inspect(),{actual,...before})
    })
  })
}

test('the unmodified card distinguishes a dotted frame from the text inside',async()=>{
  for(const px of [20,24])await minimum(px,async browser=>{
    await openShop(browser,'index',{width:320,height:390},async(page,issues)=>{
      await secondName(page,'index')
      const layers={stamp:'#back .stamp',label:'#back .stamp + span',name:'#back b',
        rule:'#back hr',footer:'#back small'}
      await page.locator('#back').evaluate(e=>e.scrollIntoView({block:'center'}))
      await settle(page)
      const original=await page.screenshot()
      const read=async css=>{
        const style=css?await page.addStyleTag({content:layers.stamp+'{'+css+'}'}):null
        try{
          const result=await compareLayers(page,layers,[['stamp','name'],['stamp','label']])
          assert.equal(result.moved,0)
          return result
        }finally{
          if(style)await style.evaluate(el=>el.remove())
          await settle(page)
          assert.equal((await replayDifference(page,original,await page.screenshot())).count,0)
        }
      }
      const whole=await read()
      const edge=await read('-webkit-text-fill-color:transparent!important')
      const type=await read('border-color:transparent!important')
      for(const i of [0,1]){
        assert.equal(whole.counts.stamp[i],edge.counts.stamp[i]+type.counts.stamp[i])
        for(const p of [0,1]){
          const shared=r=>r.pairs[p].common[i]
          assert.ok([whole,edge,type].every(r=>Number.isInteger(shared(r))))
          assert.equal(shared(whole),shared(edge)+shared(type))
        }
        assert.ok(edge.pairs[0].common[i]>0)
        assert.equal(type.pairs[0].common[i]>0,px===24)
      }
      assert.deepEqual(issues,[])
    })
  })
})
