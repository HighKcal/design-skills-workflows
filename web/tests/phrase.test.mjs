import test from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser} from '../research/browser.mjs'
import {inspectPhrase} from '../research/identity/phrase.mjs'

const icon='<svg aria-hidden="true" width="22" height="22"><path d="M3 1L19 7 2 21Z"/><circle cx="20" cy="20" r="2"/></svg>'
const band='aside{position:absolute;top:36px;left:145px;width:12px;height:72px;pointer-events:none;'
async function probe(page,css='',text='한글'){
  await page.setContent(`<!doctype html><style>
    html,body{margin:0;color:black;background:white}
    p{position:relative;margin:36px 0 0 104px;width:248px;
      font:700 44px/72px "Noto Sans CJK KR",sans-serif}
    ${css}
  </style><main><p>${text}</p></main><aside></aside>`)
  const initial=await page.content()
  const result=await inspectPhrase(page,'p')
  const {phrase:{levels,counts},figures}=result.report
  assert.equal(counts.changed,0)
  assert.equal(levels[0].count,counts.all+counts.partial)
  assert.equal(levels[1].count,counts.all)
  assert.equal(counts.all-counts.extra+counts.duplicate,figures[0].count)
  assert.equal(await page.content(),initial)
  assert.ok((await page.screenshot({fullPage:true})).equals(result.first.before))
  return result
}

for(const engine of ['chromium','webkit','firefox']){
  test(engine+' uses one sample per location including overhangs',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:384,height:144}})
      const {report:plain}=await probe(page)
      assert.equal(plain.phrase.minimum,21)
      assert.equal(plain.phrase.levels[0].low,0)
      const {report:tight}=await probe(page,
        'p{font-style:italic;margin-left:104.03125px;letter-spacing:-8px;background:linear-gradient(90deg,white 66px,black 66px)}')
      assert.equal(tight.local,null)
      assert.ok(tight.phrase.counts.extra>0)
      assert.equal(tight.phrase.minimum,1)
      const {report:ms}=await probe(page,
        'p{font:bold 42px/60px monospace;letter-spacing:-19px;background:linear-gradient(90deg,white 28px,black 28px)}','MMMM')
      assert.equal(ms.weak.ratio,21)
      assert.equal(ms.phrase.minimum,1)
      assert.ok(ms.phrase.counts.extra>0)
    })
  })

  test(engine+' detects changed strokes even when each letter has solid ink',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:384,height:144}})
      const {report:veil}=await probe(page,band+'background:rgb(255 255 255 / 80%)}')
      assert.equal(veil.local,21)
      assert.ok(veil.byGlyph.every(g=>g.stats.at(-1).count>0))
      assert.ok(veil.phrase.counts.lostSolid>0)
      assert.ok(veil.phrase.issues.includes('interaction with other paint'))
      assert.equal(veil.phrase.minimum,null)
      const {painted,bg}=veil.phrase.example
      assert.ok(painted.every(n=>n>=202&&n<=206))
      assert.deepEqual(bg,[255,255,255])
      const {report:under}=await probe(page,
        band+'background:rgb(33 33 33 / 80%);z-index:0}p{z-index:1}')
      assert.equal(under.phrase.counts.lostSolid,0)
      // Changing the underlay can also affect the rasterization of edges.
      assert.ok(under.phrase.levels[0].weakest.ratio<3)
      assert.ok(under.phrase.minimum===null||under.phrase.minimum<3)
    })
  })

  test(engine+' separates breaks and path icons from additional text and failed isolation',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:384,height:216}})
      const {report:marked}=await probe(page,'p::after{content:"";border-bottom:1px solid}',icon+'한<br>글')
      assert.equal(marked.phrase.minimum,21)
      await assert.rejects(inspectPhrase(page,'main:has(p) p'),/without :has/)
      for(const [issue,css,label] of [
        ['nested content','', '한글<span style="color:white">별</span>'],
        ['generated content','p::after{content:"별";position:absolute;left:46px;color:white;background:black}'],
        ['possible clipping','p{width:60px;overflow:hidden;white-space:nowrap}'],
        ['isolation incomplete',band+'background:#ffffffe0}body main+aside{visibility:visible!important}']
      ]){
        const {report:r}=await probe(page,css,label)
        assert.equal(r.phrase.minimum,null,issue)
        assert.ok(r.phrase.issues.includes(issue),issue)
      }
    })
  })
}

// A single location from the recorded Linux Chromium / Noto setup.
test('one channel can reveal a low background that the all-channel check misses',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage({viewport:{width:384,height:144}})
    const {report}=await probe(page,
      'p{background:linear-gradient(black,black) 17px 17px / 1px 1px no-repeat}')
    const [any,all]=report.phrase.levels
    assert.ok(report.phrase.counts.partial>0,'Check the Noto rasterizer and browser version')
    assert.equal(any.weakest.delta,0)
    assert.equal(report.local,21)
    assert.equal(report.phrase.minimum,1)
    assert.equal(all.low,0)
    assert.equal(any.low,1)
    assert.ok(any.weakest.max>0)
    assert.deepEqual([any.weakest.x,any.weakest.y],[121,53])
  })
})
