import assert from 'node:assert/strict'
import test from 'node:test'
import {withBrowser} from '../research/browser.mjs'
import {inspectBackground} from '../research/identity/backdrop.mjs'

const specimen=`<!doctype html><html lang="ko"><style>
  body{margin:0;background:#fff;color:#000;font: bold 40px/1.4 monospace}
  p{position:relative;margin:0;width:6ch}
  #band{background:linear-gradient(to right,white 2ch,black 2ch)}
  #cut::before{content:"";position:absolute;inset:0 auto 0 0;width:1ch;background:white}
  #dim{opacity:.8}
  #clear{color:transparent}
  #veil::after{content:"";position:absolute;inset:0;background:rgba(255,255,255,.75)}
  #indent{transform:translateX(10px)}
</style>
<p id="plain">1234</p>
<p id="band">1234</p>
<p id="cut">1234</p>
<p id="dim">1234</p>
<p id="clear">1234</p>
<p id="parent"><b>1234</b></p>
<p id="veil">1234</p>
<p id="indent">1234</p>`

for(const engine of ['chromium','webkit','firefox']) {
  test(engine+' measures ink on its own background and leaves missing evidence open',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:390,height:700}})
      await page.setContent(specimen)
      const selectors=['plain','band','cut','dim','clear','parent','veil','indent'].map(s=>'#'+s)
      const {stable,rows}=await inspectBackground(page,selectors)
      assert.equal(stable,true)
      const [plain,band,cut,dim,clear,parent,veil,indent]=rows
      assert.equal(plain.minimum,21)
      assert.equal(band.minimum,1)
      assert.deepEqual(band.glyphs.map(g=>g.weakest.ratio),[21,21,1,1])
      assert.deepEqual(cut.missing,['1'])
      assert.deepEqual(parent.glyphs,[])
      assert.ok(veil.effects.includes('no exact ink'))
      for(const row of [cut,dim,clear,parent,veil,indent])
        assert.equal(row.minimum,null,row.selector)
      await assert.rejects(inspectBackground(page,['p']),/unique text target/)
    })
  })
}
