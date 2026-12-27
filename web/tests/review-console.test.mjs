import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdtemp, mkdir, rm, writeFile, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder, withBrowser } from '../research/browser.mjs'
import { act, compareInBrowser } from '../research/review-console.mjs'
import { plainPng } from '../research/review-screens.mjs'

const form = `<!doctype html><meta charset="utf-8"><style>
input {position:absolute;top:16px;left:24px;width:200px;height:40px}
button {position:absolute;top:80px;left:24px;width:140px;height:32px}
</style><input id="note"><button id="save">받기</button>
<script>
document.getElementById('save').onclick = () => {
  const link = document.createElement('a')
  link.download = 'proof.txt'
  link.href = URL.createObjectURL(new Blob([document.getElementById('note').value || 'Empty']))
  setTimeout(() => link.click(),550)
}
</script>`
test('review starts at the same width, accepts real input, returns files and writes fresh plain screens', async () => {
  const dir = await mkdtemp(join(await outputFolder('work'), 'review-'))
  try {
    for (const side of ['first', 'second']) {
      await mkdir(join(dir, side))
      await writeFile(join(dir, side, 'index.html'), form)
    }
    const printed = []
    async function* trial() {
      yield 'c 100 32 | text 3 mm & 점 | key Tab | key Enter'
      await wait(600)
      yield 'resize'
      yield 'next'
      yield 'c 99 95'
      await wait(600)
      yield 'quit'
    }
    const folder = await compareInBrowser(relative(process.cwd(), dir), 390, trial(), line => printed.push(line))
    const log = await readFile(join(folder, 'events.jsonl'), 'utf8')
    assert.ok(!log.includes('3 mm') && !log.includes('Empty'))
    const rows = log.trim().split('\n').map(line => JSON.parse(line))
    const screens = rows.filter(v => v.name)
    assert.deepEqual(screens.map(v => [v.side, v.width]), [
      ['first', 390], ['first', 390], ['first', 1440], ['second', 390], ['second', 390]
    ])
    const get = i => readFile(join(folder, screens[i].name))
    for (const [i, row] of screens.entries()) {
      const data = await get(i)
      plainPng(data)
      assert.equal(data.readUInt32BE(16), row.width)
      assert.equal(data.readUInt32BE(20), row.height)
    }
    assert.ok((await get(0)).equals(await get(3)))
    assert.ok(!(await get(1)).equals(await get(3)))
    assert.deepEqual(printed.filter(s => s.startsWith('Downloaded ')).map(s => JSON.parse(s.slice(11))), [
      { name: 'proof.txt', text: '3 mm & 점' }, { name: 'proof.txt', text: 'Empty' }
    ])
    assert.deepEqual(rows.filter(v => v.download).map(v => v.side), ['first', 'second'])
  } finally {
    await rm(dir, { recursive: true })
  }
})
test('a bad point, invalid visit, clipboard access and arbitrary commands are rejected', async () => {
  await assert.rejects(compareInBrowser('work/try', 400), /Choose/)
  await assert.rejects(compareInBrowser('other', 390))
  await withBrowser('chromium', async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    for (const invalid of ['c -1 1', 'm 75 844', 'c NaN 1', 'drag 1 2 3', 'key Control+V', 'eval']) {
      await assert.rejects(act(page, invalid))
    }
    await page.close()
  })
})
