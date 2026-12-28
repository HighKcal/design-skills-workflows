import assert from 'node:assert/strict'
import test from 'node:test'
import { settle, withBrowser } from '../../browser.mjs'
import { audit, layout } from '../../signals.mjs'
import { paintExtent } from '../../paint.mjs'
import { textBounds } from '../../text-visibility.mjs'
import { textIntersections } from '../../text-intersection.mjs'
import { cases, colorProbe, hideImage, settings, show } from './fixture.mjs'

// Deliberately narrow. Here both text elements contain just a single plain text node.
const fields = ['#title','#price']
async function geometry(page) {
  return page.evaluate(selectors => {
    const image = document.querySelector('img').getBoundingClientRect()
    const lines = selectors.map(selector => {
      const node = document.querySelector(selector)
      const range = new Range()
      range.selectNodeContents(node)
      return [...range.getClientRects()].map(({x,y,width,height}) => {
        const dy = Math.min(y+height,image.bottom)-Math.max(y,image.top)
        const dx = Math.min(x+width,image.right)-Math.max(x,image.left)
        return { x,y,width,height, overlap:dy>0 ? Math.max(dx,0) : 0,
          hit:document.elementFromPoint(x+4,y+height/2)?.localName }
      })
    })
    return { image:image.toJSON(), lines }
  },fields)
}

async function ink(page) {
  const values = []
  for (const field of fields) values.push(await paintExtent(page,page.locator(field),[16]))
  return values
}

// Hide only the picture. Preserve the space it occupied and check that the page comes back.
async function compare(page, before) {
  const original = await page.screenshot()
  const shown = await ink(page)
  const style = await hideImage(page)
  let hidden
  try {
    assert.equal(await page.locator('img').isVisible(),false)
    const stripHits = data => data.lines.flat().map(({hit,...rest}) => rest)
    const after = await geometry(page)
    assert.deepEqual(after.image,before.image)
    assert.deepEqual(stripHits(after),stripHits(before))
    hidden = await ink(page)
  } finally {
    await style.evaluate(node => node.remove())
    await settle(page)
  }
  assert.deepEqual(await geometry(page),before)
  const restored = original.equals(await page.screenshot())
  return { shown,hidden,restored }
}

// These cases share the same two strips. Changing only the ink can distinguish
// a solid cover from a matching background. Partial strokes can change too.
async function colorResponse(page, {lines,image}) {
  const changes = []
  for (const [{x,y,height,overlap:width}] of lines) {
    assert.ok(x>=image.left && x+width===image.right && y>=image.top && y+height<=image.bottom)
    const clip = {x,y,width,height}
    const normal = await page.screenshot({clip})
    const tinted = await page.screenshot({clip,style:colorProbe})
    assert.ok(normal.equals(await page.screenshot({clip})))
    changes.push(!normal.equals(tinted))
  }
  return changes
}

for (const engine of ['chromium','firefox','webkit']) test(engine, async t => {
  await withBrowser(engine,async browser => {
    t.diagnostic(browser.version())
    for (const [id,mode] of Object.entries(cases)) await t.test(id+' '+mode, async t => {
      const page = await browser.newPage(settings)
      try {
        await show(page,mode)
        assert.deepEqual(await layout(page),{overflow:0,cut:[]})
        assert.deepEqual(await textIntersections(page.locator('img,h2,p')),
          {blocks:3,withText:2,pairs:[]})
        for (const field of fields) {
          assert.ok(await page.locator(field).isVisible())
          const bounds = await textBounds(page.locator(field))
          assert.equal(bounds.partial,mode==='overflow' ? 1 : 0)
          assert.equal(bounds.fragments,bounds.inside+bounds.partial)
        }
        const before = await geometry(page)
        const widths = before.lines.map(line => line.map(rect => rect.overlap))
        const hits = before.lines.map(line => line[0].hit)
        const apart = ['fit','clip','overflow'].includes(mode)
        assert.deepEqual(widths,apart ? [[0],[0]] : mode==='wrap' ? [[16,0],[0]] : [[16],[12]])
        if (['cover','transparent'].includes(mode)) assert.deepEqual(hits,['img','img'])
        if (['caption','through','same-ink'].includes(mode)) assert.deepEqual(hits,['h2','p'])

        const { shown,hidden,restored } = await compare(page,before)
        let color
        if (['caption','cover','through','same-ink','faint','partial'].includes(mode)) {
          color = await colorResponse(page,before)
          const changed = !['cover','through'].includes(mode)
          assert.deepEqual(color,[changed,changed])
        }
        const checks = await audit(page)
        const title = mode==='wrap' ? '비 오는 날의 서점과 오래된 극장 앞에서' : '비 오는 날의 서점'
        await page.getByRole('button',{name:'한 권 담기'}).click()
        assert.equal(await page.locator('output').innerText(),title+' · 18,600원 한 권 담음')
        const compact = e => e.status==='pixels-changed'
          ? [e.left,e.count,e.levels[0].extent?.left,e.levels[0].extent?.count] : e.status
        t.diagnostic(JSON.stringify({widths,hits,color,shown:shown.map(compact),hidden:hidden.map(compact),
          restored,violations:checks.violations.map(e=>e.id),incomplete:checks.incomplete.map(e=>e.id)}))

        assert.ok(restored)
        for (const e of [...hidden,shown[0]]) assert.equal(e.status,'pixels-changed')
        if (mode==='faint' && shown[1].status==='inconclusive') {
          t.skip('Price paint did not restore. No conclusion for this pair.')
          return
        }
        assert.equal(shown[1].status,'pixels-changed')
        for (const [i,normal] of shown.entries()) {
          const bare = hidden[i]
          if (['cover','through','partial'].includes(mode)) {
            assert.ok(normal.left>bare.left && normal.count<bare.count)
          } else if (mode==='wrap' && i===0) {
            assert.equal(normal.left,bare.left)
            assert.ok(normal.count<bare.count)
          } else if (mode==='faint' || mode==='same-ink') {
            // Raw extents can retain weak pixels here. Level 16 illustrates sensitivity only.
            assert.ok(normal.levels[0].extent.left>bare.levels[0].extent.left)
          } else if (mode==='caption') {
            assert.equal(normal.left,bare.left)
          } else {
            assert.deepEqual(normal,bare)
          }
        }
      } finally { await page.close() }
    })
  })
})
