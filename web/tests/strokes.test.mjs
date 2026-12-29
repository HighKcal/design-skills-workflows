import test from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser} from '../research/browser.mjs'
import {inspectBackground} from '../research/identity/backdrop.mjs'
import {compareStrokes,inspectStrokes} from '../research/identity/strokes.mjs'

for(const engine of ['chromium','firefox','webkit']) {
  test(engine+' separates text-local changes from unrelated paint', async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:320,height:480}})
      await page.setContent(`<!doctype html><style>
        body{margin:0;color:black;background:white}
        p{width:4ch;font:bold 40px/64px monospace;background:linear-gradient(90deg,white 2ch,black 2ch)}
        div{height:100px;background:navy}
      </style><p>1234</p><div></div>`)
      const {report,first}=await inspectStrokes(page,'p')
      assert.equal(report.local,1)
      assert.equal(report.issues.length,0)
      assert.ok(report.figures[0].low>0)
      assert.ok(report.figures[3].low>0)
      assert.ok(report.figures[0].count>report.figures[3].count)
      for(const {stats,segment} of report.byGlyph) {
        assert.equal(stats[0].weakest.ratio,segment<='2'?21:1)
        assert.equal(stats[0].low,segment<='2'?0:stats[0].count)
      }
      await page.locator('div').evaluate(el=>el.style.background='red')
      const shot=()=>inspectBackground(page,['p'],{includeMasks:true})
      const other=await shot()
      assert.ok(!other.before.equals(first.before))
      assert.equal((await compareStrokes(page,first,other)).local,1)
      await page.locator('p').evaluate(el=>el.style.background='white')
      const changed=await compareStrokes(page,first,await shot())
      assert.ok(changed.issues.includes('pixels changed'))
      assert.equal(changed.local,null)
      await page.locator('p').evaluate(el=>el.style.opacity='.75')
      await assert.rejects(compareStrokes(page,first,await shot()),/target changed/)
      const {report:dim}=await inspectStrokes(page,'p')
      assert.ok(dim.issues.includes('compositing'))
      assert.equal(dim.local,null)
      // Glyphs extend beyond the ranges. At the right the paint is black
      // on black, invisible to an inspection limited to the ranges.
      await page.setContent(`<!doctype html><style>
        p{color:black;font:bold 42px/60px monospace;letter-spacing:-19px;
          background:linear-gradient(90deg,white 28px,black 28px)}
      </style><p>MMMM</p>`)
      const {report:shared}=await inspectStrokes(page,'p')
      assert.ok(shared.unassigned>0)
      assert.ok(shared.example.some(x=>x.bg.every(c=>c===0)))
      assert.ok(shared.issues.includes('unassigned ink'))
      assert.equal(shared.weak.ratio,21)
      assert.equal(shared.issues.includes('shared pixels'),shared.byGlyph.some(g=>g.overlaps>0))
      assert.equal(shared.local,null)
    })
  })
}
