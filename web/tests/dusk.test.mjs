import test from 'node:test'
import assert from 'node:assert/strict'
import {settle, visit, withBrowser} from '../research/browser.mjs'
import {visitFile} from '../research/local-file.mjs'
import {layout, compare} from '../research/surface/dusk.mjs'

const site = 'research/surface/dusk'
const phone = {width:390, height:844}
const small = {width:320, height:640}
const wide = {width:1440, height:900}
const sun = [367,241], gap = [1028,646], spout = [294,425]

async function look(page) {
  await settle(page)
  return page.evaluate(()=>{
    const q = s => document.querySelector(s)
    const box = s => {
      const {left, top, width, height} = q(s).getBoundingClientRect()
      return {left, top, width, height}
    }
    const print = '.detail-view img:not([hidden])'
    const source = '.proof img:not([hidden])'
    return {
      frame:box('.detail-view'), print:box(print),
      file:q(print).getAttribute('src'), pageFile:q(source).getAttribute('src'),
      checked:q('[name=pass]:checked').value, original:q('[name=ink]:checked').value,
      caption:q('.toolbar h2 span').textContent, open:q('dialog').open,
      active:document.activeElement.className, selected:q('.modes [aria-pressed=true]')?.dataset.view
    }
  })
}

function at({left,top,width,height}, [x,y]) {
  return [left+width*x/1200, top+height*y/960]
}
function contains({frame,print}, landmark) {
  const [x,y] = at(print,landmark)
  return x >= frame.left && x < frame.left+frame.width &&
    y >= frame.top && y < frame.top+frame.height
}
function expectPrint(info, key, landmark, absent) {
  assert.equal(info.open,true)
  assert.equal(info.checked,key)
  assert.equal(info.file,key+'.webp')
  assert.equal(info.caption, {pair:'첫 장 겹인쇄', red:'주홍판', blue:'남색판', even:'모서리를 맞춘 장'}[key])
  assert.ok(contains(info,landmark),JSON.stringify(info))
  if (absent) assert.ok(!contains(info,absent),JSON.stringify(info))
}

async function touch(page, issues) {
  const stage = page.locator('.detail-view')
  await page.locator('[name=ink][value=red]+span').tap()
  const {x:left,y:top,width,height} = await page.locator('.proof').boundingBox()
  await page.touchscreen.tap(...at({left,top,width,height},sun))
  const first = await look(page)
  expectPrint(first,'red',sun,gap)
  for (const key of ['pair','blue','red']) {
    await page.locator('[name=pass][value='+key+']+span').tap()
    const shown = await look(page)
    expectPrint(shown,key,sun,gap)
    assert.deepEqual(shown.print,first.print)
  }
  await page.setViewportSize({width:844,height:390})
  expectPrint(await look(page),'red',sun,gap)
  await page.setViewportSize(phone)
  const back = await look(page)
  assert.deepEqual(back.print,first.print)
  await stage.tap()
  const full = await look(page)
  assert.equal(full.selected,'wide')
  for (const mark of [[4,4],[1196,956]]) assert.ok(contains(full,mark))
  await page.touchscreen.tap(...at(full.print,spout))
  const aimed = await look(page)
  expectPrint(aimed,'red',spout,gap)
  assert.ok(Math.abs(at(aimed.print,spout)[0]-phone.width/2)<8)
  await page.locator('.exit').tap()
  await settle(page)
  assert.equal(await page.evaluate(()=>document.activeElement.className),'proof')
  await page.locator('.magnify').tap()
  expectPrint(await look(page),'red',gap,sun)
  await page.keyboard.press('Escape')
  await settle(page)
  assert.equal(await page.evaluate(()=>document.activeElement.className),'magnify')
  assert.deepEqual(issues,[])
}

async function dragAndKeys(page, issues) {
  await page.locator('.detail').click()
  const first = await look(page)
  expectPrint(first,'pair',gap,sun)
  assert.equal(first.active,'exit')
  await page.keyboard.press('Tab')
  assert.equal((await look(page)).active,'detail-view')
  await page.keyboard.press('ArrowLeft')
  const second = await look(page)
  assert.ok(second.print.left-first.print.left > 100)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  const edge = await look(page)
  await page.keyboard.press('ArrowRight')
  assert.deepEqual((await look(page)).print,edge.print)
  const {left,top,width,height}=edge.frame
  const x=left+width*.3,y=top+height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+102,y,{steps:5})
  await page.mouse.up()
  const moved = await look(page)
  assert.ok(Math.abs(moved.print.left-edge.print.left-102)<=1)
  assert.equal(moved.print.top,edge.print.top)
  await page.locator('[name=pass][value=even]+span').click()
  assert.deepEqual((await look(page)).print,moved.print)
  await page.locator('.modes [data-view=sun]').click()
  expectPrint(await look(page),'even',sun,gap)
  await page.keyboard.press('Escape')
  await settle(page)
  assert.equal(await page.evaluate(()=>document.activeElement.className),'detail')
  assert.deepEqual(issues,[])
}

async function compareStories(page, issues) {
  const manuscript=[]
  for(const file of ['index.html','story.html']){
    await page.goto(new URL(file,page.url()).href)
    await settle(page)
    const copy = await page.evaluate(()=>{
      const pieces=[...document.querySelectorAll('p[data-part]')]
      return {
        title:document.querySelector('h1').innerText.trim().replace(/\s/g,''),
        edition:document.querySelector('nav [aria-current]').getAttribute('href'),
        order:pieces.map(el=>el.dataset.part).join(''),
        parts:pieces.map(el=>el.textContent).sort(),
        images:[...document.querySelectorAll('img')].map(i=>[i.naturalWidth,i.naturalHeight])
      }
    })
    assert.equal(copy.edition,file)
    assert.equal(copy.title,'한판만더')
    assert.equal(copy.order,file==='index.html'?'341256':'123456')
    assert.deepEqual(copy.images,Array(7).fill([2400,1920]))
    manuscript.push(copy.parts)
    await page.locator('[name=ink][value=blue]+span').click()
    await page.locator('.detail').click()
    const shown=await look(page)
    expectPrint(shown,'pair',gap,sun)
    assert.equal(shown.original,'blue')
    assert.equal(shown.pageFile,'blue.webp')
    await page.locator('[name=pass][value=even]+span').click()
    const even=await look(page)
    expectPrint(even,'even',gap,sun)
    assert.deepEqual(even.print,shown.print)
    await page.keyboard.press('Escape')
    await settle(page)
    assert.equal(await page.locator('.proof img:visible').getAttribute('src'),'blue.webp')
  }
  assert.deepEqual(manuscript[0],manuscript[1])
  assert.deepEqual(issues,[])
}

for (const engine of ['chromium','firefox','webkit']) {
  test(engine+' uses the tapped point on both the page and the full print',()=>
    withBrowser(engine,b=>visit(b,site,phone,touch,{hasTouch:true})))
  test(engine+' pans with keys and drags from a clamped edge',()=>
    withBrowser(engine,b=>visitFile(b,site,phone,dragAndKeys)))
  test(engine+' opens both editions offline and keeps the page ink separate',()=>
    withBrowser(engine,b=>visitFile(b,site,wide,compareStories)))
}

// Intercept only on the second navigation so the first page can load normally.
async function latePlate(page, issues) {
  const {promise, resolve} = Promise.withResolvers()
  await page.route('**/red.webp', async route => {
    await promise
    await route.continue()
  })
  await page.route('**/even.webp', route => route.abort())
  try {
    await page.goto(new URL('story.html',page.url()).href,{waitUntil:'domcontentloaded'})
    const red = page.locator('[name=ink][value=red]+span')
    await red.click()
    assert.match(await page.locator('.proof .notice:visible').innerText(),/주홍판.*불러오는/)
    assert.equal(await page.locator('.proof [data-ink=pair]').isVisible(),false)
    await page.locator('[name=ink][value=blue]+span').click()
    resolve()
    await settle(page)
    assert.equal(await page.locator('.proof .notice').isVisible(),false)
    assert.equal(await page.locator('.proof img:visible').getAttribute('src'),'blue.webp')
    await page.locator('.detail').click()
    await page.locator('[name=pass][value=even]+span').click()
    await settle(page)
    const notice=page.locator('dialog .notice:visible')
    assert.match(await notice.innerText(),/맞춘 장.*열 수 없습니다/)
    assert.equal(await page.locator('dialog [data-ink=pair]').isVisible(),false)
    await page.locator('[name=pass][value=red]+span').click()
    expectPrint(await look(page),'red',gap,sun)
    assert.equal(await notice.count(),0)
    assert.deepEqual(issues,[])
  } finally {
    resolve()
  }
}

async function keyPath(page,issues) {
  const key = async k => {
    await page.keyboard.press(k)
    await settle(page)
  }
  const name = async () => page.evaluate(()=>{
    const focused = document.activeElement
    const label = focused.tagName==='INPUT' ? focused.nextElementSibling : focused
    const r = label.getBoundingClientRect()
    const s = getComputedStyle(label)
    const pad = Math.max(0,parseFloat(s.outlineOffset)+parseFloat(s.outlineWidth))
    return [focused.value||focused.className, s.outlineStyle,
      r.left>=pad && r.right<=innerWidth-pad && r.top>=pad && r.bottom<=innerHeight-pad,
      label.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]
  })
  await page.goto(new URL('story.html',page.url()).href)
  await settle(page)
  for (let i=0;i<3;i++) await key('Tab')
  assert.deepEqual(await name(),['proof','solid',true,true])
  await key('Tab')
  assert.deepEqual(await name(),['pair','solid',true,true])
  await page.setViewportSize({width:320,height:320})
  await settle(page)
  assert.deepEqual(await name(),['pair','solid',true,true])
  await key('ArrowRight')
  assert.deepEqual(await name(),['red','solid',true,true])
  await page.mouse.wheel(0,-3000)
  await page.waitForFunction(()=>scrollY===0)
  await page.setViewportSize(phone)
  await settle(page)
  assert.equal(await page.evaluate(()=>scrollY),0)
  await key('ArrowRight')
  assert.deepEqual(await name(),['blue','solid',true,true])
  assert.equal(await page.locator('.proof img:visible').getAttribute('src'),'blue.webp')
  await key('Tab')
  assert.deepEqual(await name(),['magnify','solid',true,true])
  await key('Tab')
  assert.deepEqual(await name(),['detail','solid',true,true])
  await key('Enter')
  expectPrint(await look(page),'pair',gap,sun)
  await key('Escape')
  assert.deepEqual(await name(),['detail','solid',true,true])
  assert.deepEqual(issues,[])
}

for (const engine of ['chromium','firefox','webkit']) {
  test(engine+' keeps keyboard focus and its label together unless reading elsewhere',()=>
    withBrowser(engine,b=>visitFile(b,site,{width:841,height:430},keyPath)))
  test(engine+' distinguishes a delayed print from an unavailable one',()=>
    withBrowser(engine,b=>visit(b,site,small,latePlate)))
}

async function swatches(page) {
  const shot = (await page.screenshot()).toString('base64')
  return page.evaluate(async data => {
    const img = new Image()
    img.src = 'data:image/png;base64,'+data
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(img,0,0)
    const source=document.querySelector('.detail-view img:not([hidden])')
    const r=source.getBoundingClientRect()
    return [945,994,1028,1046].map(x=>{
      const a=Math.floor(r.x+x/1200*r.width)
      const b=Math.floor(r.y+646/960*r.height)
      const rgb=ctx.getImageData(a-1,b-1,3,3).data
      return [0,1,2].map(i=>Math.round(rgb.filter((_,j)=>j%4===i).reduce((t,n)=>t+n,0)/9))
    })
  },shot)
}

// At y=646, inspect the belly, its shadow, the gap and the outside line.
// The gap itself is also pale on both individual plates.
async function marks(page,issues) {
  const patterns = {
    pair:['orange','overprint','paper','indigo'],
    even:['orange','overprint','orange','indigo'],
    blue:['paper','indigo','paper','indigo'],
    red:['orange','orange','paper','paper']
  }
  function colour([r,g,b]) {
    if (r>200 && g>175 && b>145) return 'paper'
    if (r>185 && g<120 && b<100) return 'orange'
    if (r<65 && g<80 && b>52 && b>r+20) return 'indigo'
    if (r<50 && g<35 && b<35) return 'overprint'
    return [r,g,b]
  }
  await page.locator('.detail').click()
  for (const [key,expected] of Object.entries(patterns)) {
    await page.locator('[name=pass][value='+key+']+span').click()
    await settle(page)
    assert.deepEqual((await swatches(page)).map(colour),expected,key)
  }
  assert.deepEqual(issues,[])
}

async function enlarged(page,issues) {
  for (const file of ['index.html','story.html']) {
    await page.goto(new URL(file,page.url()).href)
    await page.locator('[name=ink][value=blue]+span').click()
    for (const {width,height} of [small,phone]) for (const zoom of [150,200]) {
      await page.setViewportSize({width,height})
      await page.evaluate(z=>{document.documentElement.style.fontSize=z+'%'},zoom)
      await settle(page)
      const review=async()=>{
        const check=await page.evaluate(layout)
        assert.deepEqual(check.warnings,[])
        assert.equal(check.zoom,zoom===150?'24px':'32px')
      }
      await review()
      if (file==='index.html') {
        const indent=await page.evaluate(()=>{
          const r=s=>document.querySelector(s).getBoundingClientRect()
          const caption=r('.caption span')
          return caption.y>=r('cite').bottom-1 ? caption.x-r('.copy p').x : null
        })
        if (indent!==null) assert.ok(Math.abs(indent)<1)
      }
      await page.locator('.detail').click()
      await page.locator('[name=pass][value=even]+span').click()
      await settle(page)
      await review()
      await page.keyboard.press('Escape')
      await settle(page)
      const result = await compare(page,zoom===200?'bottom':'center',{width:height,height:width})
      assert.deepEqual(result.failures,[])
    }
  }
  assert.deepEqual(issues,[])
}

for (const engine of ['chromium','firefox','webkit']) {
  test(engine+' distinguishes a stripe of paper from each single ink and the registered print',()=>
    withBrowser(engine,b=>visit(b,site,phone,marks)))
  test(engine+' keeps enlarged titles, viewer controls and the line of text after turning',()=>
    withBrowser(engine,b=>visitFile(b,site,small,enlarged)))
}
