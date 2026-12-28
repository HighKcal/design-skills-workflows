import { test } from 'node:test'
import { rm } from 'node:fs/promises'
import { conditions, experiment } from '../research/at-use/sanjam/variants.mjs'
import assert from 'node:assert/strict'
import { withBrowser, visit, settle, screens } from '../research/browser.mjs'
import { watchDownloads } from '../research/downloads.mjs'

const root = 'research/at-use/sanjam/'
const prints = {
  P7: ['저녁 숲', '초승달', '소나무 세 그루', 'D2'],
  P9: ['저녁 숲', '가지', '새 한 마리', 'D5'],
  R2: ['갯가', '갈대', '노을', 'A3']
}
const ties = { T4: ['메밀', '베이지', '왼쪽'], T8: ['오디', '자주', '오른쪽'] }
const path = [['P7','T4'], ['P9','T4'], ['P9','T8'], ['R2','T8'], ['R2','T4'], ['P7','T8'], ['P7','T4']]

function checkFile(files, kind, p, t) {
  assert.equal(files.length, 1)
  const { name, bytes } = files[0]
  const actual = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  for (const code of [p, t]) assert.ok(name.includes(code))
  assert.match(name, /\.txt$/)
  const [title, motif, detail, drawer] = prints[p]
  const [thread, color, side] = ties[t]
  for (const word of [p,t,title,motif,detail,thread,color,'42 × 132 mm','3,500원',
    kind === 'market' ? '야시장 부스' : '현장']) {
    assert.ok(actual.includes(word), word)
  }
  assert.deepEqual(new Set(actual.match(/P7|P9|R2|T4|T8/g)), new Set([p,t]))
  assert.deepEqual(actual.match(/D2|D5|A3|왼쪽|오른쪽/g) ?? [], kind === 'bench' ? [drawer,side] : [])
  return actual
}

const radio = (page, code) => page.getByRole('radio', { name: new RegExp(code) })
const tile = (page, code) => page.locator('label').filter({ has: radio(page, code) })
const save = page => page.getByRole('button', { name: /조합 기록 내려받기/ })
async function checkScreen(page, p, t) {
  await settle(page)
  assert.deepEqual(await page.locator('input:checked').evaluateAll(els => els.map(e => e.value)), [p, t])
  const caption = await page.locator('#codes, #caption').innerText()
  for (const id of [p, t]) assert.ok(caption.includes(id))
  const preview = page.locator('#scene, #piece')
  const desc = await preview.getAttribute('aria-label')
  for (const word of [prints[p][1], prints[p][2], ties[t][0], ties[t][1]]) assert.ok(desc.includes(word), word)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  // Sample the artwork without including changing labels, a hover state or a download notice.
  return preview.evaluate(canvas => {
    const small = document.createElement('canvas')
    small.width = 192
    small.height = 192
    small.getContext('2d').drawImage(canvas, 0, 0, 192, 192)
    return small.toDataURL()
  })
}

async function exercise(page, kind) {
  const watcher = watchDownloads(page)
  const art = new Set()
  const notes = []
  for (const [i, [p,t]] of path.entries()) {
    if (i) {
      for (const id of [p,t]) {
        if (!await radio(page, id).isChecked()) await tile(page, id).click()
      }
    }
    const view = await checkScreen(page, p, t)
    if (i === path.length - 1) assert.ok(view === art.values().next().value, 'Initial drawing on return')
    else assert.ok(!art.has(view), 'Different preview for ' + p + t)
    art.add(view)
    if (i === 2) {
      await tile(page, 'P7').hover()
      assert.ok(view === await checkScreen(page, p, t), 'Hover preserves the preview')
      const zoom = page.getByRole('button', { name: '책갈피 크게 보기' })
      await zoom.focus()
      await page.keyboard.press('Enter')
      const detail = page.getByRole('dialog')
      assert.ok(await detail.isVisible())
      const words = await detail.innerText()
      assert.ok(words.includes('오디'))
      if (kind === 'bench') assert.match(words, /D5.*오른쪽/)
      else assert.match(words, /보름달과 새/)
      await page.keyboard.press('Escape')
      assert.ok(!await detail.isVisible())
      assert.ok(await zoom.evaluate(el => el === document.activeElement))
      assert.ok(view === await checkScreen(page, p, t), 'Zoom preserves the preview')
    }
    const files = await watcher.during(() => save(page).click())
    notes.push(checkFile(files, kind, p, t))
  }
  watcher.close()
  assert.equal(art.size, 6)
  assert.equal(notes[0], notes.at(-1))
}

async function changeSize(page, kind) {
  await radio(page, 'P7').focus()
  await page.keyboard.press('ArrowRight')
  await checkScreen(page, 'P9', 'T4')
  await page.keyboard.press('Tab')
  assert.ok(await radio(page, 'T4').evaluate(el => el === document.activeElement))
  await page.keyboard.press('ArrowRight')
  for (const viewport of [screens[2], screens[3], screens[0], screens[1]]) {
    await page.setViewportSize(viewport)
    await checkScreen(page, 'P9', 'T8')
    assert.ok(await radio(page, 'T8').evaluate(el => el === document.activeElement))
  }
  await page.keyboard.press('ArrowLeft')
  await checkScreen(page, 'P9', 'T4')
  const watcher = watchDownloads(page)
  await save(page).focus()
  checkFile(await watcher.during(() => page.keyboard.press('Enter')), kind, 'P9', 'T4')
  watcher.close()
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  for (const kind of ['market', 'bench']) {
    test(engine + ' / ' + kind + ' / combinations, files, hover, detail and keyboard across widths', async () => {
      await withBrowser(engine, async browser => {
        for (const viewport of screens.slice(0, 2)) {
          await visit(browser, root + kind, viewport, async (page, problems) => {
            await exercise(page, kind)
            if (viewport.width === 390) await changeSize(page, kind)
            assert.deepEqual(problems, [])
          })
        }
      })
    })
  }
}

test('bench / control layouts, visibility, locations and identical exports', async () => {
  const dir = await experiment()
  const notes = new Set()
  try {
    await withBrowser('chromium', async browser => {
      for (const viewport of [screens[0], screens[1], screens[3]]) {
        const shots = {}
        let original
        for (const version of conditions) {
          await visit(browser, dir + '/' + version, viewport, async (page, problems) => {
            const position = ['place', 'both'].includes(version)
            const label = ['label', 'both'].includes(version)
            const download = page.getByRole('button', { name: label ? /교대 작업표/ : /조합 기록/ })
            const checkPosition = async (p,t) => {
              const values = await page.locator('legend small').allTextContents()
              assert.deepEqual(values, position ? [
                p + ' · 판 서랍 ' + prints[p][3], t + ' · 실 보관함 ' + ties[t][2]
              ] : [])
            }
            await checkPosition('P7','T4')
            // Match the exact handoff path. Locator.click() may scroll a partially visible label.
            if (viewport.width === 390) {
              await page.mouse.click(195, 633)
              await page.mouse.click(287, 827)
            } else if (viewport.width === 1440) {
              await page.mouse.click(1077, 449)
              await page.mouse.click(1194, 690)
            } else {
              await tile(page, 'P9').click()
              await tile(page, 'T8').click()
            }
            await page.mouse.move(5, 3)
            await checkScreen(page, 'P9','T8')
            await checkPosition('P9','T8')
            const boxes = await page.locator('label,#save').evaluateAll(els => els.map(el => {
              const r = el.getBoundingClientRect()
              return [r.left, r.top + scrollY, r.width, r.height]
            }))
            if (!original) original = boxes
            assert.deepEqual(boxes, original)
            if (viewport.width !== 320) {
              assert.equal(await page.evaluate(() => scrollY), 0)
              const box = await download.boundingBox()
              if (viewport.width === 390) assert.ok(box.y > viewport.height)
              else assert.ok(box.y + box.height <= viewport.height)
              shots[version] = await page.screenshot()
            }
            const watcher = watchDownloads(page)
            notes.add(checkFile(await watcher.during(() => download.click()), 'bench','P9','T8'))
            watcher.close()
            await tile(page, 'R2').click()
            await tile(page, 'T4').click()
            await checkPosition('R2','T4')
            assert.deepEqual(problems, [])
          })
        }
        if (viewport.width !== 320) {
          assert.equal(shots.plain.equals(shots.label), viewport.width === 390)
          assert.equal(shots.place.equals(shots.both), viewport.width === 390)
          assert.ok(!shots.plain.equals(shots.place))
        }
      }
    })
    assert.equal(notes.size, 1)
  } finally {
    await rm(dir, { recursive: true })
  }
})

test('390px / the same selection after a visible click and a locator click', async () => {
  await withBrowser('chromium', async browser => {
    const results = []
    for (const locator of [false, true]) {
      await visit(browser, root + 'bench', screens[1], async (page, issues) => {
        await page.mouse.click(195, 633)
        const target = tile(page, 'T8')
        const box = await target.boundingBox()
        assert.ok(box.y < 827 && box.y + box.height > 844)
        assert.ok(await target.evaluate(el => el.contains(document.elementFromPoint(287, 827))))
        if (locator) await target.click()
        else await page.mouse.click(287, 827)
        const art = await checkScreen(page, 'P9', 'T8')
        const y = await page.evaluate(() => scrollY)
        const button = await save(page).boundingBox()
        results.push({ art, y, top: button.y })
        assert.deepEqual(issues, [])
      })
    }
    const [point, auto] = results
    assert.ok(point.art === auto.art)
    assert.equal(point.y, 0)
    assert.ok(auto.y > point.y)
    assert.equal(point.top, auto.top + auto.y)
  })
})
