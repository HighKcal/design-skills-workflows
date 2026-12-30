import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withBrowser, visit, settle, outputFolder } from '../browser.mjs'
import { spread } from '../spread.mjs'
import { digest } from '../observe.mjs'

async function picture(page, where) {
  const check = async () => {
    await settle(page)
    assert.equal(await page.locator('input:checked').getAttribute('id'), where)
    assert.equal(await page.locator('#gate').textContent(), '달포항 1부두')
    assert.equal(await page.locator('#takes-off').textContent(), '09:20')
    if (where === 'm9') {
      assert.equal(await page.locator('#to').innerText(), '09:20 · 모래항 3부두')
      assert.equal(await page.locator('#from').innerText(), '09:20 · 달포항 1부두')
    }
  }
  await check()
  const buf = await page.screenshot()
  await check()
  return buf
}
async function take(browser, site, table) {
  return visit(browser, site, { width: 390, height: 844 }, async (p, errors) => {
    if (table) await p.goto(new URL('?order=table', p.url()).href)
    const first = await picture(p, 'd9')
    await p.locator('#m9').click()
    if (!table) {
      await p.mouse.wheel(0, 480)
      await p.waitForFunction(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 1)
    }
    await p.mouse.move(2, 20)
    const boundary = await p.locator('#confirm').boundingBox()
    assert.ok(boundary.y > 0 && boundary.y + boundary.height < 844)
    const choose = await picture(p, 'm9')
    assert.deepEqual(errors, [])
    return { first, choose }
  })
}
const jobs = ['BR1', 'AL0', 'BL1', 'AR0', 'AL1', 'BR0', 'AR1', 'BL0']
const instructions = {
  first: '처음 하늬도행 예약을 열었습니다. 이 배의 여행을 기대하게 하는 첫인상을 보고 싶습니다.',
  choose: '오전 배를 고른 일행이 출항지를 바꾸려고 합니다. 버튼을 누르기 직전에 무엇이 바뀌는지 확인하려 합니다.'
}
async function packet(out, page, code, images) {
  const [side, first, order] = code
  await mkdir(out)
  const frames = order === '0' ? ['first', 'choose'] : ['choose', 'first']
  const answers = [],
    checks = {}
  for (const [k, scene] of frames.entries()) {
    const input = images.map((i) => i[scene])
    if (side === 'B') input.reverse()
    const [left, right, spreadImage] = await spread(page, input)
    const file = 'page-' + (k + 1) + '.png'
    const files = { [file]: digest(spreadImage) }
    await writeFile(join(out, file), spreadImage, { flag: 'wx' })
    const which = first === 'L' ? '왼쪽, 오른쪽' : '오른쪽, 왼쪽'
    const what =
      scene === 'first'
        ? '두 화면 중 어디에서 이 여행을 더 기대하게 되나요?'
        : '두 화면 중 어디에서 바뀌는 내용을 확인하고 결정하기 더 좋은가요?'
    const goal = instructions[scene]
    answers.push({
      question:
        goal +
        ' ' +
        which +
        ' 순서로, 목적과 관련된 구체적 표현을 화면마다 한 문장에 하나씩만 짚어 주세요. 아직 선호를 쓰지 마세요.',
      files
    })
    answers.push({
      question:
        goal +
        ' ' +
        what +
        ' 왼쪽 / 오른쪽 / 동률 / 동일 / 둘다미흡 / 보류 중 하나로 시작하고, 글자·그림·여백을 보고 이유를 두 문장 안에 적어 주세요. 화면 밖의 동작은 추정하지 마세요.',
      files
    })
    checks[scene] = { left: digest(left), right: digest(right), pair: digest(spreadImage) }
  }
  await writeFile(join(out, 'show.json'), JSON.stringify(answers, null, 2) + '\n', { flag: 'wx' })
  return checks
}
const dir = await mkdtemp(join(await outputFolder('work'), 'passage-pair-'))
console.log(dir.slice(process.cwd().length + 1))
await withBrowser('chromium', async (browser) => {
  const images = await Promise.all([false, true].map((table) => take(browser, 'research/change/passage', table)))
  const p = await browser.newPage({ deviceScaleFactor: 1 })
  const record = {}
  const cards = {}
  for (const [i, code] of jobs.entries()) {
    const id = String(i + 1).padStart(2, '0')
    const tastes = await packet(join(dir, id), p, code, images)
    for (const scene of ['first', 'choose']) {
      const sig = code[0] + scene
      if (cards[sig]) assert.deepEqual(cards[sig], tastes[scene])
      cards[sig] = tastes[scene]
    }
    record[id] = { code, scenes: tastes }
  }
  for (const scene of ['first', 'choose']) {
    const a = cards['A' + scene],
      b = cards['B' + scene]
    assert.equal(a.left, b.right)
    assert.equal(a.right, b.left)
    assert.notEqual(a.left, b.left)
  }
  await writeFile(join(dir, 'ledger.json'), JSON.stringify(record, null, 2) + '\n', { flag: 'wx' })
  console.log('sealed', Object.keys(record).length)
})
