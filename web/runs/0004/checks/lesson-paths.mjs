import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { watchDownloads } from '../../../research/downloads.mjs'
import { checkDownload } from '../frozen/bench/download/check.mjs'
import { photos, stable } from './facts.mjs'
import { activate, leaveAndReturn } from './navigation.mjs'
import { note, prepareSheet } from './object-scenes.mjs'
import { objectUI, inspect, dismiss, assign, typeNote, assertSheet, sheetState, guard, blank, row, roles } from './objects.mjs'

const photoFor = a => photos.find(p => p.number === a.number)
const eligible = expected => roles.every(r => !!expected[r].number && !!expected[r].note.trim())
  && expected.warm.number !== expected.study.number

export async function verifyDownload(ui, files, expected, action, staleNotes = []) {
  await assertSheet(ui, expected)
  const disabled = await ui.save.isDisabled()
  const want = eligible(expected)
  if (disabled) {
    assert.ok(!want, 'Complete sheet cannot be downloaded')
    return { disabled }
  }
  const results = await files.during(() => activate(ui.save, action),
    want ? { quiet: 120 } : { timeout: 0, quiet: 350 })
  assert.equal(results.length, Number(want), 'Number of files for current state')
  if (!want) return { disabled, received: 0 }
  const [{ name, bytes }] = results
  const { verdict, reasons, encoding, layout } = checkDownload(bytes, expected, { staleNotes })
  return { name, length: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
    verdict, reasons, encoding, layout, text: bytes.toString('utf8') }
}

export async function catalogue(page, action) {
  const ui = await objectUI(page)
  const details = []
  assert.match(await page.locator('html').getAttribute('lang'), /^en\b/i)
  for (const p of photos) {
    const probe = await inspect(ui, p, action)
    const { number, source, inView } = await probe.observe()
    details.push({ number, source, inView })
    await dismiss(ui, action)
  }
  return details
}

export async function duplicate(ui, expected, action) {
  // In each picker an already assigned photo should be unavailable. Test the
  // actual option and cancel the change, without bypassing a disabled control.
  await activate(ui.edit('warm'), action)
  const reserved = ui.option(photoFor(expected.study))
  await reserved.waitFor({ state: 'visible' })
  let disabled
  if (ui.kind === 'cards') {
    // Here selection opens a preview. It is the assignment itself which must be blocked.
    await activate(reserved, action)
    const apply = ui.page.locator('#actions button')
    assert.match(await apply.innerText(), /Study/)
    disabled = await apply.isDisabled()
  } else disabled = await reserved.isDisabled()
  await ui.page.keyboard.press('Escape')
  await ui.page.locator(ui.kind === 'cards' ? '#viewer' : '#picker').waitFor({ state: 'hidden' })
  await stable(ui.page)
  await assertSheet(ui, expected)
  return { disabled }
}

export async function corrections(page, action = 'pointer') {
  const ui = await objectUI(page)
  const files = watchDownloads(page)
  const records = {}
  try {
    const check = async (label, desired, stale = []) => {
      records[label] = await verifyDownload(ui, files, desired, action, stale)
      await assertSheet(ui, desired)
    }
    const expected = await prepareSheet(ui, action, async (key, desired) => {
      if (key === 'filled-24780') return // Complete but still the wrong photo for the class.
      await check(key, desired, key === 'filled-24781' ? [note.old] : [])
    })
    records.duplicate = await duplicate(ui, expected, action)
    for (const [label, text] of [['spaces', '   '], ['revision', note.edit]]) {
      await typeNote(ui, 'warm', text, action)
      expected.warm.note = text
      await check(label, expected, [note.old, note.warm])
    }
    await assign(ui, 'study', guard(25675), action)
    expected.study = row(guard(25675))
    await check('second-blank', expected)
    await typeNote(ui, 'study', note.other, action)
    expected.study.note = note.other
    await check('second', expected, [note.old, note.warm, note.study])
    return records
  } finally { files.close() }
}

export async function pickTwo(page, warm, study, order = roles) {
  const ui = await objectUI(page)
  const expected = blank()
  const files = watchDownloads(page)
  try {
    for (const role of order) {
      const chosen = role === 'warm' ? warm : study
      await assign(ui, role, chosen)
      expected[role] = row(chosen)
      await assertSheet(ui, expected)
      const text = (role === 'warm' ? 'Line ' : 'Loop ') + (photos.indexOf(chosen) + 1) + ' → fold in 2.'
      await typeNote(ui, role, text)
      expected[role].note = text
      await assertSheet(ui, expected)
    }
    return await verifyDownload(ui, files, expected, 'pointer')
  } finally { files.close() }
}

export async function lessonHistory(page) {
  const ui = await objectUI(page)
  const before = await prepareSheet(ui)
  const navigation = await leaveAndReturn(page)
  const after = await sheetState(ui)
  const files = watchDownloads(page)
  try {
    const returned = await verifyDownload(ui, files, after, 'pointer', [note.old])
    if (after.warm.number) {
      await activate(ui.assigned('warm'), 'pointer')
      await stable(page)
      assert.equal((await ui.number.innerText()).trim(), after.warm.number)
      await dismiss(ui)
      await assertSheet(ui, after)
    } else {
      await assign(ui, 'warm', photoFor(before.warm))
      const changed = { ...after, warm: row(photoFor(before.warm)) }
      await assertSheet(ui, changed)
    }
    return { navigation, before, after, returned, repeated: await sheetState(ui) }
  } finally { files.close() }
}
