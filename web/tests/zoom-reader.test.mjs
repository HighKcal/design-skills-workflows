import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { withBrowser, visit, settle } from '../research/browser.mjs'
import { layout, audit } from '../research/signals.mjs'
import { visibleContrast } from '../research/solid-contrast.mjs'
import { textIntersections } from '../research/text-intersection.mjs'

const root = 'research/framing'
const guard = root + '/guard.jpg'
const address = pathToFileURL(root + '/detail.html').href
const phone = { width: 390, height: 844 }
const sizes = [320, 390, 450, 768, 801, 980, 1024, 1440]
const portrait = n => ({ width: n, height: n <= 390 ? 640 : 900 })
const engines = ['chromium', 'firefox', 'webkit']
const label = async (page, id) => page.locator('#' + id).innerText()
const click = (page, id) => page.locator('#' + id).click()

async function inspect(browser, use, viewport = phone) {
  const page = await browser.newPage({ viewport, locale: 'ko-KR', reducedMotion: 'reduce' })
  const problems = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('request', request => {
    if (!/^(file|blob|data):/.test(request.url())) problems.push(request.url())
  })
  page.setDefaultTimeout(4000)
  try {
    await page.goto(address)
    await page.waitForSelector('#source[src$="guard.jpg"]')
    await settle(page)
    await use(page)
    assert.deepEqual(problems, [])
  } finally { await page.close() }
}

async function extents(page, expected) {
  await settle(page)
  const result = await page.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect()
    const img = document.querySelector('#large'), original = document.querySelector('#source')
    const axes = [img.naturalWidth, img.naturalHeight]
    function rect(view, ref) {
      return [
        (view.left - ref.left) / ref.width, (view.top - ref.top) / ref.height,
        (view.right - ref.left) / ref.width, (view.bottom - ref.top) / ref.height
      ].map((n, i) => Math.min(1, Math.max(0, n)) * axes[i % 2])
    }
    return {
      sameImage: img.currentSrc === original.currentSrc && img.complete && original.complete,
      crop: rect(box('crop'), box('large')), indicator: rect(box('visible'), box('source')),
      selection: rect(box('wanted'), box('source'))
    }
  })
  assert.ok(result.sameImage)
  assert.ok(result.crop.every((v, i) => Math.abs(v - result.indicator[i]) < 0.25),
    JSON.stringify(result))
  if (expected) assert.ok(result.crop.every((v, i) => Math.abs(v - expected[i]) < 0.25),
    JSON.stringify(result))
  return result
}

test('the museum still and the credit are the same item as the enlargement exercise', async () => {
  const bytes = await readFile(guard)
  assert.equal(bytes.length, 180318)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '53e7153940528d4d9f2de3ba5301fe7cbacf569e0accd082d3f0d283944c7444')
  const script = await readFile(root + '/scope.js', 'utf8')
  assert.match(script, /metmuseum\.org\/art\/collection\/search\/24780/)
  assert.match(script, /Metropolitan Museum of Art · 46\.122\.14 · CC0/)
})

for (const engine of engines) {
  test(engine + ' measured zoom, suggested position, return to an example and keyboard', async () => {
    await withBrowser(engine, browser => inspect(browser, async page => {
      const start = await extents(page, [788, 405, 1088, 705])
      assert.ok(start.crop[0] > start.selection[0])
      assert.equal(await label(page, 'amount'), '4×')
      await click(page, 'smaller')
      await extents(page, [738, 355, 1138, 755])
      assert.equal(await label(page, 'result'), '노란 영역이 일부 벗어납니다')
      await click(page, 'adjust')
      await extents(page, [702, 405, 1102, 805])
      assert.equal(await label(page, 'amount'), '3×')
      assert.equal(await label(page, 'result'), '노란 영역 전체가 보입니다')
      await page.locator('#horizontal').focus()
      await page.keyboard.press('ArrowLeft')
      await extents(page, [701.5, 405, 1101.5, 805])
      await page.keyboard.press('End')
      await extents(page, [800, 405, 1200, 805])
      const dropdown = page.locator('#examples')
      for (const key of ['anna', 'swamp', 'moth']) {
        await dropdown.selectOption(key)
        await page.waitForSelector('#source[src$="' + key + '.jpg"]')
        await page.locator('[name="ratio"][value="4:3"]').check()
        await click(page, 'adjust')
        const { crop, selection } = await extents(page)
        assert.ok(crop.every((v, i) => i < 2 ? v <= selection[i] + 0.2 : v >= selection[i] - 0.2))
      }
      await dropdown.selectOption('guard')
      await page.waitForSelector('#source[src$="guard.jpg"]')
      await extents(page, [800, 405, 1200, 805])
      await click(page, 'reset')
      await extents(page, [788, 405, 1088, 705])
      await click(page, 'adjust')
      await extents(page, [702, 405, 1102, 805])
      await click(page, 'back-to-view')
      assert.ok(await page.locator('#smaller').evaluate(button => button === document.activeElement))
    }))
  })
  test(engine + ' local JPEG, region in either direction, invalid file and retained fields', async () => {
    await withBrowser(engine, browser => inspect(browser, async page => {
      const input = page.locator('#upload')
      const file = root + '/photos/anna.jpg'
      await input.setInputFiles(file)
      await page.waitForSelector('#source[src^="blob:"]')
      assert.equal(await page.locator('#examples').inputValue(), 'local')
      assert.match(await label(page, 'credit'), /anna\.jpg/)
      await extents(page, [0, 0, 1300, 865])
      await click(page, 'pick')
      const location = page.locator('#navigator')
      const [x, y] = await location.evaluate(el => [el.clientWidth, el.clientHeight])
      const at = (u, v) => location.click({ position: { x: u * x, y: v * y } })
      await at(.8, .7)
      await at(.8, .7)
      assert.match(await label(page, 'prompt'), /두 번째 점/)
      await at(.4, .2)
      const fields = page.locator('#edit input')
      const coordinates = async () => fields.evaluateAll(elements => elements.map(el => el.valueAsNumber))
      const selected = await coordinates()
      assert.ok(selected.every((v, i) => Math.abs(v - [520, 173, 1040, 606][i]) < 7))
      await click(page, 'adjust')
      const { selection } = await extents(page)
      await fields.nth(0).fill('1200')
      await page.locator('.apply').click()
      assert.match(await label(page, 'input-error'), /작은 좌표/)
      // Scrolling to the validation message can change DOMRect subtraction
      // below a thousandth of an intrinsic pixel. Check the applied box directly.
      const retained = await extents(page)
      assert.ok(retained.selection.every((v, i) => Math.abs(v - selection[i]) < 0.01))
      assert.deepEqual(retained.selection.map(Math.round), selected)
      for (const [i, v] of [512, 282, 858, 422].entries()) await fields.nth(i).fill(String(v))
      await page.locator('.apply').click()
      await click(page, 'adjust')
      assert.equal(await label(page, 'amount'), '3×')
      const url = await page.locator('#source').getAttribute('src')
      await input.setInputFiles({ name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') })
      await page.waitForFunction(() => document.getElementById('notice').textContent.includes('열 수 없습니다'))
      assert.equal(await page.locator('#source').getAttribute('src'), url)
      assert.deepEqual(await coordinates(), [512, 282, 858, 422])
      await input.setInputFiles(guard)
      await page.waitForFunction(prev => document.querySelector('#source').src !== prev, url)
      assert.deepEqual(await coordinates(), [300, 300, 900, 900])
      assert.equal(await page.locator('#examples option[value="local"]').count(), 1)
      assert.equal(await label(page, 'amount'), '1×')
    }))
  })
}

// Regression from a reader who replaced the bird-and-beak exercise with one flower.
for (const engine of engines) {
  test(engine + ' a custom detail never regains the original task on a return visit', async () => {
    await withBrowser(engine, browser => inspect(browser, async page => {
      async function choose(key) {
        await page.locator('#examples').selectOption(key)
        await page.waitForSelector('#source[src$="' + key + '.jpg"]')
      }
      await choose('anna')
      assert.match(await label(page, 'prompt'), /벌새의 눈/)
      await page.locator('[value="4:3"]').check()
      await page.locator('summary').click()
      await click(page, 'pick')
      const nav = page.locator('#navigator')
      const [w, h] = await nav.evaluate(el => [el.clientWidth, el.clientHeight])
      for (const [x, y] of [[.65, .17], [.84, .42]])
        await nav.click({ position: { x: x * w, y: y * h } })
      await click(page, 'adjust')
      const d = await label(page, 'bounds')
      const step = await label(page, 'amount')
      await choose('guard')
      await choose('anna')
      assert.equal(await label(page, 'bounds'), d)
      assert.equal(await label(page, 'amount'), step)
      assert.match(await label(page, 'prompt'), /직접/)
      assert.doesNotMatch(await label(page, 'prompt'), /벌새의 눈/)
      await click(page, 'pick')
      await page.keyboard.press('Escape')
      assert.match(await label(page, 'prompt'), /직접/)
      await click(page, 'reset')
      assert.match(await label(page, 'prompt'), /벌새의 눈/)
    }))
  })
  test(engine + ' each edge of the marked rectangle is checked at a new aspect ratio', async () => {
    await withBrowser(engine, browser => inspect(browser, async page => {
      assert.match(await label(page, 'advice'), /왼쪽 72px.*아래 52px/)
      await click(page, 'adjust')
      await page.locator('[value="4:3"]').check()
      await click(page, 'bigger')
      await extents(page, [702, 455, 1102, 755])
      assert.match(await label(page, 'advice'), /위 2px.*아래 2px/)
      assert.match(await label(page, 'result'), /노란 영역/)
      await page.setViewportSize({ width: 1440, height: 900 })
      await extents(page, [702, 455, 1102, 755])
      await click(page, 'adjust')
      await extents(page, [635 + 1 / 3, 405, 1168 + 2 / 3, 805])
    }))
  })
}

for (const engine of engines) {
  test(engine + ' restoring a fully missed selection and changing the crop in both directions', async () => {
    await withBrowser(engine, browser => inspect(browser, async page => {
      await click(page, 'adjust')
      for (const id of ['horizontal', 'vertical']) {
        await page.locator('#' + id).focus()
        await page.keyboard.press('Home')
      }
      await extents(page, [0, 0, 400, 400])
      assert.match(await label(page, 'result'), /창 밖/)
      await click(page, 'adjust')
      await extents(page, [702, 405, 1102, 805])
      assert.doesNotMatch(await label(page, 'result'), /창 밖/)
    }))
  })

  test(engine + ' slow, failed and obsolete images cannot change the current exercise', { timeout: 20000 }, async () => {
    await withBrowser(engine, browser => visit(browser, root, phone, async page => {
      let resume
      const paused = new Promise(done => { resume = done })
      const began = Promise.withResolvers()
      const done = Promise.withResolvers()
      await page.route('**/photos/anna.jpg', async route => {
        began.resolve()
        await paused
        await route.continue()
        done.resolve()
      })
      await page.route('**/photos/moth.jpg', route => route.abort())
      await page.goto(new URL('detail.html', page.url()).href)
      const select = page.locator('#examples')
      try {
        await page.waitForSelector('#source[src$="guard.jpg"]')
        await select.selectOption('anna')
        await began.promise
        assert.equal(await select.inputValue(), 'guard')
        await extents(page, [788, 405, 1088, 705])
        await select.selectOption('swamp')
        await page.waitForSelector('#source[src$="swamp.jpg"]')
        resume()
        await done.promise
        await page.waitForTimeout(180)
        assert.equal(await select.inputValue(), 'swamp')
        const result = await extents(page)
        await select.selectOption('moth')
        await page.waitForFunction(() => document.getElementById('notice').textContent.includes('열 수 없습니다'))
        assert.equal(await select.inputValue(), 'swamp')
        assert.match(await label(page, 'prompt'), /뒤영벌/)
        assert.match(await label(page, 'credit'), /Mara Koenig/)
        await extents(page, result.crop)
      } finally { resume() }
    }))
  })

  test(engine + ' repeated resizing, modal and field reflow without clipped controls', async () => {
    await withBrowser(engine, browser => inspect(browser, async page => {
      await page.locator('summary').click()
      for (const amount of [100, 200]) {
        await page.evaluate(pct => document.documentElement.style.fontSize = pct + '%', amount)
        for (const width of sizes) {
          await page.setViewportSize(portrait(width))
          await extents(page, [788, 405, 1088, 705])
          const { cut, overflow } = await layout(page)
          assert.equal(overflow, 0)
          assert.deepEqual(cut.filter(el => el.tag !== 'label' || el.text !== '사진'), [])
          const { pairs } = await textIntersections(page.locator('button:visible, label:visible, p:visible, summary:visible, dt, dd'))
          assert.deepEqual(pairs.filter(hit => !hit.insetClip?.some(Boolean)), [])
          const span = await page.locator('#horizontal').boundingBox()
          assert.ok(span.width >= 90, [amount, width, span.width].join('/'))
        }
        await page.setViewportSize(portrait(320))
        await click(page, 'about')
        const dialog = page.getByRole('dialog')
        await settle(page)
        const title = await dialog.locator('h2').evaluate(h => {
          const r = h.getBoundingClientRect()
          return Math.round(r.height / Number.parseFloat(getComputedStyle(h).lineHeight))
        })
        assert.ok(title <= 2, 'No single-character columns in the title')
        assert.ok(await dialog.evaluate(el => el.clientWidth >= el.scrollWidth))
        await page.keyboard.press('Escape')
        assert.ok(await page.locator('#about').evaluate(el => document.activeElement === el))
      }
    }))
  })
}

test('chromium automated checks on the first view, editable fields and help', async t => {
  await withBrowser('chromium', browser => inspect(browser, async page => {
    for (const step of ['first', 'summary', '#adjust', '#about']) {
      if (step !== 'first') await page.locator(step).click()
      const scan = await audit(page)
      assert.deepEqual(scan.violations, [])
      for (const rule of scan.incomplete) {
        assert.equal(rule.id, 'color-contrast')
        const ratios = []
        for (const target of rule.targets) {
          assert.equal(target.length, 1)
          ratios.push(await visibleContrast(page, target[0]))
        }
        const min = Math.min(...ratios)
        t.diagnostic(step + ' incomplete contrast targets ' + ratios.length + ', opaque pairs min ' + min.toFixed(2))
        assert.ok(min >= 4.5)
      }
    }
  }))
})
