import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder, screens, visit, withBrowser } from '../research/browser.mjs'
import { visitFile } from '../research/local-file.mjs'
import { watchDownloads } from '../research/downloads.mjs'

const html = `<!doctype html><meta charset="utf-8">
<label>메모<textarea></textarea></label><button>받기</button>
<script>
const note = document.querySelector('textarea')
document.querySelector('button').onclick = () => {
  if (!note.value.trim()) return
  const bytes = new Blob(['사진 #2\\r\\n', note.value], {type:'text/plain;charset=utf-8'})
  const link = document.createElement('a')
  link.download = 'lesson.txt'
  link.href = URL.createObjectURL(bytes)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 500)
}
</script>`
async function fixture(use) {
  const dir = await mkdtemp(join(await outputFolder('.local/tmp'), 'download-'))
  try {
    await writeFile(join(dir, 'index.html'), html)
    await use(dir)
    assert.deepEqual(await readdir(dir), ['index.html'])
  } finally {
    await rm(dir, { recursive: true })
  }
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  test(engine + ' receives revised text over HTTP and straight from the file', () =>
    fixture(dir => withBrowser(engine, async browser => {
      for (const open of [visit, visitFile]) {
        await open(browser, dir, screens[1], async (page, issues) => {
          const files = watchDownloads(page)
          const note = page.getByRole('textbox')
          const button = page.getByRole('button')
          const blank = async () => {
            await note.fill('  \n\t ')
            assert.deepEqual(await files.during(() => button.click(), { timeout: 0 }), [])
          }
          try {
            await blank()
            for (const value of ['Gap & 2 mm <1>.', '한 줄 더\nななめ — café 🌿']) {
              await note.fill(value)
              const output = await files.during(() => button.click())
              assert.equal(output.length, 1, page.url())
              assert.equal(output[0].name, 'lesson.txt')
              assert.deepEqual(output[0].bytes, Buffer.from('사진 #2\r\n' + value))
              await blank()
            }
            assert.deepEqual(issues, [])
          } finally {
            files.close()
          }
        }, { acceptDownloads: true })
      }
    })))
}

test('multiple, late and unreadable downloads are not successful single files', () =>
  fixture(dir => withBrowser('chromium', browser =>
    visitFile(browser, dir, screens[0], async page => {
      await page.getByRole('textbox').fill('small lesson')
      const click = () => page.getByRole('button').click()
      const files = watchDownloads(page)
      const two = await files.during(async () => {
        await click()
        await click()
      })
      assert.equal(two.length, 2)
      const late = page.waitForEvent('download')
      await click()
      await late
      await assert.rejects(files.during(click), /Out-of-step/)
      assert.throws(() => files.close(), /Out-of-step/)
      const tiny = watchDownloads(page, { maxBytes: 4 })
      await assert.rejects(tiny.during(click), /exceeds inspection/)
      tiny.close()
      await assert.rejects(tiny.during(click), /observer is closed/)
    }, { acceptDownloads: true }))))

test('offline opener blocks downloads by default', () =>
  fixture(dir => withBrowser('chromium', browser =>
    visitFile(browser, dir, screens[0], async page => {
      await page.getByRole('textbox').fill('no opt-in')
      const files = watchDownloads(page)
      try {
        await assert.rejects(files.during(() => page.getByRole('button').click()), /acceptDownloads|disabled/)
      } finally {
        files.close()
      }
    }))))

test('events after the click, a second export, and overlapping observations are distinguished', () =>
  fixture(dir => withBrowser('chromium', browser =>
    visitFile(browser, dir, screens[1], async page => {
      await page.getByRole('textbox').fill('timing')
      const observer = watchDownloads(page)
      const trigger = () => page.evaluate(() => {
        const btn = document.querySelector('button')
        setTimeout(() => btn.click(), 75)
        setTimeout(() => btn.click(), 175)
      })
      const pending = observer.during(trigger, { quiet: 400 })
      await assert.rejects(observer.during(() => {}), /another download/)
      assert.throws(() => observer.close(), /not finished/)
      assert.equal((await pending).length, 2)
      observer.close()
    }, { acceptDownloads: true }))))
