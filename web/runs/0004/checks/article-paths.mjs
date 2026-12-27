import assert from 'node:assert/strict'
import { settle } from '../../../research/browser.mjs'
import { center, checkPhoto, readyPhoto, scenes, stable, word } from './facts.mjs'
import { activate, focused, leaveAndReturn, pressTo, visibleFocus } from './navigation.mjs'
import { checkOffer, choose, offer, offerState, storyUI } from './story.mjs'

export async function inViewer(ui, i) {
  await ui.popup.waitFor({ state: 'visible' })
  const image = ui.stage.locator('img:visible')
  await readyPhoto(image)
  await checkPhoto(image, scenes[i])
  assert.ok(word(await ui.popup.innerText(), scenes[i].title), 'Current title in viewer')
  return image
}

export async function seeDetails(page, action) {
  const ui = await storyUI(page)
  const first = ui.buttons.nth(3)
  await activate(first, action)
  await inViewer(ui, 3)
  const targets = [[ui.next, 4], [ui.prev, 3], [ui.next, 4]]
  for (const [key, index] of targets) {
    await activate(key, action)
    await inViewer(ui, index)
  }
  if (action === 'keys') await page.keyboard.press('Escape')
  else await activate(ui.close, action)
  await ui.popup.waitFor({ state: 'hidden' })
  await stable(page)
  return { returned: await focused(first) }
}

export async function byKeys(page) {
  const ui = await storyUI(page)
  const stops = []
  const radio = await ui.choices.locator('input[type="radio"]').count() === 5
  for (let i = 0; i < 5; i++) {
    const target = ui.choices.nth(i)
    if (i > 0 && radio) {
      await page.keyboard.press('ArrowRight')
      assert.ok(await focused(target), 'Next radio')
    } else {
      await pressTo(target)
      await page.keyboard.press('Space')
    }
    await settle(page)
    await checkOffer(ui, i)
    stops.push(await visibleFocus(target))
  }
  if (radio) await page.keyboard.press('ArrowLeft')
  else {
    await pressTo(ui.choices.nth(3), 'Shift+Tab')
    await page.keyboard.press('Space')
  }
  await settle(page)
  await checkOffer(ui, 3)
  return { stops }
}

export async function articleHistory(page) {
  const ui = await storyUI(page)
  const rows = []
  for (const i of [1, 3, 4]) {
    await choose(ui, i)
    const navigation = await leaveAndReturn(page)
    const state = await offerState(ui)
    const consistent = (state.chosen.length === 0 || state.chosen.length === 1)
      && JSON.stringify(state) === JSON.stringify(offer(state.chosen[0] ?? null))
    const same = ui.choices.nth(i)
    await center(same)
    await same.click()
    await stable(page)
    const again = await offerState(ui)
    rows.push({ i, navigation, state, consistent, again,
      selected: JSON.stringify(again) === JSON.stringify(offer(i)) })
  }
  return rows
}

export async function touchOffers(page) {
  const ui = await storyUI(page)
  for (const i of [1, 3, 1, 4, 0, 2]) await choose(ui, i, true)
  return { count: 6 }
}
