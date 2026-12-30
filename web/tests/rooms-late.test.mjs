// Run in web/ with ./with-env node --test tests/rooms-late.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile, realpath} from 'node:fs/promises'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {withBrowser} from '../research/browser.mjs'

const site = new URL('../research/specimens/rooms/', import.meta.url)
const types = {html:'text/html; charset=utf-8', js:'text/javascript', css:'text/css', webp:'image/webp'}
const assets = new Map()
for (const name of ['index.html','studio.css','studio.js','dawn.webp','noon.webp','dusk.webp']) {
  const file = fileURLToPath(new URL(name,site))
  assert.equal(await realpath(file),file)
  assets.set(name, await readFile(file))
}

// Gate real HTTP responses instead of routing through Playwright, which changes image caching.
async function visit(browser, query, [width,height], holds, exercise) {
  const waiting = new Map(holds.map(name => [name,[]]))
  const failing = new Set()
  const errors = []
  const server = createServer((req,res) => {
    const name = req.url.slice(1).split('?')[0] || 'index.html'
    if (!assets.has(name)) return res.writeHead(404).end()
    const reply = () => {
      const status = failing.has(name) ? 503 : 200
      res.writeHead(status, {
        'cache-control':'no-store',
        'content-type':types[name.split('.').at(-1)],
        'content-security-policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'"
      }).end(status === 200 ? assets.get(name) : '')
    }
    if (waiting.has(name)) waiting.get(name).push(reply)
    else reply()
  })
  function release(name, status=200) {
    const replies = waiting.get(name)
    assert.ok(replies?.length, 'No pending request for '+name)
    waiting.delete(name)
    if (status === 503) failing.add(name)
    for (const reply of replies) reply()
  }
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  let context
  try {
    context = await browser.newContext({viewport:{width,height}, locale:'ko-KR', serviceWorkers:'block'})
    const page = await context.newPage()
    page.setDefaultTimeout(4000)
    page.on('pageerror', error => errors.push(error.message))
    const url = 'http://127.0.0.1:'+server.address().port+'/'+query
    await page.goto(url,{waitUntil:holds.includes('studio.js')?'commit':'domcontentloaded'})
    await exercise(page,release,() => failing.clear())
    assert.equal(waiting.size,0)
    assert.deepEqual(errors,[])
  } finally {
    try { await context?.close() }
    finally { server.closeAllConnections(); server.close() }
  }
}

const paint = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
const close = '#info button[aria-label="닫기"]'
const patio = '.rooms input[value="1"]'
async function openPending(page) {
  await page.locator(patio).check()
  const inside = new URL(page.url()).searchParams.get('caption') === 'inside'
  assert.match(await page.locator('#caption').innerText(),inside ? /사진을 열면/ : /8월 14:10/)
  await page.locator('#zoom').click()
  assert.equal(await page.locator('#infoTitle').innerText(),'Patio')
  assert.match(await page.locator('.exposure').innerText(),/8월 14:10/)
  assert.match(await page.locator('#picture').innerText(),/불러오는 중/)
  assert.equal(await page.locator('#size').isVisible(),false)
  assert.equal(await page.locator(close).evaluate(e => e === document.activeElement),true)
}

async function settled(page, status) {
  if (status === 200) {
    await page.locator('#size').waitFor()
    await page.locator('#picture img:visible').evaluate(img => img.decode())
  } else {
    await page.locator('#picture').filter({hasText:/열 수 없습니다/}).waitFor()
    assert.equal(await page.locator('#size').isVisible(),false)
  }
}

async function holdClose(page,release,status) {
  await openPending(page)
  const line = page.locator('#list dd').last()
  await line.evaluate(e => e.scrollIntoView({block:'end',behavior:'instant'}))
  await paint(page)
  const reading = () => line.evaluate(el => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const {x,y,width,height} = range.getClientRects()[0]
    const visible = el.contains(document.elementFromPoint(x+width/2,y+height/2))
    return {text:el.textContent, y, visible}
  })
  const before = await reading()
  assert.ok(before.visible,'Last description must be in view before the response')
  const box = await page.locator(close).boundingBox()
  const point = [box.x+box.width/2, box.y+box.height/2]
  const hit = () => page.locator(close).evaluate((button,[x,y]) =>
    button.contains(document.elementFromPoint(x,y)),point)
  assert.ok(await hit(), 'Close must be reachable before the delayed response')
  await page.mouse.move(...point)
  await page.mouse.down()
  release('noon.webp',status)
  await settled(page,status)
  await paint(page)
  const stillOverClose = await hit()
  const after = await reading()
  await page.mouse.up()
  await paint(page)
  const closed = await page.locator('#info').isHidden()
  const focus = await page.evaluate(() => document.activeElement.id)
  assert.deepEqual({stillOverClose, closed, focus}, {stillOverClose:true, closed:true, focus:'zoom'})
  assert.equal(after.text,before.text)
  assert.ok(after.visible && Math.abs(after.y-before.y) <= 1, 'Reading position moved from '+before.y+' to '+after.y)
}

async function photos(page, name, source) {
  async function checkImage(selector) {
    const image = page.locator(selector)
    await image.waitFor()
    const result = await image.evaluate(async el => {
      await el.decode()
      return [new URL(el.currentSrc).pathname, el.naturalWidth]
    })
    assert.deepEqual(result,['/'+source,1600],selector)
  }
  await checkImage('#picture img')
  assert.equal(await page.locator('#infoTitle').innerText(),name)
  assert.doesNotMatch(await page.locator('#picture').innerText(),/열 수 없습니다|불러오는 중/)
  assert.equal(await page.locator('#size').isVisible(),true)
  await page.keyboard.press('Escape')
  await paint(page)
  assert.equal(await page.evaluate(() => document.activeElement.id),'zoom')
  assert.equal(await page.locator('#room').innerText(),name)
  await checkImage('#zoom img:visible')
  await checkImage('.rooms input:checked + img')
  assert.doesNotMatch(await page.locator('.poster .status').textContent(),/열 수 없습니다|불러오는 중/)
}

async function retry(page,release,recover) {
  await openPending(page)
  release('noon.webp',503)
  await settled(page,503)
  await page.keyboard.press('Escape')
  await paint(page)
  assert.match(await page.locator('.poster .status').innerText(),/열 수 없습니다/)
  recover()
  await page.keyboard.press('Enter')
  await settled(page,200)
  await photos(page,'Patio','noon.webp')
}

async function switchRooms(page,release) {
  await openPending(page)
  await page.keyboard.press('Escape')
  await page.locator('#next').click()
  await page.locator('#zoom').click()
  await settled(page,200)
  assert.equal(await page.locator('#infoTitle').innerText(),'Rouge')
  release('noon.webp',503)
  release('dawn.webp')
  await page.waitForLoadState('load')
  await paint(page)
  assert.match(await page.locator('.exposure').innerText(),/11월 18:30/)
  await photos(page,'Rouge','dusk.webp')
}

async function beforeScript(page,release) {
  await page.waitForFunction(() => document.readyState === 'interactive')
  await page.locator(patio).check()
  await page.locator('.times input[value="0"]').check()
  await page.locator('#wide').fill('560')
  const choices = () => page.evaluate(() => ['.rooms :checked','.times :checked','#wide']
    .map(selector => document.querySelector(selector).value))
  assert.deepEqual(await choices(),['1','0','560'])
  const disabledBeforeScript = await page.locator('#zoom').isDisabled()
  release('studio.js')
  await page.waitForLoadState('domcontentloaded')
  assert.deepEqual(await choices(),['1','0','560'])
  release('noon.webp')
  await page.waitForLoadState('load')
  await paint(page)
  assert.deepEqual(await choices(),['1','0','560'])
  assert.ok(disabledBeforeScript, 'Do not offer a zoom action before its handler is ready')
  assert.equal(await page.locator('#zoom').isEnabled(),true)
  assert.equal(await page.locator('#room').innerText(),'Patio')
  assert.match(await page.locator('.sheet').nth(1).locator('dd').first().innerText(), /200 cm 부족/)
  await page.locator('#zoom').click()
  assert.match(await page.locator('#list').innerText(), /09:00–11:00/)
}

for (const engine of ['chromium','webkit','firefox']) {
  test('Room photos during loading · '+engine, async t => withBrowser(engine, async browser => {
    for (const query of ['', '?caption=inside']) {
      const check = (label, size, files, exercise) => t.test(
        (query || 'default')+' '+size.join('×')+' '+label,
        () => visit(browser,query,size,files,exercise))
      for (const size of [[320,640],[320,844],[390,844],[1366,820]]) {
        for (const status of [200,503]) {
          await check('hold close · '+status,size,['noon.webp'],(page,release) => holdClose(page,release,status))
        }
      }
      await check('reopen after 503',[320,640],['noon.webp'],retry)
      await check('ignore late responses for prior rooms',[1366,820],['noon.webp','dawn.webp'],switchRooms)
      await check('edit before script arrives',[320,640],['studio.js','noon.webp'],beforeScript)
    }
  }))
}
