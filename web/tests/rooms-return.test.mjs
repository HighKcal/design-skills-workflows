import assert from 'node:assert/strict'
import { test } from 'node:test'
import { visit, settle, withBrowser } from '../research/browser.mjs'
import { visitFile } from '../research/local-file.mjs'
import { watchDownloads } from '../research/downloads.mjs'

const dir = 'research/specimens/rooms'
const viewport = { width: 390, height: 844 }
const fresh = ['Window', '14', 420, 340]
const plan = ['Patio', '09', 357, 419]
const compare = async (p, [name, start, width, depth], get = false) => {
  await settle(p)
  const values = await p.evaluate(() => {
    const q = (selector) => document.querySelector(selector)
    return [
      q('[name=room]:checked').value,
      q('[name=hour]:checked').value,
      q('#room').textContent,
      q('#figure').textContent,
      q('#slot').textContent,
      q('#fee').textContent,
      q('.poster img:not([hidden])').getAttribute('src'),
      +q('#wide').value,
      +q('#deep').value
    ]
  })
  const i = ['Window', 'Patio', 'Rouge'].indexOf(name),
    t = ['09', '14', '18'].indexOf(start)
  assert.deepEqual(values, [
    String(i),
    String(t),
    name,
    name,
    '3월 20일 · ' + start + '–' + ['11', '16', '20'][t] + '시',
    ['110,000원', '130,000원', '160,000원'][i],
    ['dawn.webp', 'noon.webp', 'dusk.webp'][i],
    width,
    depth
  ])
  assert.equal(await p.innerText('.sheet:nth-child(' + (1 + i) + ') strong'), '들어감')
  if (!get) return
  const delivery = watchDownloads(p)
  try {
    await p.click('.fine .note')
    const files = await delivery.during(() => p.click('#get'), { quiet: 120 })
    assert.equal(files.length, 1)
    const [{ name: filename, bytes }] = files
    assert.equal(filename, 'OddHour-' + name + '-' + start + 'h-' + width + 'x' + depth + 'cm.txt')
    assert.deepEqual(bytes, Buffer.from((await p.textContent('#contents')) + '\n'))
    const note = bytes.toString()
    assert.ok(note.includes('내 세트   ' + width + ' × ' + depth + ' cm'))
    assert.ok(note.includes('선택 시간    ' + (await p.textContent('#light'))))
    await p.keyboard.press('Escape')
    await settle(p)
  } finally {
    delivery.close()
  }
}

async function choose(p, many = false) {
  await p.click('[name=room][value="1"]')
  await p.click('[name=hour][value="0"]')
  await p.click('.about .primary')
  if (many) {
    await p.click('.rooms input[value="1"]')
    for (let i = 0; i < 118; i++) await p.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight')
  }
  await p.fill('#wide', '419')
  await p.fill('#deep', '357')
  await p.click('#flip')
}
async function roundTrip(p, kind) {
  const url = p.url()
  await choose(p, kind === 'repeat')
  let expected = plan
  if (kind === 'field') {
    await p.fill('#wide', '315')
    expected = ['Patio', '09', 315, 419]
  } else if (kind === 'reload') {
    await p.reload()
    expected = fresh
  } else if (kind === 'anchors') {
    await p.goBack()
    await compare(p, plan)
    await p.goForward()
  }
  await compare(p, expected)
  assert.ok(await p.isHidden('#restoreWarning'))
  await p.goto('about:blank')
  if (kind === 'skip') {
    // Skip the #plans entry. The earlier anchor belongs to the same visit.
    await Promise.all([p.waitForURL(url), p.evaluate(() => history.go(-2))])
  } else await p.goBack()
  await compare(p, expected, true)
}
async function deny(p, mode) {
  // An explicit simulation on this local page. Let an earlier, different room be saved first.
  await p.addInitScript((mode) => {
    if (mode === 'history') {
      history.replaceState = () => {
        throw new DOMException('simulation', 'SecurityError')
      }
      return
    }
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k.startsWith('ohr1.') && JSON.parse(v)[1] === 0) {
        if (mode === 'silent') return
        throw new DOMException('simulation', 'QuotaExceededError')
      }
      return original.call(this, k, v)
    }
  }, mode)
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  test('Odd Hour revisit · ' + engine, (t) =>
    withBrowser(engine, async (browser) => {
      for (const open of [visit, visitFile])
        for (const kind of ['anchors', 'skip', 'repeat', 'field', 'reload']) {
          await t.test(open.name + ' ' + kind, () =>
            open(
              browser,
              dir,
              viewport,
              async (p, issues) => {
                await roundTrip(p, kind)
                assert.deepEqual(issues, [])
              },
              { acceptDownloads: true }
            )
          )
        }
      await t.test('separate visits at the same address', () =>
        visit(browser, dir, viewport, async (p, issues) => {
          const url = p.url()
          await choose(p)
          await p.goto('about:blank')
          await p.goto(url)
          await compare(p, fresh)
          await p.click('#prev')
          await p.fill('#wide', '329')
          await p.goBack()
          await p.goBack()
          await compare(p, plan, true)
          await p.goForward()
          await p.goForward()
          await compare(p, ['Rouge', '14', 329, 340], true)
          assert.deepEqual(issues, [])
        })
      )
      for (const mode of ['history', 'storage', 'silent'])
        await t.test('simulated denial · ' + mode, () =>
          visit(
            browser,
            dir,
            viewport,
            async (p, issues) => {
              await choose(p)
              assert.ok(await p.isVisible('#restoreWarning'))
              await compare(p, plan, true)
              await p.goto('about:blank')
              await p.goBack()
              await compare(p, fresh, true)
              assert.deepEqual(issues, [])
            },
            {},
            (p) => deny(p, mode)
          )
        )
      await t.test('no free text is stored and a missing measurement cannot export a stale set', () =>
        visit(browser, dir, viewport, async (p, issues) => {
          await choose(p)
          await p.fill('#deep', 'use a tape measure')
          assert.deepEqual(await p.evaluate(() => JSON.parse(sessionStorage.getItem(history.state.oddHour))), [
            1,
            0,
            357,
            null
          ])
          await p.goto('about:blank')
          await p.goBack()
          await settle(p)
          assert.equal(await p.inputValue('#deep'), '')
          await p.click('.fine .note')
          assert.equal(await p.evaluate(() => document.activeElement.id), 'deep')
          assert.equal(await p.locator('#pad').isVisible(), false)
          assert.deepEqual(issues, [])
        })
      )
    })
  )
}
