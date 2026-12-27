// Run from web/ with ./with-env node research/diagrams/probe.mjs
import { outputFolder } from '../browser.mjs'
import { mkdtemp } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { mount } from './fixture.mjs'

import { chromium, firefox, webkit } from 'playwright'
const engines = {chromium,firefox,webkit}
const demo = process.argv.includes('--samples') ?
  await mkdtemp(await outputFolder('work/diagram-checks') + '/samples-') : null
if (demo) console.log('State II samples:',demo)
const standard = '<!DOCTYPE html><html lang="ko"><body></body></html>'
const reference = {
  bars: [
    ['A 20% · B 80%', [20,80]], ['A 70% · B 30%', [70,30]], ['A 40% · B 60%', [40,60]],
  ],
  path: [['출구 A','A'], ['출구 B','B'], ['출구 A','A']],
}

// Runs on a separate blank page. Read only final RGB pixels, screen locations of
// the printed A/B labels, and the frame key. Never read chart drawing commands.
async function inspect({ png, labels, key, graph }) {
  const img = new Image()
  img.src = 'data:image/png;base64,' + png
  await img.decode()
  const w = img.width, h = img.height
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.drawImage(img,0,0)
  const pixels = ctx.getImageData(0,0,w,h).data
  const same = b => !!b && pixels.length === b.length && pixels.every((v,i) => v === b[i])
  const bank = window.bank ??= {}
  const changed = !same(bank.last)
  bank.last = pixels
  const exact = same(bank[key] ??= pixels)
  const mask = new Uint8Array(w*h)
  for (let i=0; i<mask.length; i++) {
    const p = 4*i
    mask[i] = Math.max(...[0,1,2].map(k => Math.abs(pixels[p+k] - pixels[k]))) > 90 ? 1 : 0
  }
  const vertical = Math.abs(labels[0].x-labels[1].x) > Math.abs(labels[0].y-labels[1].y)
  const N = vertical ? h : w
  const pos = (distance,cross) => vertical
    ? Math.floor(cross*w)+(h-1-distance)*w : distance + Math.floor(cross*h)*w
  const lane = labels.map(l => vertical ? l.x : l.y)
  if (graph) {
    const read = lane.map(v => {
      // Fractional CSS crop can include one extra strip of paper at the origin.
      let n=(!mask[pos(0,v)] && mask[pos(1,v)]) ? 1 : 0
      while (n<N && mask[pos(n,v)]) n++
      return Math.round(n*1000/N)/10
    })
    return {read,changed,exact}
  }
  const q = []
  function visit(i) {
    if (mask[i] === 1) {
      mask[i] = 2
      q.push(i)
    }
  }
  visit(pos(Math.floor(0.08*N),0.5))
  for (let k=0;k<q.length;k++) {
    const i=q[k]
    if (i%w) visit(i-1)
    if (i%w < w-1) visit(i+1)
    if (i>=w) visit(i-w)
    if (i<w*(h-1)) visit(i+w)
  }
  const read = lane.map((v,i) =>
    mask[pos(Math.floor(0.92*N),v)] === 2 ? 'AB'[i] : '').join('') || '∅'
  return {read,changed,exact}
}

async function experiment(browser, viewport) {
  const context = await browser.newContext({
    viewport,deviceScaleFactor:1,locale:'ko-KR',offline:true,reducedMotion:'reduce',
  })
  try {
    const page = await context.newPage(), reader = await context.newPage()
    page.setDefaultTimeout(5000)
    await page.setContent(standard)
    const problems = []
    page.on('pageerror', e => problems.push(e.message))
    const lines = []
    for (const [task, states] of Object.entries(reference)) {
      const graph = task === 'bars'
      const variants = [
        ['SVG',false,false,'ok'],
        ['Canvas',true,true,'ok'],
        ['HTML',false,true,'ok'],
        ['SVG',false,false,'alternate'],
        ['SVG',false,false,'miskey'],
        ['SVG',false,false,'swap'],
        ['HTML',false,true,graph ? 'bias' : 'fork'],
        ['SVG',false,false,'cover'],
        ['Canvas',true,true,'stale'],
      ]
      for (const [renderer,upright,reversed,fault] of variants) {
        await page.evaluate(mount,{task,renderer,upright,reversed,fault})
        const plot = page.getByRole('img')
        let captionOK=true, changes=true, always=true, template=true, semantics=true
        let last
        const results = []
        for (const step of [0,1,2,0]) {
          const name = ['I','II','III'][step]
          const button = page.getByRole('button',{name,exact:true})
          if (last) await button.click()
          const [caption,expected] = states[step]
          const box = await plot.boundingBox()
          const labels = []
          for (const label of ['A','B']) {
            const rect = await page.getByText(label,{exact:true}).boundingBox()
            labels.push({x:(rect.x+rect.width/2-box.x)/box.width, y:(rect.y+rect.height/2-box.y)/box.height})
          }
          captionOK &&= (await button.getAttribute('aria-pressed')==='true'
            && await page.locator('output').innerText()===caption
            && await plot.getAttribute('aria-label')===caption)
          if (demo && step === 1 && viewport.width === 320) {
            const base = [browser.browserType().name(),task,renderer,fault].join('-')
            await page.screenshot({path:demo+'/'+base+'.png',fullPage:true})
          }
          const png = (await plot.screenshot({scale:'css'})).toString('base64')
          const {read,changed,exact} = await reader.evaluate(inspect,{
            png,labels,key:task+step,graph,
          })
          results.push(graph ? read.join('/') : read)
          if (last) {
            always &&= changed
            changes &&= caption === last || changed
          }
          template &&= exact
          semantics &&= graph
            ? read.every((n,i) => Math.abs(n-expected[i])<=1.5) : read === expected
          last = caption
        }
        const row = [task,renderer,fault,captionOK,changes,always,template,semantics,results.join(' → ')]
        console.log(row.map(x => typeof x==='boolean' ? (x ? '+' : '-') : x).join('  '))
        lines.push(row)
      }
    }
    assert.deepEqual(problems,[])
    const valid = row => ['ok','alternate'].includes(row[2])
    const good = lines.filter(valid), bad = lines.filter(row => !valid(row))
    for (const [i,test] of ['text','change-if-needed','always-change','raster','readback'].entries()) {
      const accepted = row => row[3] && row[3+i]
      console.log(test,'wrong passed',bad.filter(accepted).length+'/'+bad.length,
        'valid rejected',good.filter(row => !accepted(row)).length+'/'+good.length)
    }
    for (const [task,renderer,fault,caption,changes,always,template,semantics] of lines) {
      const key = [task,renderer,fault].join('/')
      assert.equal(caption,true,key)
      assert.equal(changes,fault!=='stale',key)
      assert.equal(always,task==='bars' && fault!=='stale',key)
      const recovered = fault === 'ok' || fault === 'miskey'
      assert.equal(template,renderer==='SVG' && recovered,key)
      assert.equal(semantics,recovered,key)
    }
  } finally { await context.close() }
}

const intrinsic = process.argv.includes('--intrinsic')
const requested = process.argv.slice(2).filter(arg => !['--intrinsic','--samples'].includes(arg))
const names = requested.length ? requested : ['chromium','firefox','webkit']
for (const engine of names) {
  assert.ok(Object.hasOwn(engines,engine),'Unknown browser '+engine)
  const browser = await engines[engine].launch({headless:true})
  try {
    for(const viewport of [{width:320,height:640},{width:1440,height:900}]) {
      console.log(engine,browser.version(),viewport)
      if (!intrinsic) console.log('task  renderer  fault  text  change-if-needed  always-change  raster  readback  observed')
      if (intrinsic) {
        const page = await browser.newPage({offline:true,viewport,locale:'ko-KR'})
        for (const test of ['blank','doctype','explicit']) {
          if (test === 'doctype') await page.setContent(standard)
          const fault = test === 'explicit' ? 'ok' : 'intrinsic'
          await page.evaluate(mount,{task:'bars',renderer:'SVG',fault})
          await page.getByRole('button',{name:'II',exact:true}).click()
          const box = await page.getByRole('img').boundingBox()
          const output = await page.locator('output').boundingBox()
          console.log(test,await page.evaluate(() => document.compatMode),box.width,box.height,'output y',output.y)
        }
        await page.close()
      } else await experiment(browser,viewport)
    }
  } finally { await browser.close() }
}
