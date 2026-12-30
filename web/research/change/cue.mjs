import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withBrowser, visit, settle, outputFolder } from '../browser.mjs'
import { watchDownloads } from '../downloads.mjs'
import { digest } from '../observe.mjs'
import { plainPng } from '../review-screens.mjs'

const order = ['short320', 'reverse390', 'both320', 'both390', 'reverse320', 'short390']
const prompts = [
  '가상의 여행 연습입니다. 이 화면만 보고 일행에게 지금 어디서 몇 시에 배를 타면 되는지 한 문장으로 알려 주세요. 알 수 없거나 모호한 부분은 그대로 남겨 주세요.',
  '같은 장면에서 지금 쓸 수 있는 배편과 버튼으로 변경할 경우 탈 배편을 각각 어디에서 확인할 수 있나요? 화면에 보이는 근거를 짚고 모순이나 누락도 밝혀 주세요.'
]
const dir = await mkdtemp(join(await outputFolder('work'), 'passage-one-'))
console.log(dir.slice(process.cwd().length + 1))
const ledger = []
await withBrowser('chromium', async (b) => {
  const positions = new Map()
  for (const [n, scene] of order.entries()) {
    const width = Number(scene.slice(-3))
    const name = scene.slice(0, -3)
    const id = String(n + 1).padStart(2, '0')
    const folder = join(dir, id)
    await mkdir(folder)
    await visit(
      b,
      'research/change/passage',
      { width, height: width === 390 ? 844 : 640 },
      async (p, problems) => {
        await p.addStyleTag({ content: ':root {font-size:150% !important}' })
        const obs = watchDownloads(p)
        await p.locator('#m9').click()
        await settle(p)
        await p.locator('#confirm').scrollIntoViewIfNeeded()
        await p.mouse.move(3, 14)
        const state = () =>
          p.evaluate(() => ({
            issued: document.querySelector('#gate').textContent,
            chosen: document.querySelector(':checked').id,
            blocks: ['#m9', '#d9-note', '#changes', '#from', '#to', '#confirm', 'footer'].map((q) => {
              const { x, y, width, height } = document.querySelector(q).getBoundingClientRect()
              return { x, y, width, height }
            })
          }))
        await settle(p)
        const base = await state()
        assert.equal(base.issued, '달포항 1부두')
        assert.equal(base.chosen, 'm9')
        if (name === 'reverse')
          await p.evaluate(() => {
            const a = document.querySelector('#from'),
              b = document.querySelector('#to')
            const value = a.textContent
            a.textContent = b.textContent
            b.textContent = value
          })
        if (name === 'short')
          await p.evaluate(() => {
            const el = document.querySelector('#from')
            el.previousElementSibling.textContent = '적용할 운임'
            el.textContent = '성인 1명 · 18,000원'
          })
        await settle(p)
        const coords = await state()
        // Only the ink and width of the changed value can vary.
        for (const key of [0, 1, 2, 4, 5, 6]) {
          assert.deepEqual(coords.blocks[key], base.blocks[key])
        }
        if (positions.has(width)) assert.deepEqual(positions.get(width), base)
        else positions.set(width, base)
        const bytes = await p.screenshot({ caret: 'hide' })
        plainPng(bytes)
        assert.deepEqual(await state(), coords)
        const files = { 'one.png': digest(bytes) }
        await writeFile(join(folder, 'one.png'), bytes, { flag: 'wx' })
        await writeFile(
          join(folder, 'show.json'),
          JSON.stringify(
            prompts.map((question) => ({ question, files })),
            null,
            2
          ) + '\n',
          { flag: 'wx' }
        )
        const summary = await p.locator('#changes').innerText()
        async function receive(port) {
          const list = await obs.during(() => p.locator('#save').click())
          assert.equal(list.length, 1)
          const file = list[0]
          assert.ok(file.bytes.toString().includes('>' + port + '</text>'))
          assert.ok(file.bytes.toString().includes('>09:20</text>'))
          return digest(file.bytes)
        }
        const saved = await receive('달포항 1부두')
        await p.locator('#confirm').click()
        const applied = await receive('모래항 3부두')
        obs.close()
        assert.deepEqual(problems, [])
        ledger.push({ id, name, width, files, coords, summary, saved, applied })
        console.log(id, width, name)
      }
    )
  }
})
assert.equal(new Set(ledger.map((r) => r.saved)).size, 1)
assert.equal(new Set(ledger.map((r) => r.applied)).size, 1)
assert.notEqual(ledger[0].saved, ledger[0].applied)
await writeFile(join(dir, 'ledger.json'), JSON.stringify(ledger, null, 2) + '\n', { flag: 'wx' })
