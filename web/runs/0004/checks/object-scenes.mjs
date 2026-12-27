import { center } from './facts.mjs'
import { objectUI, inspect, dismiss, assign, typeNote, sheetState, assertSheet, guard, blank, row } from './objects.mjs'

export const note = {
  study: 'Keep the lower rim plain near six.',
  old: 'Discard this first note',
  warm: 'Keep 3 gaps & leave a 2 mm bridge.',
  edit: 'Trace three gaps — café, 2 mm.',
  other: 'Gold faces inward at 12 and 6.'
}

export async function prepareSheet(ui, action = 'pointer', step = async () => {}) {
  const expected = blank()
  await assertSheet(ui, expected)
  await step('empty', expected)
  for (const [role, id, value] of [
    ['study', 25672, note.study],
    ['warm', 24780, note.old],
    ['warm', 24781, note.warm]
  ]) {
    const photo = guard(id)
    await assign(ui, role, photo, action)
    expected[role] = row(photo)
    await assertSheet(ui, expected)
    await step('blank-' + id, expected)
    await typeNote(ui, role, value, action)
    expected[role] = row(photo, value)
    await assertSheet(ui, expected)
    await step('filled-' + id, expected)
  }
  return expected
}

export async function objectShots(page, out, masks, { shot, expose }) {
  const ui = await objectUI(page)
  const inspectPhoto = await inspect(ui, guard(24781))
  await page.mouse.move(0, 0)
  await expose(page, out, masks, '05-detail', inspectPhoto)
  await dismiss(ui)
  const expected = await prepareSheet(ui)
  await center(ui.sheet)
  await page.mouse.move(0, 0)
  await shot(page, out, '06-sheet', { expected, observe: () => sheetState(ui) })
}
