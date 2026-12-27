import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder, withBrowser, visit } from '../research/browser.mjs'
import { focusSample } from '../research/signals.mjs'
import { paintContribution } from '../research/paint.mjs'

const fixture=`<!doctype html><html lang="ko"><meta charset="utf-8"><title>가림 검증</title>
<style>button{margin:160px 40px;background:#123456;color:white;font:600 24px sans-serif;
padding:12px;border:0}button:focus-visible{outline:5px solid #8c3200}</style>
<button style="border-radius:6px" onclick="document.querySelector('output').value='담음'">조각 추가</button>
<aside></aside><output></output></html>`

test('paint, pointer access and key activation are different observations',async t=>{
  const dir=await mkdtemp(join(await outputFolder('.local/tmp'),'paint-'))
  try {
    await writeFile(join(dir,'index.html'),fixture)
    for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser=>{
      for (const pointer of ['free','auto','none']) await t.test(engine+' '+pointer,async()=>{
        await visit(browser,dir,{width:320,height:640},async page=>{
          if (pointer!=='free') await page.addStyleTag({
            content:'aside{position:fixed;inset:0;background:white;pointer-events:'+pointer+'}'
          })
          const button=page.getByRole('button')
          await page.keyboard.press('Tab')
          const {visiblePoints,matchesFocusVisible}=await focusSample(page)
          assert.equal(visiblePoints,pointer==='auto'?0:9)
          assert.ok(matchesFocusVisible)
          const paint=await paintContribution(page,button)
          assert.equal(paint,pointer==='free'?'pixels-changed':'no-pixel-change')
          assert.equal(await button.getAttribute('style'),'border-radius:6px')
          await page.keyboard.press('Enter')
          assert.equal(await page.locator('output').innerText(),'담음')
          if (pointer==='auto') await assert.rejects(button.click({timeout:500}),{name:'TimeoutError'})
          else await button.click()
          if (pointer==='free') {
            // A supposedly static page that changes as a side-effect of the test.
            await button.evaluate(el=>{
              el.removeAttribute('style')
              const watch=new MutationObserver(()=>{
                document.body.style.background='#123456'
                watch.disconnect()
              })
              watch.observe(el,{attributes:true,attributeFilter:['style']})
            })
            assert.equal(await paintContribution(page,button),'inconclusive')
            assert.equal(await button.getAttribute('style'),null)
          }
          await page.addStyleTag({content:'button{transform:translateY(900px)}'})
          assert.equal(await paintContribution(page,button),'outside-viewport')
        })
      })
    })
  } finally { await rm(dir,{recursive:true,force:true}) }
})
