import test from 'node:test'
import assert from 'node:assert/strict'
import {visit,withBrowser} from '../research/browser.mjs'
import {studio,swatches} from '../research/surface/glazing.mjs'
import {chart,readGlass} from '../research/surface/tints.mjs'

const rgb=swatches.map(s=>s.match(/../g).map(pair=>parseInt(pair,16)))
const solid=color=>swatches.map(()=>[...color,255])

test('a fixed bright highlight changes the nearest swatch, not the applied colour',()=>{
  const lit=color=>color.map(c=>Math.round(c*.68+78))
  const low=solid(lit(rgb[11])), high=solid(lit(rgb[5]))
  const row=readGlass(rgb.map(c=>[...lit(c),255]),low,high)
  assert.ok(row.some(({raw},i)=>raw!==i))
  assert.deepEqual(row.map(r=>r.dye),swatches.map((_,i)=>i))
  assert.throws(()=>readGlass(low,high,low),/calibration/)
  assert.throws(()=>readGlass(high,low,low),/calibration/)
  assert.throws(()=>readGlass(high.slice(1),low,high))
  assert.throws(()=>readGlass(high.with(4,[0,0,0,0]),low,high))
})

test('do not choose the nearest shade when the observed patch is inconclusive',()=>{
  const between=rgb[10].map((c,k)=>Math.round((c+rgb[11][k])/2))
  for(const color of [between,[228,0,240]]){
    const row=readGlass(solid(color),solid(rgb[11]),solid(rgb[5]))
    assert.equal(row[0].dye,null)
  }
})

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' • swap only the drawing, chip, words or overall assignment in received PNGs',()=>
    withBrowser(engine,b=>visit(b,studio,{width:390,height:844},async(page,issues)=>{
      const rows=await chart(page,issues,{engine,width:390},1)
      const proof=rows.filter(r=>r[3]==='proof')
      assert.equal(proof.length,84)
      assert.equal(proof.filter(r=>r[10]!=='-').length,10)
      const pick=key=>proof.filter(r=>r[2]===key).map(r=>r.slice(4))
      assert.deepEqual(pick('cycle0'),pick('again'))
      assert.equal(pick('part')[11][6],'part')
      assert.equal(pick('art')[10][6],'art')
    })))
}
