// Read this particular drawing and the file delivered by the browser. No app imports.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { watchDownloads } from '../research/downloads.mjs'
import { settle } from '../research/browser.mjs'

const palettes = {
  물빛: ['하늘', '파랑', '크림', '다홍', '노랑', '먹색'],
  노을: ['살구', '산호', '크림', '보라', '레몬', '먹색'],
  밤바다: ['남색', '청록', '하늘', '우유', '귤색', '검정']
}
const colors = {
  물빛: ['6dcef0', '2076d3', 'fff7df', 'ff481f', 'ffbf12', '152732'],
  노을: ['ffbca6', 'f36a51', 'fff7df', '6353c7', 'fff160', '152732'],
  밤바다: ['153762', '008d9c', '81e3f2', 'fff8e5', 'ffa21c', '100f15']
}
const counts = [219, 21, 21, 98, 31, 1]

// Freeze the reviewed source chart as 391 palette indices, then compare the painted
// pixels with it. This checks the drawing buffer, not legibility or CSS occlusion.
const drawing = 'ea9a30ce1d9434d8f1dd160f2dcdf3b00e0858f75b1d50da0bc393347b5454a6'

export async function readChart(page, palette) {
  const pixels = await page.locator('#picture').evaluate(canvas => {
    const ctx = canvas.getContext('2d')
    const sx = canvas.width / 23
    const sy = canvas.height / 17
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return Array.from({ length: 391 }, (_, i) => {
      const x = Math.floor((i % 23 + .75) * sx)
      const y = Math.floor((Math.floor(i / 23) + .47) * sy)
      const n = 4 * (y * canvas.width + x)
      return [...image.data.slice(n, n + 4)]
    })
  })
  const rgb = colors[palette].map(value => value.match(/../g).map(n => parseInt(n, 16)))
  const indices = pixels.map(([r, g, b, alpha], i) => {
    assert.equal(alpha, 255)
    const distances = rgb.map(([a, c, d]) => Math.hypot(r - a, g - c, b - d))
    const min = Math.min(...distances)
    assert.ok(min < 38, [palette, i, r, g, b, min].join(' '))
    return distances.indexOf(min)
  })
  assert.equal(createHash('sha256').update(indices.join('')).digest('hex'), drawing)
  assert.equal(indices.slice(207, 230).join(''), '00332522223334334330000')
  return Array.from({ length: 17 }, (_, row) =>
    indices.slice(23 * row, 23 * (row + 1)).map(i => palettes[palette][i]))
}

function recipe(chart, number, turn) {
  const fromRight = turn && number % 2 === 0
  const values = fromRight ? chart[number - 1].toReversed() : chart[number - 1]
  return { start: fromRight ? '오른쪽' : '왼쪽', values }
}

function expand(parts) {
  const values = []
  for (const part of parts) {
    const match = /^([가-힣]+)\s*([1-9]\d?)알$/.exec(part.trim())
    assert.ok(match, part)
    assert.notEqual(values.at(-1), match[1], 'A color run split unexpectedly')
    values.push(...Array(Number(match[2])).fill(match[1]))
  }
  return values
}

export async function checkLine(page, { chart, number, turn, palette }) {
  const { start, values } = recipe(chart, number, turn)
  const line = await page.evaluate(() => {
    const get = id => document.getElementById(id)
    const ink = el => el.innerText.trim()
    const canvas = get('picture').getBoundingClientRect()
    const marker = get('marker').getBoundingClientRect()
    const row = (marker.y + marker.height / 2 - canvas.y) / (canvas.height / 17) + .5
    return {
      number: +ink(get('number')), selected: get('which').selectedOptions[0].text,
      direction: ink(get('direction')), mode: ink(get('mode-name')),
      caption: ink(get('caption')), highlight: ink(document.querySelector('#ruler .here')),
      row, reverse: get('marker').classList.contains('reverse'),
      parts: [...get('order').children].map(li => [
        ink(li.firstElementChild), li.childNodes[2].textContent + ink(li.lastElementChild)
      ])
    }
  })
  assert.equal(line.number, number)
  assert.equal(line.selected, number + '줄')
  assert.equal(line.mode, turn ? '왕복 꿰기' : '항상 왼쪽부터')
  assert.equal(line.direction, '그림 ' + start + ' 끝에서 시작')
  assert.equal(line.caption, palette + ' · ' + number + '줄')
  assert.equal(line.highlight, String(number))
  assert.ok(Math.abs(line.row - number) < .1)
  assert.equal(line.reverse, start === '오른쪽')
  assert.deepEqual(expand(line.parts.map(part => part[1])), values)
  let at = 1
  for (const [label, part] of line.parts) {
    const n = expand([part]).length
    assert.equal(label, (n === 1 ? String(at) : at + '–' + (at + n - 1)) + '번째')
    at += n
  }
  assert.equal(at, 24)
}

export async function checkExport(page, { chart, number, turn, palette }) {
  const watcher = watchDownloads(page)
  let files
  try {
    files = await watcher.during(() => page.locator('#download').click(), { quiet: 120 })
    await settle(page)
    assert.equal(await page.locator('#save-label').innerText(), '저장 요청 · TXT')
  } finally { watcher.close() }
  assert.equal(files.length, 1)
  const [{ name, bytes }] = files
  const title = '한여름 금붕어 · ' + palette + ' · ' + (turn ? '왕복 꿰기' : '항상 왼쪽부터')
  // In the Linux WebKit run even a plain download anchor substitutes every space.
  // Accept only that complete substitution, with no changes to labels or file content.
  const expected = title + ' · ' + number + '줄.txt'
  const native = name.normalize('NFC')
  const webkit = page.context().browser().browserType().name() === 'webkit'
  assert.ok(native === expected || (webkit && native === expected.replaceAll(' ', '_')), native)
  const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trimEnd().split(/\r?\n/)
  assert.equal(lines[0], title)
  assert.equal(lines[2], '저장한 위치  ' + number + '줄')
  assert.equal(lines[4], '준비할 구슬  ·  전체 391알')
  const supplied = palettes[palette].map((key, i) => key + ' ' + counts[i] + '알  #' + colors[palette][i])
  assert.deepEqual(lines.slice(5, 11).sort(), supplied.sort())
  const rows = lines.filter(line => /^\d+줄/.test(line))
  assert.equal(rows.length, 17)
  for (const [i, row] of rows.entries()) {
    const { start, values } = recipe(chart, i + 1, turn)
    const [header, list] = row.split('  /  ')
    assert.equal(header, String(i + 1).padStart(2, '0') + '줄  ' + start + '부터')
    assert.deepEqual(expand(list.split(' → ')), values)
  }
  return bytes
}
