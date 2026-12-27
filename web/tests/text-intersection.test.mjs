import assert from 'node:assert/strict'
import test from 'node:test'
import { screens,settle,withBrowser } from '../research/browser.mjs'
import { textIntersections } from '../research/text-intersection.mjs'
import { layout } from '../research/signals.mjs'

for(const engine of ['chromium','firefox','webkit'])test(engine+' local collision without document overflow',async()=>{
  await withBrowser(engine,async browser=>{
    const page=await browser.newPage({viewport:screens[3]})
    await page.setContent(`<!DOCTYPE html><html lang="ko"><meta charset="utf-8">
      <style>body{margin:20px;background:white}section{width:250px;overflow:auto;height:90px}
      p{font:16px/26px sans-serif;margin:0}article{padding-top:100px}
      #intro{min-height:26px} .broken #intro{height:26px;align-content:center}
      </style><section><article><p id="intro">좁은 골목을 따라 길이 이어진다.<br>계단을 오르면 <em>마당</em>이 보인다.<br>종이 창 너머로 햇빛이 든다.</p>
      <p id="location">다래골 · 주택 · 1974년</p>
      <p hidden>숨겨진 주석</p></article></section></html>`)
    const check=()=>textIntersections(page.locator('p'))
    await settle(page)
    assert.deepEqual(await check(),{blocks:3,withText:2,pairs:[]})
    await page.evaluate(()=>document.body.classList.add('broken'))
    assert.deepEqual(await layout(page),{overflow:0,cut:[]})
    const result=await check()
    assert.ok(result.pairs.some(({a,b,height})=>a==='intro' && b==='location' && height>8))
    await page.locator('section').evaluate(el=>el.scrollTop=el.scrollHeight)
    assert.ok((await check()).pairs.length)
    await page.evaluate(()=>document.body.classList.remove('broken'))
    assert.deepEqual((await check()).pairs,[])
    await assert.rejects(()=>textIntersections(page.locator('p, em')),/non-nested/)
    await assert.rejects(()=>textIntersections(page.locator('main p')),/distinct/)
  })
})

for(const engine of ['chromium','firefox','webkit'])test(engine+' separate a clipped fragment from its unmasked neighbor',async()=>{
  await withBrowser(engine,async browser=>{
    const page=await browser.newPage({viewport:screens[3]})
    await page.setContent(`<!doctype html><style>
      section{position:relative;font:18px/20px monospace}
      b,em,strong{position:absolute;left:12px;top:20px}
      b{width:1px;height:1px;white-space:nowrap;clip-path:inset(50%);overflow:hidden}
      em{top:80px}strong+strong{top:80px}
    </style><section>
      <div><b><span>clipped text</span></b><em class="sr">real words</em></div>
      <div><strong>first line</strong><strong>last line</strong></div>
    </section>`)
    await settle(page)
    const read=()=>textIntersections(page.locator('section>div'))
    const {pairs}=await read()
    assert.equal(pairs.length,2)
    assert.deepEqual(pairs.find(r=>r.y<60).insetClip,[true,false])
    assert.equal(pairs.find(r=>r.y>60).insetClip,undefined)
    await page.locator('b').evaluate(el=>el.style.clipPath='inset(40%)')
    const second=(await read()).pairs
    assert.equal(second.length,2)
    assert.equal(second.some(r=>r.insetClip),false)
    await page.close()
  })
})
