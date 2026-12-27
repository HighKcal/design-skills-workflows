import assert from 'node:assert/strict'
import { photos, base, center, picture, readyPhoto, stable, visibleAsset } from './facts.mjs'
import { activate, focused, pressTo } from './navigation.mjs'

export const roles = ['warm', 'study']
export const guard = name => {
  const photo = photos.find(x => x.image === 'assets/' + name + '.jpg')
  assert.ok(photo, 'Invalid reference photo')
  return photo
}
const shapes = {
  gallery: {
    tiles: '#gallery .tile', photo: '#viewport img', number: '#object-number',
    sheet: '#lesson', save: '#download-file', add: '.choose', edit: '.text-action',
    assigned: '.preview', menu: '#options button', close: '#viewer .dismiss'
  },
  cards: {
    tiles: '#photos > button.photo', photo: '#stage img', number: '#object-number',
    sheet: '.lesson', save: '#download', add: '.choose', edit: '.change',
    assigned: '.review', menu: '#thumbnails button', close: '#viewer .close'
  },
  list: {
    tiles: '#thumbnails button.library-photo', photo: '#photo', number: '#photo-number',
    sheet: '#sheet', save: '#download-button', add: '.add', edit: '.text-button',
    assigned: '.show-assigned', menu: '#choices button', apply: '#apply'
  },
  strip: {
    tiles: '#strip button', photo: '#image', number: '#number',
    sheet: '#lesson', save: '#download', add: '.assign', edit: '.change',
    assigned: '.review', menu: '#choices button', apply: '#confirm'
  }
}
export async function objectUI(page) {
  const kinds = []
  for (const [kind, scheme] of Object.entries(shapes))
    if (await page.locator(scheme.tiles).count() === 6) kinds.push(kind)
  assert.equal(kinds.length, 1, 'Need a single set of six photos')
  const kind = kinds[0], s = shapes[kind]
  const sheet = page.locator(s.sheet)
  const slot = role => sheet.locator('.exercise').nth(roles.indexOf(role))
  const matches = (list, photo) => page.locator(list).filter({
    has: page.locator('img[src$="/' + base(photo.image) + '"]')
  })
  return { page, kind, sheet, slot, save: page.locator(s.save), photo: page.locator(s.photo),
    number: page.locator(s.number), tile: photo => matches(s.tiles, photo),
    option: photo => matches(s.menu, photo),
    note: role => slot(role).locator('textarea'), assigned: role => slot(role).locator(s.assigned),
    add: role => slot(role).locator(s.add), edit: role => slot(role).locator(s.edit),
    apply: s.apply && page.locator(s.apply), close: s.close && page.locator(s.close) }
}

export async function inspect(ui, photo, action = 'pointer') {
  await activate(ui.tile(photo), action)
  await readyPhoto(ui.photo)
  if (action === 'pointer') await center(ui.photo)
  const expected = { ...picture(photo), number: photo.number }
  const observe = async () => ({
    ...await visibleAsset(ui.photo), number: (await ui.number.innerText()).trim()
  })
  const read = await observe()
  assert.ok(await ui.number.isVisible())
  if (action === 'pointer') assert.deepEqual(read, expected)
  else {
    // A strip or a sheet may have scrolled the photo out of view. Keep placement as an observation.
    assert.deepEqual([read.source, read.number, read.size, read.decoded],
      [expected.source, expected.number, expected.size, expected.decoded])
  }
  return { target: ui.photo, file: photo.image, files: photos.map(p => p.image), expected, observe }
}

export async function dismiss(ui, action = 'pointer') {
  if (!ui.close) return
  if (action === 'keys') await ui.page.keyboard.press('Escape')
  else await activate(ui.close, action)
  await ui.close.waitFor({ state: 'hidden' })
  await stable(ui.page)
}

export async function assign(ui, role, photo, action = 'pointer') {
  assert.ok(roles.includes(role))
  const label = role === 'warm' ? /Warm-up/ : /Study/
  if (await ui.assigned(role).isVisible()) {
    await activate(ui.edit(role), action)
    await activate(ui.option(photo), action)
    if (ui.kind === 'cards') {
      await activate(ui.page.locator('#actions button').filter({ hasText: label }), action)
      const proceed = ui.page.locator('#proceed')
      if (await proceed.isVisible()) await activate(proceed, action)
    }
    if (ui.apply) await activate(ui.apply, action)
    if (ui.kind === 'gallery' && await ui.page.locator('#apply-change').isVisible())
      await activate(ui.page.locator('#apply-change'), action)
  } else {
    await inspect(ui, photo, action)
    const assign = ui.close
      ? ui.page.locator(ui.kind === 'gallery' ? '#assign button' : '#actions button').filter({ hasText: label })
      : ui.add(role)
    await activate(assign, action)
  }
  await ui.page.locator('#picker').waitFor({ state: 'hidden' })
  if (ui.close) await ui.close.waitFor({ state: 'hidden' })
  await readyPhoto(ui.assigned(role).locator('img'))
  await stable(ui.page)
}

export async function typeNote(ui, role, text, action = 'pointer') {
  const field = ui.note(role)
  if (action === 'keys' || action === 'touch') {
    if (action === 'touch') await field.tap()
    else if (!await focused(field)) await pressTo(field)
    await ui.page.keyboard.press('Control+a')
    if (text) await ui.page.keyboard.insertText(text)
    else await ui.page.keyboard.press('Backspace')
  } else await field.fill(text)
  await stable(ui.page, 60)
  assert.equal(await field.inputValue(), text)
}

export async function sheetState(ui) {
  const result = {}
  for (const key of roles) {
    const assignment = ui.assigned(key)
    const note = ui.note(key)
    const entry = { number: null, file: null, note: await note.isVisible() ? await note.inputValue() : '' }
    if (await assignment.isVisible()) {
      const text = await assignment.innerText()
      const holder = photos.filter(p => text.includes(p.number))
      entry.number = holder.length === 1 ? holder[0].number : text
      await readyPhoto(assignment.locator('img'))
      entry.file = (await visibleAsset(assignment.locator('img'))).source
    }
    result[key] = entry
  }
  return result
}

export const row = (photo = null, note = '') => ({
  number: photo?.number ?? null, file: photo ? base(photo.image) : null, note
})
export const blank = () => ({ warm: row(), study: row() })
export const assertSheet = async (ui, desired) => assert.deepEqual(await sheetState(ui), desired)
