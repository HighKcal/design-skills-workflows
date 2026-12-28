// 독립적인 가상 수령증. 이 문서에서 생성한 시험 화면의 두 영역만 확인한다.
// ./with-env node research/at-use/pickup.mjs [장면명 pick|pass 390|1440]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { watchDownloads } from '../downloads.mjs'

const entry = { K17: 'East', K71: 'West' }
const labels = ['plain', 'pin', 'repeat', 'long', 'decor', 'reveal',
  'cover', 'tight', 'tightPass', 'stale', 'swap', 'wrongFile', 'drift', 'micro',
  'misnamed', 'lastStale', 'extra', 'ignored']
function build(mode) {
  const pin = ['pin', 'cover', 'stale'].includes(mode)
  const copies = ['repeat', 'stale'].includes(mode) ? 3 : 0
  return `<!doctype html><html lang="en"><meta charset="utf-8">
  <title>Kit pickup</title>
  <style>
    * {box-sizing:border-box}
    body{margin:0;background:#f5f4ef;color:#122c25;font:16px/24px Arial,sans-serif}
    header{height:56px;padding:16px;background:#183c31;color:white;display:flex;justify-content:space-between}
    .pinned header{position:fixed;inset:0 0 auto;z-index:2;pointer-events:none}
    .pinned{padding-top:56px}
    .cover:has(#edit:not([hidden])) header{height:166px}
    .cover:has(#edit:not([hidden])) header::after{
      content:"2 kits · £18. Your current entrance is shown above. Review the pass before collection.";
      position:absolute;inset:68px 16px auto;color:#d8efdc}
    main{max-width:640px;padding:0 18px 28px;margin:auto}
    h1{font:600 24px/32px Arial,sans-serif;margin:20px 0 12px}
    button{background:white;color:inherit;font:inherit;border:1px solid #85958a;padding:14px 10px;
      width:100%;margin:0 0 8px;border-radius:5px}
    .option{display:grid;grid-template-columns:56px 1fr 74px;align-items:center;text-align:left}
    .option[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #276c47;background:#e3f4df}
    .gate{display:inline-flex;white-space:nowrap;overflow:hidden;gap:6px;vertical-align:bottom}
    .gate span{flex:0 0 78px}
    .tight .option{padding-block:4px}
    .micro .gate b{font-size:1px}
    .reveal #edit:not(:has(#show:checked)) .gate{visibility:hidden}
    .tight .option .gate,.tightPass #pass .gate{width:78px}
    .decor .option,.tight .option{border-left:9px solid #92377a}
    .decor #K71,.tight #K71{border-color:#1866b3}
    details{margin:16px 0}
    p{margin:16px 0}
    .primary{background:#183c31;color:#fff}
  </style>
  <body class="${mode} ${pin ? 'pinned' : ''}">
  <header>Kit pickup ${pin ? '<strong id="badge" data-current></strong>' : ''}</header>
  <main>
    <section id="edit">
      <h1>Choose the entrance</h1>
      ${mode === 'reveal' ? '<label><input id="show" type="checkbox">Show gate names</label>' : ''}
      ${['K71', 'K17'].map(id => `<button id="${id}" class="option"
      ${mode === 'misnamed' ? 'aria-label="' + id + ' Rail depot ' + (id === 'K17' ? 'West' : 'East') + ' 2 · £18"' : ''}><b>${id}</b>
      <span class="gate"><span>Rail depot</span><b id="cue${id}">${entry[mode === 'swap' ? (id === 'K17' ? 'K71' : 'K17') : id]}</b></span>
      <span>2 · £18</span></button>`).join('')}
      <details><summary>Pickup instructions</summary><p>Use the indicated entrance.</p></details>
      <button id="open" class="primary">Review pass</button>
    </section>
    <section id="pass" hidden>
      <h1>Pickup pass</h1>
      <p><b id="code"></b> · <span class="gate"><span>Rail depot</span><b id="passCue"></b></span> · 2 · £18</p>
      ${'<p data-current></p>'.repeat(copies)}
      <button id="save" class="primary">Download ticket</button>
      <button id="back">Change entrance</button>
    </section>
    ${mode === 'long' ? '<aside style="padding-top:100vh">' +
      '<p>Returns and maintenance information for your equipment.</p>'.repeat(64) + '</aside>' : ''}
  </main>
  <script>
    const gates = ${JSON.stringify(entry)}
    const q = selector => document.querySelector(selector)
    let choice = 'K17'
    let changedOnce = false
    let seenTap = false
    function show() {
      for (const id in gates) q('#' + id).setAttribute('aria-pressed', choice === id)
      q('#code').textContent = choice
      if (choice === 'K71') changedOnce = true
      if (!(${mode === 'lastStale'} && changedOnce && choice === 'K17')) {
        q('#passCue').textContent = gates[choice]
      }
      for (const label of document.querySelectorAll('[data-current]')) {
        if (${mode === 'stale'} && label.id === 'badge' && label.textContent) continue
        label.textContent = choice + ' · ' + gates[choice]
      }
    }
    for (const id in gates) q('#' + id).onclick = () => {
      if (${mode === 'ignored'} && !seenTap) {
        seenTap = true
        return
      }
      choice = id
      show()
    }
    q('#open').onclick = () => { q('#edit').hidden = true; q('#pass').hidden = false }
    q('#back').onclick = () => { q('#edit').hidden = false; q('#pass').hidden = true }
    q('#save').onclick = () => {
      const preview = ${mode === 'drift'} && q('details').open
      const id = preview ? 'K71' : (${mode === 'wrongFile'} ? 'K17' : choice)
      const file = document.createElement('a')
      file.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent([id, gates[id], 2, '£18'].join('|'))
      file.download = 'ticket.txt'
      file.click()
      if (${mode === 'extra'} && choice === 'K71') {
        file.download = 'old-ticket.txt'
        file.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent('K17|East|2|£18')
        file.click()
      }
    }
    show()
  </script></body></html>`
}

// 해당 글자의 색만 지워도 원래 화면과 똑같은가? 전후 레이아웃과 복구도 확인한다.
// 차이가 나도 글자가 식별 가능하다는 뜻은 아니다. 이 실험은 '완전 가림'만 검산한다.
async function paints(page, selector) {
  const node = page.locator(selector)
  assert.ok(await node.isVisible())
  const box = await node.boundingBox()
  const before = await page.screenshot()
  await node.evaluate(el => el.style.color = 'transparent')
  const masked = await page.screenshot()
  assert.deepEqual(await node.boundingBox(), box)
  await node.evaluate(el => el.style.removeProperty('color'))
  assert.ok(before.equals(await page.screenshot()))
  return !before.equals(masked)
}

const [preview, stage, size = '390'] = process.argv.slice(2)
async function run(page, mode, reference) {
  // 길이만 늘린 시험에서 선택과 결과 화면 모두 원본과 같은지 비교한다.
  async function matchViewport(moment) {
    if (mode === 'plain') reference[moment] = await page.screenshot()
    if (!preview && mode === 'long') assert.ok(reference[moment].equals(await page.screenshot()))
  }
  await page.setContent(build(mode))
  if (mode === 'reveal') {
    assert.ok(!await page.locator('#cueK71').isVisible())
    await page.locator('#show').check()
  }
  if (preview && stage === 'pick') return console.log((await page.screenshot()).toString('base64'))
  const read = () => page.locator('body').innerText()
  const pageData = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    form: document.querySelector('#edit').offsetHeight,
    edges: new Set([...document.querySelectorAll('.option')].map(el => getComputedStyle(el).borderLeftColor)).size,
    overflow: document.documentElement.scrollWidth > innerWidth
  }))
  assert.equal(pageData.overflow, false)
  await matchViewport('pick')
  const before = await paints(page, '#cueK71')
  assert.ok((await read()).includes('West'))
  const assigned = (await page.locator('#cueK71').innerText()) === entry.K71
    && (await page.locator('#cueK17').innerText()) === entry.K17
  const named = (await page.getByRole('button', { name:/^K71 Rail depot West/ }).count()) === 1 &&
    (await page.getByRole('button', { name:/^K17 Rail depot East/ }).count()) === 1
  const files = []
  const attempted = ['K17', 'K17', 'K71', 'K71', 'K17']
  const extraFiles = []
  let applied = true
  let reported = true
  let screenMatches = true
  const watcher = watchDownloads(page)
  const go = async () => {
    const pressed = page.getByRole('button', { pressed: true })
    const current = await pressed.getAttribute('id')
    if (current !== attempted[files.length]) applied = false
    await page.locator('#open').click()
  }
  const save = async () => {
    const downloads = await watcher.during(() => page.locator('#save').click(), { quiet: 120 })
    extraFiles.push(...downloads.filter(file => file.name !== 'ticket.txt')
      .map(file => [file.name, file.bytes.toString('utf8')]))
    const current = downloads.filter(file => file.name === 'ticket.txt')
    assert.equal(current.length, 1)
    files.push(current[0].bytes.toString('utf8').split('|'))
    const code = await page.locator('#code').innerText()
    if (code !== attempted[files.length - 1]) reported = false
    if (await page.locator('#passCue').innerText() !== entry[code]) screenMatches = false
    await page.locator('#back').click()
  }
  await go()
  await save()
  await page.locator('summary').click()
  await go()
  await save()
  await page.locator('summary').click()
  await page.locator('#K71').click()
  await go()
  if (preview) {
    watcher.close()
    return console.log((await page.screenshot()).toString('base64'))
  }
  await matchViewport('pass')
  const after = await paints(page, '#passCue')
  const repeats = (await read()).match(/West/g)?.length ?? 0
  const badge = await page.locator('[data-current]').allTextContents()
  const visibleCode = await page.locator('#code').innerText()
  const consistent = badge.every(label => label === visibleCode + ' · ' + entry[visibleCode])
  await save()
  for (const id of ['K71', 'K17']) {
    await page.locator('#' + id).click()
    await go()
    await save()
  }
  watcher.close()
  const [initial, previewed, changed, replayed, restored] = files
  assert.deepEqual(initial, ['K17', 'East', '2', '£18'])
  const stable = initial.join('|') === previewed.join('|')
  const again = replayed.join('|') === changed.join('|')
  assert.deepEqual(extraFiles, mode === 'extra' ? Array(2).fill(['old-ticket.txt', 'K17|East|2|£18']) : [])
  assert.deepEqual(initial, restored)
  assert.ok(files.every(row => row.slice(2).join('|') === '2|£18'))
  const delivered = changed.join('|') === 'K71|West|2|£18'
  return {
    ...pageData, repeats, before, assigned, after, consistent, delivered, stable, named,
    exactCount: extraFiles.length === 0, screenMatches, applied, reported, again
  }
}

const browser = await chromium.launch()
try {
  if (preview) {
    assert.ok(labels.includes(preview) && ['pick', 'pass'].includes(stage))
    assert.ok(['390', '1440'].includes(size))
  }
  for (const width of preview ? [Number(size)] : [390, 1440]) {
    const context = await browser.newContext({
      viewport: {width, height: width === 390 ? 844 : 900}, deviceScaleFactor: 1,
      locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', colorScheme: 'light'
    })
    const rows = {}, reference = {}
    for (const label of preview ? [preview] : labels) {
      const page = await context.newPage()
      rows[label] = await run(page, label, reference)
      await page.close()
    }
    await context.close()
    if (preview) break
    const expected = {
      cover: ['before'], tight: ['before'], tightPass: ['after'],
      stale: ['consistent'], swap: ['assigned', 'named'], wrongFile: ['delivered'],
      drift: ['stable'], misnamed: ['named'], lastStale: ['screenMatches'],
      extra: ['exactCount'], ignored: ['applied', 'reported', 'delivered', 'again']
    }
    for (const [name, row] of Object.entries(rows)) {
      for (const key of ['before', 'assigned', 'after', 'consistent', 'delivered', 'stable',
          'named', 'screenMatches', 'exactCount', 'applied', 'reported', 'again']) {
        assert.equal(row[key], !(expected[name] || []).includes(key), [width, name, key].join(' / '))
      }
    }
    assert.ok(rows.stale.repeats > rows.plain.repeats)
    assert.ok(rows.long.height > rows.plain.height)
    assert.ok(rows.tight.form < rows.plain.form)
    assert.ok(rows.tight.edges > rows.plain.edges)
    // 1px짜리 텍스트도 차분을 만든다. 차분만으로 '읽음'을 판정하는 규칙의 반례다.
    assert.ok(rows.micro.before && rows.micro.after)
    console.log(browser.version(), width)
    console.table(rows)
  }
} finally {
  await browser.close()
}
