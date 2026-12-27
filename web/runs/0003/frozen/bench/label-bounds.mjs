import assert from 'node:assert/strict'
import {inspectLabels} from '../draft/web-craft/scripts/inspect-labels.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {settle,withBrowser}=await import(pathToFileURL(resolve('research/browser.mjs')))

const style = `<!doctype html><style>
  body { margin: 10px; font: 20px/30px monospace; color: black; background: white }
  figure { position: relative; margin: 0 }
  .bar { width: 80px; height: 40px; overflow: hidden; background: #def }
  figure .value { position: absolute; top: 5px; white-space: nowrap }
  .panel { display: block; overflow: hidden; border-right: 6px solid #ddd; white-space: nowrap }
</style>`

function chart(contained, near) {
  return `<figure>
    <div class="bar" style="position: ${contained ? 'relative' : 'static'}">
      <span class="value" style="left: 100px">120,000</span>
    </div>
    <span class="value" style="left: ${near ? 136 : 210}px">230,900</span>
  </figure>`
}
function panel(type, width) {
  return type === 'svg'
    ? `<svg class="panel" width="${width}" height="40"><text class="value" x="33" y="26">120000</text></svg>`
    : `<div class="panel" style="width: ${width}px"><span class="value" style="margin-left: 33px">120000</span></div>`
}

// Count dark pixels separately, keeping every label in the layout.
// No server, font files, image library or saved screenshots.
async function ink(page, keep) {
  await page.evaluate(keep => document.querySelectorAll('.value').forEach((el, i) => {
    el.style.opacity = i === keep ? '1' : '0'
  }), keep)
  const png = await page.screenshot()
  return new Set(await page.evaluate(async src => {
    const image = new Image()
    image.src = src
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const {data} = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const pixels = []
    for (let i = 0; i < data.length; i += 4) if (data[i] < 128) pixels.push(i / 4)
    return pixels
  }, 'data:image/png;base64,' + png.toString('base64')))
}

let failures = 0
for (const name of ['chromium', 'firefox', 'webkit']) await withBrowser(name, async browser => {
  const page = await browser.newPage({viewport: {width: 320, height: 80}, offline: true, deviceScaleFactor: 1})
  async function check(id, html, expected, clipped, overlaps) {
    await page.setContent(style + html)
    await settle(page)
    const observed = await page.evaluate(inspectLabels, {selector: '.value', expected})
    const pixels = []
    for (let i = 0; i < expected; i++) pixels.push(await ink(page, i))
    const shared = pixels[1] ? [...pixels[0]].filter(p => pixels[1].has(p)).length : 0
    const wanted = {count: expected, unmeasured: [], outside: [], clipped, overlaps}
    let status = 'ok'
    try { assert.deepEqual(observed, wanted) }
    catch (error) {
      if (!(error instanceof assert.AssertionError)) throw error
      status = 'mismatch'
      failures++
    }
    console.log(name, id, status, JSON.stringify({observed, ink: pixels.map(set => set.size), shared}))
    return {pixels, shared}
  }

  const collision = await check('bar-cross', chart(false, true), 2, [], [[0, 1]])
  const clear = await check('bar-clear', chart(false, false), 2, [], [])
  const hidden = await check('bar-contained', chart(true, true), 2, [0], [])
  assert(collision.shared > 10)
  assert.equal(clear.shared, 0)
  assert.deepEqual(clear.pixels[0], collision.pixels[0])
  assert.equal(hidden.pixels[0].size, 0)
  assert.deepEqual(hidden.pixels[1], collision.pixels[1])
  for (const type of ['html', 'svg']) {
    const narrow = await check(type + '-100', panel(type, 100), 1, [0], [])
    const wide = await check(type + '-106', panel(type, 106), 1, [], [])
    const absent = [...wide.pixels[0]].filter(p => !narrow.pixels[0].has(p))
    assert(absent.length > 10)
    assert(absent.every(p => p % 320 >= 110 && p % 320 < 116))
    assert.equal(narrow.pixels[0].size + absent.length, wide.pixels[0].size)
  }
})
console.log('Mismatches:', failures, '/ 21')
if (failures) process.exitCode = 1
