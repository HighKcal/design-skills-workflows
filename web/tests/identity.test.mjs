import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder, withBrowser } from '../research/browser.mjs'

// One fresh origin context per trace. Only the document can load, including on reload.
async function observe(browser, dir, html, trace) {
  const path = join(dir, 'index.html')
  await writeFile(path, '<!doctype html><html lang="ko"><meta charset="utf-8">' + html + '</html>')
  const url = 'https://identity.test/'
  const context = await browser.newContext({ serviceWorkers: 'block' })
  try {
    await context.route('**/*', route => route.request().url() === url
      ? route.fulfill({ path }) : route.abort())
    const page = await context.newPage()
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    const result = await trace(page)
    assert.deepEqual(errors, [])
    return result
  } finally { await context.close() }
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
async function visibleText(locator) {
  await locator.waitFor({ state: 'visible' })
  return locator.innerText()
}

const print = overwrite => `
  <title>명함 견적</title><h1>백색 면지 · 단면</h1>
  <label>수량<input type="number" min="50" max="500" step="10" value="100"></label>
  <label>잉크<select><option>먹</option><option>군청</option></select></label>
  <button id="save">보관</button><button id="restore" disabled>복원</button>
  <p role="status"></p>
  <section aria-label="현재 견적"><h2>현재 견적</h2><p></p><strong></strong></section>
  <section aria-label="보관본"><h2>보관본</h2><p></p><strong></strong></section>
  <script>
    const qty = document.querySelector('input'), ink = document.querySelector('select')
    const [current, archive] = document.querySelectorAll('section')
    const restore = document.querySelector('#restore')
    const won = n => n.toLocaleString('ko-KR') + '원'
    const paper = n => n >= 200 ? 96 : 120
    const extra = color => color === '먹' ? 0 : 30
    const total = q => 8000 + q.n * (paper(q.n) + extra(q.color))
    const read = () => ({ n: Number(qty.value), color: ink.value })
    let saved
    function show(region, q) {
      region.querySelector('p').textContent = q.n + '장 · 준비비 8,000원 + 종이 ' +
        q.n + ' × ' + won(paper(q.n)) + ' + ' + q.color + ' ' + q.n + ' × ' + won(extra(q.color))
      region.querySelector('strong').textContent = won(total(q))
    }
    function render() {
      const q = read()
      ${overwrite ? 'if (saved && total(q) === total(saved)) saved = q' : ''}
      show(current, q)
      if (saved) show(archive, saved)
    }
    document.querySelector('#save').onclick = () => {
      saved = read()
      restore.disabled = false
      document.querySelector('[role=status]').textContent = '보관 완료'
      render()
    }
    restore.onclick = () => {
      qty.value = saved.n
      ink.value = saved.color
      render()
    }
    qty.oninput = ink.onchange = render
    render()
  </script>`

// The expected costs are independent of the fixture's pricing code.
const quotes = {
  160: { basis: '160장 · 준비비 8,000원 + 종이 160 × 120원 + 먹 160 × 0원', blue: '32,000원' },
  200: { basis: '200장 · 준비비 8,000원 + 종이 200 × 96원 + 먹 200 × 0원', blue: '33,200원' }
}
async function compareQuotes(page, first, next) {
  const quantity = page.getByLabel('수량')
  const current = page.getByRole('region', { name: '현재 견적' })
  const archive = page.getByRole('region', { name: '보관본' })
  const total = region => visibleText(region.locator('strong'))
  const basis = region => visibleText(region.locator('p'))
  await quantity.fill(String(first))
  await button(page, '보관').click()
  const message = await visibleText(page.getByRole('status'))
  await quantity.fill(String(next))
  const weak = [message, await total(current), await total(archive)]
  const comparison = [await basis(current), await basis(archive)]
  await button(page, '복원').click()
  const restored = [await quantity.inputValue(), await basis(current), await total(current)]
  await page.getByLabel('잉크').selectOption({ label: '군청' })
  const blue = await total(current)
  const saved = [await basis(archive), await total(archive)]
  return { weak, comparison, restored, blue, saved }
}

const cinema = reuse => `
  <title>파도관 상영표</title><h1>파도관</h1>
  <button>15일</button><button>16일</button>
  <section hidden>
    <h2></h2><p role="status"></p><button>소개</button><button>담기</button>
  </section>
  <article hidden>해가 지면 염전의 결정들이 잠깐씩 꽃 모양으로 자라난다.
    <button>상영표로</button></article>
  <h2>내 일정</h2><output></output><ul></ul>
  <script>
    const [sat, sun, info, add, back] = document.querySelectorAll('button')
    const row = document.querySelector('section'), detail = document.querySelector('article')
    const plans = new Set(JSON.parse(localStorage.getItem('plans') || '[]'))
    function showPlans() {
      document.querySelector('output').textContent = plans.size + '회차'
      document.querySelector('ul').replaceChildren(...Array.from(plans, name => {
        const item = document.createElement('li')
        item.textContent = name
        return item
      }))
    }
    const cache = new Map()
    function show(day, time, sold) {
      const title = '소금 정원'
      const name = title + ' · ' + day + '일 ' + time + ' · 파도관'
      const key = ${reuse ? 'title' : 'name'}
      if (!cache.has(key)) cache.set(key, sold)
      row.hidden = false
      row.querySelector('h2').textContent = name
      row.querySelector('p').textContent = cache.get(key) ? '매진' : '가능'
      add.disabled = cache.get(key)
      add.onclick = () => {
        plans.add(name)
        localStorage.setItem('plans', JSON.stringify([...plans]))
        showPlans()
      }
    }
    sat.onclick = () => show(15, '16:00', true)
    sun.onclick = () => show(16, '12:30', false)
    info.onclick = () => { row.hidden = true; detail.hidden = false }
    back.onclick = () => { row.hidden = false; detail.hidden = true }
    showPlans()
  </script>`

const sessions = {
  15: { title: '소금 정원 · 15일 16:00 · 파도관', state: { status: '매진', canAdd: false } },
  16: { title: '소금 정원 · 16일 12:30 · 파도관', state: { status: '가능', canAdd: true } }
}
async function checkSessions(page, first, next) {
  const states = []
  let weak
  for (const day of [first, next, first]) {
    await button(page, day + '일').click()
    await button(page, '소개').click()
    assert.match(await visibleText(page.getByRole('article')), /염전의 결정/)
    await button(page, '상영표로').click()
    assert.equal(await visibleText(page.locator('section h2')), sessions[day].title)
    const add = button(page, '담기')
    await add.waitFor({ state: 'visible' })
    const status = await visibleText(page.locator('section [role=status]'))
    const canAdd = await add.isEnabled()
    states.push({ status, canAdd })
    if (canAdd) await add.click()
    if (states.length === 1) weak = [states[0], await visibleText(page.locator('output'))]
  }
  await page.reload()
  await visibleText(page.getByRole('heading', { name: '내 일정' }))
  const plans = await page.getByRole('listitem').allInnerTexts()
  assert.equal(await visibleText(page.locator('output')), plans.length + '회차')
  return { weak, states, plans: plans.sort() }
}

test('identity calibration with matching prices and film titles', async t => {
  const dir = await mkdtemp(join(await outputFolder('work/identity-dev'), 'cases-'))
  try {
    for (const engine of ['chromium', 'firefox', 'webkit']) {
      await t.test(engine, async sub => withBrowser(engine, async browser => {
        for (const [first, next] of [[160, 200], [200, 160]]) {
          await sub.test(`save ${first}, compare ${next}, restore, switch ink`, async () => {
            const run = overwrite => observe(browser, dir, print(overwrite),
              page => compareQuotes(page, first, next))
            const good = await run(false)
            const bad = await run(true)
            assert.deepEqual(good.weak, ['보관 완료', '27,200원', '27,200원'])
            assert.deepEqual(bad.weak, good.weak)
            for (const [result, actual] of [[good, first], [bad, next]]) {
              assert.deepEqual(result.comparison, [quotes[next].basis, quotes[actual].basis])
              assert.deepEqual(result.restored, [String(actual), quotes[actual].basis, '27,200원'])
              assert.equal(result.blue, quotes[actual].blue)
              assert.deepEqual(result.saved, [quotes[actual].basis, '27,200원'])
            }
            assert.notEqual(bad.blue, good.blue)
          })
        }
        for (const [first, next] of [[15, 16], [16, 15]]) {
          const fault = first === 15 ? 'blocks available session' : 'admits sold-out session'
          await sub.test(`first day ${first}, title cache ${fault}`, async () => {
            const run = reuse => observe(browser, dir, cinema(reuse),
              page => checkSessions(page, first, next))
            const good = await run(false)
            const bad = await run(true)
            assert.deepEqual(good.weak, [sessions[first].state, first === 15 ? '0회차' : '1회차'])
            assert.deepEqual(bad.weak, good.weak)
            assert.deepEqual(good.states, [first, next, first].map(day => sessions[day].state))
            assert.deepEqual(bad.states, Array(3).fill(sessions[first].state))
            assert.deepEqual(good.plans, [sessions[16].title])
            assert.deepEqual(bad.plans, first === 15 ? [] : [sessions[15].title, sessions[16].title])
          })
        }
      }))
    }
  } finally { await rm(dir, { recursive: true, force: true }) }
})
