import assert from 'node:assert/strict'
import { test } from 'node:test'
import { screens,settle,withBrowser } from '../research/browser.mjs'
import { focusSample } from '../research/signals.mjs'
import { textBounds } from '../research/text-visibility.mjs'

for(const engine of ['chromium','firefox','webkit'])test(engine+' visible top edge, unreadable link text',async()=>{
  await withBrowser(engine,async browser=>{
    const page=await browser.newPage({viewport:screens[3]})
    await page.setContent(`<!DOCTYPE html><html lang="ko"><meta charset="utf-8">
      <style>html{overflow:hidden}a{position:fixed;top:610px;left:35px;box-sizing:border-box;
      height:128px;width:235px;padding:48px 16px 0;background:white;font:16px/28px sans-serif}
      a:focus-visible{outline:3px solid blue}</style>
      <a href="#entry"><strong>겨울 작업실</strong></a></html>`)
    const title=page.locator('strong')
    await page.keyboard.press('Tab')
    await settle(page)
    const sample=await focusSample(page)
    assert.equal(sample.visiblePoints,3)
    assert.ok(sample.matchesFocusVisible)
    assert.equal(await title.isVisible(),true)
    assert.deepEqual(await textBounds(title),{fragments:1,inside:0,partial:0})
    await page.addStyleTag({content:'a{top:290px}'})
    assert.deepEqual(await textBounds(title),{fragments:1,inside:1,partial:0})
    await page.addStyleTag({content:'a{height:63px;overflow:hidden}'})
    assert.equal((await textBounds(title)).partial,1)
    await page.addStyleTag({content:'a{height:49px;overflow:hidden}'})
    assert.equal((await textBounds(title)).inside,0)
    await page.close()
  })
})
