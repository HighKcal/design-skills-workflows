import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {inspectLabels} from '../draft/web-craft/scripts/inspect-labels.mjs'
const {settle,withBrowser}=await import(pathToFileURL(resolve('research/browser.mjs')))

// Each narrow card contains the same number. Only the CSS changes.
const cards = [
  ['', false],
  ['contain:layout', false],
  ['overflow:hidden', true],
  ['overflow:clip', true],
  ['contain:paint', true],
  ['contain:layout paint', true],
  ['contain:content', true],
  ['contain:strict', true],
  ['content-visibility:auto', true],
  ['content-visibility:auto;width:9ch', false]
]
const controls = [
  ['<svg width="43" height="40"><text class="v" y="26">138,989</text></svg>', [0], []],
  ['<svg width="160" height="40"><text class="v" y="26">138,989</text></svg>', [], []],
  ['<div class="v" style="width:3ch">138,989</div><div class="v">560</div>', [], [[0,1]]],
  ['<div class="v" style="width:9ch">138,989</div><div class="v">560</div>', [], []]
]
const rows = ['138', '138,989',
  ...cards.map(([css]) => '<article style="'+css+'"><div class="v">138,989</div></article>'),
  ...controls.map(([html]) => html)]
const html = '<!doctype html><style>body{margin:0;font:24px/32px monospace;color:black;background:white}section{display:flex;height:40px}article{width:3ch;height:40px}.v{white-space:nowrap}</style>'+
  rows.map((row,i) => '<section id="r'+i+'">'+row+'</section>').join('')

for (const name of ['chromium','firefox','webkit']) await withBrowser(name, async browser => {
  const page = await browser.newPage({viewport:{width:320,height:640},deviceScaleFactor:1})
  await page.setContent(html)
  await settle(page)
  // Compare each rendered card to a separately rendered short and full value.
  const png = (await page.screenshot()).toString('base64')
  const deltas = await page.evaluate(async ({png,n}) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    const pixels = i => ctx.getImageData(0,i*40,160,40).data.filter((_,k) => k%4===0)
    const refs = [pixels(0),pixels(1)]
    return Array.from({length:n}, (_,i) => {
      const row = pixels(i+2)
      return refs.map(ref => row.filter((v,k) => v!==ref[k]).length)
    })
  }, {png,n:cards.length})
  const inspect = (row,expected) => page.evaluate(inspectLabels,{selector:'#r'+row+' .v',expected})
  const misses = []
  for (const [i,[css,short]] of cards.entries()) {
    assert.equal(deltas[i][short?0:1],0,css)
    assert.ok(deltas[i][short?1:0]>0,css)
    const {clipped,...hints} = await inspect(i+2,1)
    assert.deepEqual(hints,{count:1,unmeasured:[],outside:[],overlaps:[]},css)
    if (short && !clipped.length) misses.push(css)
    else assert.deepEqual(clipped,short?[0]:[],css)
  }
  for (const [i,[,clipped,overlaps]] of controls.entries()) {
    const count = i<2?1:2
    const result = await inspect(2+cards.length+i,count)
    assert.deepEqual(result,{count,unmeasured:[],outside:[],clipped,overlaps})
  }
  console.log(name,browser.version(),'auto Δ [138, 138,989]',deltas[8],'misses',misses)
  if (misses.length) process.exitCode=1
})
