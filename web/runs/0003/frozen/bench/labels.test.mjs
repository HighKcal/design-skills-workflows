import assert from 'node:assert/strict'
import {test} from 'node:test'
import {chromium,firefox,webkit} from 'playwright'
import {inspectLabels} from '../draft/web-craft/scripts/inspect-labels.mjs'

for(const engine of [chromium,firefox,webkit])test(engine.name()+' label checks and limits',async()=>{
  const browser=await engine.launch()
  try{
    const page=await browser.newPage({viewport:{width:320,height:200},offline:true})
    await page.setContent(`<!doctype html><style>
      body{margin:0;font:20px/30px monospace}
      div{position:absolute;top:15px;left:5px}
      #ghost{opacity:0}
      #fold{top:190px}
      #float{position:fixed;top:120px}
      #rail{position:static;overflow:hidden;height:16px}
      #curtain{position:absolute;inset:0;pointer-events:none;background:#333}
    </style>
    <section id="rail"><div id="float">300</div></section>
    <div id="ghost"><span>400</span></div><div id="fold">500</div><div id="inner"><span>600</span></div>
    <aside id="curtain"></aside>`)
    await page.evaluate(()=>document.fonts.ready.then(()=>undefined))
    const inspect=(selector,expected)=>page.evaluate(inspectLabels,{selector,expected})
    const before=await page.content()
    await assert.rejects(inspect('#missing',1),/expected 1, found 0/)
    await assert.rejects(inspect('div',2),/expected 2, found 4/)
    await assert.rejects(inspect('#inner,#inner span',2),/separate labels/)
    const result=await inspect('div',4)
    assert.deepEqual(result,{count:4,unmeasured:[1],outside:[2],clipped:[],overlaps:[]})
    assert.equal(await page.content(),before)
    // A cover is out of scope. A clean geometry reading must not be treated as proof of visibility.
    const covered=await page.screenshot()
    await page.locator('#curtain').evaluate(el=>el.remove())
    assert.deepEqual(await inspect('div',4),result)
    assert.equal(covered.equals(await page.screenshot()),false)
    await page.close()
  }finally{await browser.close()}
})
