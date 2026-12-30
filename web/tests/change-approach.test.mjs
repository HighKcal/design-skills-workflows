import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser } from '../research/browser.mjs'
import { prepareVisit } from '../research/first-use.mjs'
import { pointer, hit } from '../research/change/approach.mjs'

async function controls(p, top = 100, css = '') {
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:100%}body{height:1850px}
    body>*{position:absolute;left:20px;width:220px;height:50px}
    output{top:${top}px}
    #pick{top:340px;height:60px}#commit{top:800px}
    #other{top:1350px}
    ${css}
    </style><output>현재 가방</output><button id="pick">새로 선택</button>
    <button id="commit">적용</button><button id="other">다음</button>
    <header></header><footer></footer>
    <script>
      document.querySelector('#pick').onclick=e=>e.currentTarget.textContent='제비'
      document.querySelector('#commit').onclick=()=>document.querySelector('output').textContent='제비'
    </script>`)
  await p.evaluate(() => window.scrollTo(0, 0))
  return ['output', '#pick', '#commit', '#other'].map((s) => p.locator(s))
}
const visible = (el) =>
  el.evaluate((e) => {
    const rect = e.getBoundingClientRect()
    return (
      rect.top >= 0 &&
      rect.bottom <= innerHeight &&
      e.contains(document.elementFromPoint(rect.left + 10, rect.top + 10))
    )
  })

test('the winner of a viewport-only test reverses while actual controls and distances match', async () => {
  await withBrowser('chromium', async (b) => {
    const p = await b.newPage({ viewport: { width: 390, height: 640 } })
    for (const top of [100, 670]) {
      const [label, one, two] = await controls(p, top)
      const drive = pointer(p)
      const first = await drive.click(one)
      assert.equal(first.scroll, 0)
      assert.equal(await one.textContent(), '제비')
      assert.equal(await visible(label), top === 100)
      assert.equal(await label.textContent(), '현재 가방')
      const target = await drive.approach(two, true)
      assert.equal(target.scroll, 210)
      assert.equal(await visible(label), top === 670)
      assert.equal(await visible(one), true)
      assert.equal(await label.textContent(), '현재 가방')
      await drive.click(two)
      assert.equal(await label.textContent(), '제비')
      assert.deepEqual(drive.commands, ['c 130 370', 'm 195 320', 'w 210', 'm 130 615', 'c 130 615'])
      const [again] = await controls(p, top)
      await prepareVisit(p, drive.commands)
      assert.equal(await again.textContent(), '제비')
      assert.equal(await p.evaluate(() => scrollY), 210)
    }
  })
})

test('move only the covered part into view, both directions', async () => {
  await withBrowser('chromium', async (b) => {
    const p = await b.newPage({ viewport: { width: 390, height: 640 } })
    const [, one, two, three] = await controls(
      p,
      100,
      'header,footer{position:fixed;left:0;width:100%;height:73px;background:silver}header{top:0}footer{bottom:0}'
    )
    const drive = pointer(p)
    assert.equal((await drive.approach(two)).scroll, 283)
    assert.equal((await drive.approach(three)).scroll, 833)
    const target = await drive.approach(one)
    assert.equal(target.scroll, 267)
    assert.equal(await hit(one, target), true)
    const n = drive.commands.length
    assert.deepEqual(await drive.approach(one), target)
    assert.equal(drive.commands.length, n)
  })
})

test('do not treat a centre covered by an unrelated overlay as a press', async () => {
  await withBrowser('chromium', async (b) => {
    const p = await b.newPage({ viewport: { width: 390, height: 640 } })
    const [, one] = await controls(p, 100, 'header{top:355px;height:30px;background:red}')
    const drive = pointer(p)
    await assert.rejects(drive.click(one), /covered/)
    assert.deepEqual(drive.commands, [])
  })
})
