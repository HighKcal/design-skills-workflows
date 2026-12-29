import assert from 'node:assert/strict'
import test from 'node:test'
import {withBrowser} from '../research/browser.mjs'
import {separate} from '../research/identity/split-ink.mjs'

const sample=async(page,css='',label='한<em>별</em>')=>{
  await page.setContent(`<!doctype html><style>
    body{color:black;background:white}
    p{position:relative;font:700 40px/64px "Noto Sans CJK KR",sans-serif}
    em{font-style:normal;color:white;margin-left:24px}
    ${css}
  </style><p>${label}</p>`)
  const html=await page.content()
  try{return await separate(page,'p','em')}
  finally{assert.equal(await page.content(),html)}
}

for(const engine of ['chromium','webkit','firefox']){
  test(engine+' checks the union and rejects inseparable changes',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:300,height:148}})
      const answer=await sample(page)
      assert.deepEqual(answer.issues,[])
      assert.equal(answer.parentEstimate,21)
      assert.equal(answer.childEstimate,1)
      assert.equal(answer.minimum,1)
      assert.deepEqual([answer.pixels.shared,answer.pixels.unmatched],[0,0])
      const hidden=await sample(page,'em{position:absolute;left:0;margin:0;top:0;background:black}')
      assert.equal(hidden.minimum,null)
      const pinned=await sample(page,'em{-webkit-text-fill-color:currentColor}')
      assert.equal(pinned.minimum,null)
      assert.ok(pinned.pixels.unmatched>0)
      await assert.rejects(sample(page,'','한<em>별</em><span>달</span>'),/one text child/)
    })
  })
}
