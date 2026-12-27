import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, settle, withBrowser } from '../research/browser.mjs'
import { photoExposures } from '../research/framing/exposures.mjs'

const file = new URL('../research/framing/photos/moth.jpg', import.meta.url).href
const other = new URL('../research/framing/photos/anna.jpg', import.meta.url).href
const files = [file, other]
const css = `<!doctype html><html lang="ko"><meta charset="utf-8">
<style>
body {margin:0;background:ivory;color:#31542b}
figure {margin:15px;width:336px;position:relative}
.frame {width:300px;height:130px;border:5px solid #edc66a;background:linen;display:block;
  box-shadow:0 0 5px #385f21;border-radius:17px;object-position:70% 20%;transition:object-position 2s}
em {position:absolute;top:20px;left:10px;background:teal;color:white}
.thumbs {display:flex}
.small {width:88px;height:75px;object-fit:cover;background:lightgray;margin-right:2px}
.badge::before {content:"";background-color:#cec5b3;display:block;width:45px;height:33px}
.cover {position:absolute;inset:0;background:maroon}
</style><body>`
const caption = '<em>두 마리</em><figcaption>오른쪽 날개의 분홍 띠를 찾고 나머지 한 마리와 비교해 보세요.</figcaption>'
const layered = url => `background-image:linear-gradient(120deg,#11220030,#44668811),${url},linear-gradient(linen,snow);
  background-position:top,center,bottom;background-size:auto,cover,auto`
const image = (empty, fit) => empty ? '<div class="frame"></div>' :
  `<img class="frame" src="${file}" alt="나방" style="object-fit:${fit}">`
const poster = empty => `<section class="frame" style="${layered(empty ? 'none' : 'url(' + file + ')')}">이달의 기록</section>`
function html(empty, fit) {
  const tiles = [file, file, other].map(path => empty
    ? '<div class="small"></div>' : '<img class="small" alt="" src="' + path + '">')
  return css + '<div style="height:220px"></div><figure>' +
    (fit === 'background' ? poster(empty) : image(empty, fit)) +
    caption + '</figure><div class="thumbs">' + tiles.join('') + '</div>' +
    '<style>.badge::before{background-size:cover;' +
    (empty ? '' : 'background-image:url("' + other + '")') + '}</style>' +
    '<div class="badge">사진첩</div><label>메모 <input value="노랑"></label>' +
    '<div style="height:700px"></div>'
}
const params = page => ({
  target: page.locator('.frame'), file, files, expected: { label: '두 마리' },
  observe: async page => ({ label: await page.locator('em').innerText() })
})
async function run(browser, use, dpr = 1) {
  const dir = await mkdtemp(join(await outputFolder('.local/tmp'), 'exposure-'))
  const page = await browser.newPage({ viewport: { width: 390, height: 535 }, deviceScaleFactor: dpr })
  try {
    const index = join(dir, 'index.html')
    await writeFile(index, '<!doctype html><title>Test</title>')
    await page.goto(pathToFileURL(index).href)
    const show = async content => {
      await page.setContent(content)
      await page.evaluate(() => scrollTo(0, 174))
      await settle(page)
    }
    await use(page, show)
  } finally {
    await page.close()
    await rm(dir, { recursive: true })
  }
}

for (const name of ['chromium', 'firefox', 'webkit']) for (const dpr of [1, 2]) {
  test(name + ' DPR ' + dpr + ' complete mask matches independent empty frames, including copies and overlays', () =>
    withBrowser(name, browser => run(browser, async (page, show) => {
      for (const fit of ['fill', 'contain', 'cover', 'scale-down', 'none', 'background']) {
        await show(html(false, fit))
        const { original, masked, inventory } = await photoExposures(page, params(page))
        assert.equal(inventory.length, 5)
        assert.equal(inventory.filter(e => e.target).length, 1)
        assert.equal(inventory.find(e => e.target).files[0], 'moth.jpg')
        assert.ok((await page.screenshot()).equals(original), fit + ' restoration')
        await show(html(true, fit))
        const control = await page.screenshot()
        assert.ok(control.equals(masked), fit + ' blank frames')
      }
    }, dpr)))
}

test('matching label or changed pixels elsewhere cannot establish target visibility', () =>
  withBrowser('chromium', browser => run(browser, async (page, show) => {
    await show(html(false, 'cover').replace('</figure>', '<div class="cover"></div></figure>'))
    const base = await page.screenshot()
    await assert.rejects(photoExposures(page, params(page)), /does not contribute/)
    assert.ok((await page.screenshot()).equals(base))
    await assert.rejects(photoExposures(page, { ...params(page), file: other }), /target photo/)
    await assert.rejects(photoExposures(page, { ...params(page), target: page.locator('img') }), /single displayed/)
    await assert.rejects(photoExposures(page, { ...params(page), expected: { label: '틀림' } }), /Different subject/)
    await show(html(false, 'cover').replace(other, other + '?second'))
    await assert.rejects(photoExposures(page, params(page)), /Unregistered raster/)
    await show(html(false, 'cover') + '<canvas style="position:fixed;top:0"></canvas>')
    await assert.rejects(photoExposures(page, params(page)), /non-DOM/)
  })))

test('CSS collision, layout drift or text-only change prevents a false match', () =>
  withBrowser('chromium', browser => run(browser, async (page, show) => {
    await show(html(false, 'cover').replace('object-fit:cover">', 'object-fit:cover;object-position:1px 1px!important">'))
    await assert.rejects(photoExposures(page, params(page)), /not cleared/)
    for (const drift of [
      () => { document.querySelector('input').value = '파랑' },
      () => { document.querySelector('figure').style.marginLeft = '18px' },
      () => { scrollBy(0, 2) },
      () => { document.querySelector('figcaption').textContent = '다른 글' }
    ]) {
      await show(html(false, 'cover'))
      const scenario = params(page)
      let count = 0
      await assert.rejects(photoExposures(page, { ...scenario, observe: async p => {
        if (++count === 3) await p.evaluate(drift)
        return scenario.observe(p)
      } }), /Layout or text drift/)
      assert.equal(await page.evaluate(() => document.adoptedStyleSheets.length), 0)
    }
  })))

test('picture sources are observed after selection, generated copies cannot leak', () =>
  withBrowser('chromium', browser => run(browser, async (page, show) => {
    await show(css + '<figure><picture><source media="(max-width:400px)" srcset="' + file +
      '"><img class="frame" src="' + other + '"></picture>' + caption + '</figure>' +
      '<div style="height:700px"></div>')
    await page.evaluate(() => scrollTo(0, 0))
    const { inventory } = await photoExposures(page, params(page))
    assert.deepEqual(inventory.map(e => e.files), [['moth.jpg']])
    await page.setViewportSize({ width: 460, height: 535 })
    await page.waitForFunction(src => document.querySelector('img').currentSrc === src, other)
    await assert.rejects(photoExposures(page, params(page)), /target photo/)
    const next = await photoExposures(page, { ...params(page), file: other })
    assert.deepEqual(next.inventory.map(e => e.files), [['anna.jpg']])
    await page.addStyleTag({ content: 'em::before {content:url("' + file + '")}' })
    await assert.rejects(photoExposures(page, { ...params(page), file: other }), /Unsupported photo layer/)
  })))
