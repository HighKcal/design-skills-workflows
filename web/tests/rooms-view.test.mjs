import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { visit, withBrowser, settle } from '../research/browser.mjs'
import { watchDownloads } from '../research/downloads.mjs'
import { textIntersections } from '../research/text-intersection.mjs'

const rooms = 'research/specimens/rooms'
const mobile = { width: 390, height: 844 }
const names = ['Window', 'Patio', 'Rouge']
const examples = [
  '6월 09:20 · 맑음 · 창빛과 보조광',
  '8월 14:10 · 맑음 · 역광과 보조광',
  '11월 18:30 · 암막 · 스폿과 보조광'
]
const words = [
  '.mast a',
  '.mast button',
  '.current-caption>span',
  '.rooms label',
  '.turn .number',
  'h1',
  '.quick span',
  '.quick strong',
  '#copy',
  '.about dt',
  '.about dd',
  '#details',
  '.times legend',
  '.times label',
  '.cost span',
  '.cost strong',
  '#light',
  '.about .primary',
  '.intro p',
  '.intro h2',
  '.editor label',
  '#flip',
  '#help',
  '.key>span',
  '.sheet h3',
  '.sheet strong',
  '.dimension',
  '.result>p',
  '.result dt',
  '.result dd',
  '.sheet button',
  '.fine p',
  '.fine .note',
  'footer span',
  'footer p',
  'footer a'
].join(',')

async function setSize(p, width, height, font) {
  await p.setViewportSize({ width, height })
  await p.evaluate((size) => (document.documentElement.style.fontSize = size + '%'), font)
  await settle(p)
}

async function at(p, selector) {
  const button = p.locator(selector)
  await button.evaluate((b) => b.scrollIntoView({ block: 'center' }))
  await settle(p)
  const { x, y, width, height } = await button.boundingBox()
  return [x + width / 2, y + height / 2]
}

// Act at fixed coordinates. Never let the driver find the button again between selections.
async function turn(p, inside, index, point) {
  await p.mouse.click(...point)
  await settle(p)
  assert.equal(await p.locator('#room').innerText(), names[index])
  assert.equal(await p.locator('#figure').textContent(), names[index])
  assert.equal(
    await p.locator('#caption').innerText(),
    inside ? '사진을 열면 연출 시각과 빛을 볼 수 있습니다.' : '연출 예시 · ' + examples[index]
  )
  const box = await p.locator('#next').boundingBox()
  assert.ok(Math.abs(box.y + box.height / 2 - point[1]) < 1, 'next button moved')
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  const { pairs } = await textIntersections(p.locator(words))
  assert.deepEqual(pairs, [])
}

async function focus(p, selector) {
  await settle(p)
  const state = await p.locator(selector).evaluate((el) => {
    const a = document.activeElement
    const target = el.closest('label') || el
    const r = target.getBoundingClientRect()
    const c = getComputedStyle(target)
    const center = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return {
      focused: a === el,
      hit: target.contains(center),
      fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
      ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0
    }
  })
  assert.deepEqual(
    state,
    { focused: true, hit: true, fits: true, ring: true },
    selector + ' at ' + JSON.stringify(p.viewportSize())
  )
}
async function tabTo(p, selector) {
  for (let i = 0; i < 18; i++) {
    if (await p.locator(selector).evaluate((el) => el === document.activeElement)) return focus(p, selector)
    await p.keyboard.press('Tab')
  }
  assert.fail('unreachable ' + selector)
}
async function held(p, key = 'Enter') {
  await p.keyboard.down(key)
  try {
    await wait(500)
    await p.keyboard.down(key)
  } finally {
    await p.keyboard.up(key)
  }
  await settle(p)
}

async function center(p) {
  await settle(p)
  return p.locator('#picture').evaluate((f) => {
    const a = f.querySelector('img').getBoundingClientRect(),
      r = f.getBoundingClientRect()
    const clip = f.closest('dialog').getBoundingClientRect()
    const bar = f.closest('dialog').querySelector('.bar').getBoundingClientRect()
    return {
      x: r.left + f.clientWidth / 2 - a.left,
      y: r.top + f.clientHeight / 2 - a.top,
      width: a.width,
      height: a.height,
      visible: r.bottom <= clip.bottom + 1 && r.top >= bar.bottom - 1
    }
  })
}
function samePoint(actual, x, y, tolerance = 2) {
  assert.equal(actual.width, 1600)
  assert.equal(actual.height, 1152)
  assert.ok(actual.visible)
  assert.ok(
    Math.abs(actual.x - x) <= tolerance && Math.abs(actual.y - y) <= tolerance,
    JSON.stringify({ actual, x, y })
  )
}

async function zoomWithKeys(p, w, h) {
  await tabTo(p, '#zoom')
  await held(p)
  await focus(p, '#info button[aria-label]')
  await p.keyboard.press('Shift+Tab')
  await focus(p, '#size')
  await p.keyboard.press('Enter')
  await focus(p, '#picture')
  samePoint(await center(p), 800, 576)
  await p.keyboard.press('ArrowRight')
  await wait(350)
  const point = await center(p)
  assert.ok(point.x > 800)
  for (const [width, height] of [
    [h, w],
    [w, h]
  ]) {
    await p.setViewportSize({ width, height })
    await wait(150)
    samePoint(await center(p), point.x, point.y)
    await focus(p, '#picture')
  }
  await p.keyboard.press('Escape')
  await focus(p, '#zoom')
  await p.keyboard.press('Tab')
  await focus(p, '[name=room][value="0"]')
  await p.keyboard.press('ArrowRight')
  await focus(p, '[name=room][value="1"]')
  assert.equal(await p.locator('#room').innerText(), 'Patio')
  await tabTo(p, '#details')
  await p.keyboard.press('Enter')
  await focus(p, '#info button[aria-label]')
  assert.equal(await p.locator('.exposure').innerText(), '연출 예시 · ' + examples[1])
  await held(p)
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await focus(p, '#details')
  await p.keyboard.press('Tab')
  await focus(p, '[name=hour][value="1"]')
  await p.keyboard.press('ArrowLeft')
  await focus(p, '[name=hour][value="0"]')
  assert.match(await p.locator('#light').innerText(), /아치 뒤 창/)
}

async function readMemo(p) {
  // Each visible interval of content must touch the previous one, even when the
  // sticky actions and heading take more than half of the available height.
  const visible = () =>
    p.locator('#pad').evaluate((d) => {
      const covered = (el) =>
        getComputedStyle(el).position === 'sticky' ? el.getBoundingClientRect().height : 0
      return {
        top: d.scrollTop + covered(d.querySelector('.bar')),
        bottom: d.scrollTop + d.clientHeight - covered(d.querySelector('.receive')),
        start: d.scrollTop <= 1,
        end: d.scrollHeight - d.clientHeight - d.scrollTop <= 1
      }
    })
  let current = await visible()
  assert.ok(current.start)
  for (const direction of [1, -1]) {
    for (let i = 0; i < 24 && !(direction === 1 ? current.end : current.start); i++) {
      await p.keyboard.press(direction === 1 ? 'PageDown' : 'PageUp')
      await wait(340)
      const next = await visible()
      const [a, b] = direction === 1 ? [current, next] : [next, current]
      assert.ok(a.top < b.top && a.bottom >= b.top, JSON.stringify({ a, b }))
      current = next
    }
    assert.ok(direction === 1 ? current.end : current.start)
  }
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  test(engine + ' keeps the next room under the pointer and separates the two captions', async () => {
    await withBrowser(engine, async (browser) => {
      for (const inside of [false, true])
        await visit(
          browser,
          rooms,
          mobile,
          async (p, issues) => {
            for (const w of [320, 390, 768, 1440, 360, 384, 385, 640, 673, 865, 980, 1073, 1201, 1280, 1600]) {
              const h = w === 640 ? 320 : w === 320 ? 640 : w === 390 ? 844 : 900
              for (const font of [320, 390, 768, 1440].includes(w) ? [100, 125, 150, 200] : [100]) {
                await setSize(p, w, h, font)
                const point = await at(p, '#next')
                for (const n of [1, 2, 0]) await turn(p, inside, n, point)
              }
            }
            const [x, y] = await at(p, '#prev')
            await p.mouse.move(x, y)
            await p.mouse.down()
            await p.mouse.move(1, 1)
            await p.mouse.up()
            await settle(p)
            assert.equal(await p.locator('#room').innerText(), 'Window')
            for (const name of ['Rouge', 'Patio', 'Window']) {
              await p.mouse.click(x, y)
              assert.equal(await p.locator('#room').innerText(), name)
            }
            assert.deepEqual(issues, [])
          },
          { entryQuery: inside ? { caption: 'inside' } : {} }
        )
    })
  })

  test(engine + ' turns a magnified photograph with the keyboard and returns to the caller', async () => {
    await withBrowser(engine, async (browser) => {
      for (const [width, height, font] of [
        [320, 640, 100],
        [390, 844, 100],
        [640, 320, 100],
        [1440, 900, 100],
        [320, 640, 200],
        [390, 844, 200],
        [768, 900, 150]
      ]) {
        await visit(browser, rooms, { width, height }, async (p, issues) => {
          await setSize(p, width, height, font)
          await zoomWithKeys(p, width, height)
          assert.deepEqual(issues, [])
        })
      }
    })
  })

  test(engine + ' keeps a chosen point when dragging, stepping down to a plan and returning', async () => {
    await withBrowser(engine, async (b) =>
      visit(b, rooms, mobile, async (p, issues) => {
        await p.click('#next')
        await p.click('#zoom')
        await p.locator('#picture img').waitFor()
        const img = await p.locator('#picture img').boundingBox()
        const x = Math.round(img.x + img.width * 0.61),
          y = Math.round(img.y + img.height * 0.47)
        await p.mouse.click(x, y)
        const source = await center(p)
        samePoint(source, (1600 * (x - img.x)) / img.width, (1152 * (y - img.y)) / img.height, 6)
        const frame = await p.locator('#picture').boundingBox()
        const [sx, sy] = [Math.round(frame.x + 100), Math.round(frame.y + 110)]
        await p.mouse.move(sx, sy)
        await p.mouse.down()
        await p.mouse.move(sx + 55, sy + 62, { steps: 4 })
        await p.mouse.up()
        samePoint(await center(p), source.x - 55, source.y - 62)
        await p.click('#size')
        await p.click('#info button[aria-label]')
        await settle(p)
        assert.equal(await p.evaluate(() => document.activeElement.id), 'zoom')
        await p.click('.quick')
        await p.click('.times label:first-of-type')
        await p.click('.about .primary')
        await tabTo(p, '#flip')
        await held(p)
        assert.equal(await p.inputValue('#wide'), '340')
        await p.keyboard.press('Enter')
        assert.equal(await p.inputValue('#wide'), '420')
        await held(p, 'Space')
        assert.equal(await p.inputValue('#wide'), '340')
        await tabTo(p, '.sheet:nth-child(2) button')
        await p.keyboard.press('Enter')
        await focus(p, '#room')
        assert.equal(await p.innerText('#room'), 'Patio')
        assert.equal(await p.innerText('#slot'), '3월 20일 · 09–11시')
        assert.equal(await p.innerText('#price'), '130,000원')
        assert.deepEqual(issues, [])
      })
    )
  })

  test(engine + ' pages through the memo without a gap and separates a held key from new presses', async () => {
    await withBrowser(engine, async (b) => {
      for (const [width, height, font] of [
        [320, 640, 100],
        [320, 640, 200],
        [390, 844, 200],
        [1440, 900, 100]
      ])
        await visit(b, rooms, { width, height }, async (p, issues) => {
          await setSize(p, width, height, font)
          const files = watchDownloads(p)
          try {
            await tabTo(p, '.mast .note')
            await held(p)
            await focus(p, '#pad button[aria-label]')
            await readMemo(p)
            await p.keyboard.press('Tab')
            await focus(p, '#get')
            const single = await files.during(() => held(p))
            assert.equal(single.length, 1)
            const two = await files.during(async () => {
              await p.keyboard.press('Enter')
              await p.keyboard.press('Enter')
            })
            assert.deepEqual(two, [single[0], single[0]])
            await focus(p, '#get')
            await p.keyboard.press('Escape')
            await focus(p, '.mast .note')
            assert.deepEqual(issues, [])
          } finally {
            files.close()
          }
        })
    })
  })
}
