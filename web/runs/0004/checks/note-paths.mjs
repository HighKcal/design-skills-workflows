// An independent check of blank notes. Do not use trim() or the file parser
// to decide whether a file should arrive. Keep the other role filled.
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { screens, withBrowser, visit, outputFolder } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { objectUI, assertSheet } from './objects.mjs'
import { prepareSheet, note } from './object-scenes.mjs'
import { stable, center } from './facts.mjs'
import { engines } from './matrix.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
assert.ok(args.every(a => [...engines, '--paired', '--render', '--paste'].includes(a)))
const sides = args.includes('--paired') ? ['pair/A', 'pair/B'] : ['before', 'after']
const selected = engines.filter(value => args.includes(value))
const directory = args.includes('--render') ? await mkdtemp(join(await outputFolder('work/0004'), 'notes-')) : null
if (directory) console.error(directory)

// Unicode 17 PropList, White_Space. CR and CRLF are normalized in textarea values.
// The third diagnostic has a separate class. It contains format controls.
const inputs = [
  ['ordinary', ' \t\n\u00a0\u1680\u2000\u2007\u2009\u2028\u2029\u202f\u205f\u3000'],
  ['nel', '\u0085'],
  ['format', '\u200b\u200c\u200d\u200e\u200f\u2060\ufeff'],
  ['mark', '↙ 3 mm · 선을 남겨요.']
]
const numeric = s => Array.from(s, c => c.codePointAt(0).toString(16))

async function paste(page, field, value) {
  // Copy only our own fixture in a second, local document in the same
  // headless browser. Reject any unexpected payload before it can be pasted.
  const scratch = await page.context().newPage()
  try {
    await scratch.setContent('<textarea aria-label="Source"></textarea>')
    await scratch.locator('textarea').fill(value)
    assert.equal(await scratch.locator('textarea').inputValue(), value)
    await scratch.keyboard.press('Control+a')
    await scratch.keyboard.press('Control+c')
  } finally { await scratch.close() }
  await page.bringToFront()
  await field.click()
  await page.keyboard.press('Control+a')
  await field.evaluate((el, expected) => {
    const state = { copied: false, edited: false }
    window.samplePaste = state
    el.addEventListener('paste', event => {
      state.copied = event.isTrusted && event.clipboardData.getData('text/plain') === expected
      if (!state.copied) event.preventDefault()
    }, { once: true })
    el.addEventListener('input', event => {
      state.edited = event.isTrusted && event.inputType === 'insertFromPaste'
    }, { once: true })
  }, value)
  await page.keyboard.press('Control+v')
  await stable(page)
  return page.evaluate(() => window.samplePaste)
}

async function check(page, prefix) {
  const ui = await objectUI(page)
  const downloads = watchDownloads(page)
  const expected = await prepareSheet(ui)
  const samples = []
  try {
    for (const role of ['warm', 'study']) {
      const other = role === 'warm' ? 'study' : 'warm'
      const field = ui.note(role)
      const examples = args.includes('--paste') ? [['spaces', '  '], inputs[1], inputs[3]] : inputs
      for (const [type, value] of [...examples, ['restore', note[role]]]) {
        let evidence
        if (args.includes('--paste') && type !== 'restore') {
          evidence = await paste(page, field, value)
          assert.ok(evidence.copied && evidence.edited, 'Could not verify a trusted paste for ' + type)
        } else {
          await field.click()
          await page.keyboard.press('Control+a')
          await page.keyboard.insertText(value)
          await stable(page)
        }
        const observed = await field.inputValue()
        expected[role].note = observed
        await assertSheet(ui, expected)
        await center(ui.sheet)
        const disabled = await ui.save.isDisabled()
        if (prefix && type === 'nel') {
          await page.mouse.move(0, 0)
          await page.screenshot({ path: prefix + '-' + role + '.png', caret: 'hide' })
        }
        const files = disabled ? [] : await downloads.during(() => ui.save.click(), { timeout: 700, quiet: 150 })
        assert.ok(files.length <= 1)
        await assertSheet(ui, expected)
        const record = { role, type, evidence, same: value === observed, observed: numeric(observed),
          disabled, received: files.length }
        for (const { bytes } of files) {
          const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
          assert.ok(text.includes(expected[other].note), 'Other note was changed')
          for (const item of Object.values(expected)) assert.ok(text.includes(item.number) && text.includes(item.file))
          if (type === 'nel') record.text = text.replaceAll('\u0085', '<U+0085>')
          record.kept = text.includes(value)
        }
        samples.push(record)
      }
    }
  } finally { downloads.close() }
  return samples
}

for (const engine of selected.length ? selected : engines) await withBrowser(engine, async browser => {
  for (const vp of screens.slice(0, 2))
    for (const pair of ['objects1', 'objects2']) for (const side of sides) {
      const key = [engine, vp.width, pair, side.split('/').at(-1)].join('-')
      await visit(browser, join(root, side, 'out', pair), vp, async (page, issues) => {
        const samples = await check(page, directory && join(directory, key))
        console.log(JSON.stringify({ engine, width: vp.width, pair, side, samples, issues }))
      }, { acceptDownloads: true })
    }
})
