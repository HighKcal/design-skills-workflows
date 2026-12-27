import assert from 'node:assert/strict'
import { settle } from '../../../research/browser.mjs'
import { center, checkPhoto, joinText, readyPhoto, scenes, story, visibleAsset, picture, word } from './facts.mjs'

// Use each site's displayed controls. Do not read the application's internal selection.
export async function storyUI(page) {
  if (await page.locator('.plate .print[data-view]').count() === 5) {
    return {
      kind: 'together',
      photos: page.locator('article figure.plate img'),
      buttons: page.locator('article figure.plate button.print'),
      chapters: page.locator('article .prose'), choices: page.locator('.choices [data-choice]'),
      selected: el => el.matches('[aria-pressed=true]'),
      result: page.locator('#response'), popup: page.locator('#viewer'),
      stage: page.locator('#viewer .port'), prev: page.locator('#prev'),
      next: page.locator('#next'), close: page.locator('#exit'), zoom: page.locator('#fit')
    }
  }
  if (await page.locator('article .scene a.photo').count() === 5) {
    return {
      kind: 'advance',
      photos: page.locator('article .scene a.photo img'),
      buttons: page.locator('article .scene a.photo'),
      chapters: page.locator('article .scene'), choices: page.locator('.choices .choice'),
      selected: el => Boolean(el.querySelector(':checked')),
      result: page.locator('#postcard'), popup: page.locator('#viewer'),
      stage: page.locator('#viewer .stage'), prev: page.locator('#viewer .previous'),
      next: page.locator('#viewer .next'), close: page.locator('#viewer .dismiss'),
      zoom: page.locator('#viewer .zoom')
    }
  }
  if (await page.locator('.scene figure button[data-open]').count() === 5) {
    return {
      kind: 'juxtapose',
      photos: page.locator('.scene figure button[data-open] img'),
      buttons: page.locator('.scene figure button[data-open]'),
      chapters: page.locator('main .scene'), choices: page.locator('#choices label'),
      selected: el => Boolean(el.querySelector(':checked')),
      result: page.locator('#invitation-result'), popup: page.locator('#viewer'),
      stage: page.locator('#stage'), prev: page.locator('#prev'),
      next: page.locator('#next'), close: page.locator('#dismiss'), zoom: page.locator('#scale')
    }
  }
  if (await page.locator('.spread figure .inspect').count() === 5) {
    return {
      kind: 'alternate',
      photos: page.locator('.spread figure img'), buttons: page.locator('.spread figure .inspect'),
      chapters: page.locator('.spread .copy'), choices: page.locator('.choices button'),
      selected: el => el.matches('[aria-pressed=true]'),
      result: page.locator('#response'), popup: page.locator('#viewer'),
      stage: page.locator('#viewer .stage'), prev: page.locator('#before'),
      next: page.locator('#after'), close: page.locator('#viewer [data-close]'),
      zoom: page.locator('#detail-button')
    }
  }
  throw Error('Unknown article controls')
}

export async function chapter(ui, i) {
  const photo = ui.photos.nth(i)
  await center(photo)
  await readyPhoto(photo)
  const expected = { ...picture(scenes[i]), title: scenes[i].title }
  const observe = async () => {
    const text = await ui.chapters.nth(i).innerText()
    return { ...await visibleAsset(photo), title: scenes.find(s => word(text, s.title))?.title }
  }
  assert.deepEqual(await observe(), expected)
  return { target: photo, file: scenes[i].src, files: scenes.map(s => s.src), expected, observe }
}

export async function readArticle(page, ui) {
  const text = joinText(await page.locator('main').innerText())
  assert.ok(word(text, story.title))
  const parts = [...story.intro, ...scenes.flatMap(s => [s.title, s.body]), story.ending, story.prompt]
  let last = -1
  for (const phrase of parts) {
    const position = text.indexOf(joinText(phrase), last + 1)
    assert.ok(position > last, 'Check article text and order: ' + phrase)
    last = position
  }
  const body = await page.locator('body').innerText()
  assert.ok(word(body, story.agency), 'Identify the agency')
  const credits = await page.locator('a:visible').evaluateAll(list =>
    list.map(el => [el.href, el.innerText, el.closest('figure, li, section')?.innerText ?? '',
      el.getAttribute('aria-label') ?? '', el.closest('figure')?.querySelector('img')?.getAttribute('src')]))
  for (const s of scenes) {
    assert.ok(credits.some(([href, value, context, label, image]) => href === s.source &&
      (word(value, s.credit) || word(context, s.credit)) &&
      (image === s.src || word(context, s.title) || word(label, s.title))),
      'Confirm credit source: ' + s.credit)
  }
  for (const i of [0, 1, 2, 3, 4, 3, 4]) await chapter(ui, i)
}

export async function offerState(ui) {
  const chosen = []
  for (let i = 0; i < await ui.choices.count(); i++) {
    if (await ui.choices.nth(i).evaluate(ui.selected)) chosen.push(i)
  }
  const text = (await ui.result.count() && await ui.result.isVisible()) ? await ui.result.innerText() : ''
  const matching = key => scenes.flatMap((s, i) => word(text, s[key]) ? [i] : [])
  return { chosen, first: matching('firstWords'), walk: matching('walk') }
}

export function offer(i) {
  const keys = i === null ? [] : [i]
  return { chosen: keys, first: [...keys], walk: [...keys] }
}

export async function checkOffer(ui, i) {
  assert.deepEqual(await offerState(ui), offer(i))
  if (i !== null) {
    const preview = ui.result.locator('img:visible')
    if (await preview.count()) {
      await readyPhoto(preview)
      // The preview may be below the fold. Check its identity separately from placement.
      const { source, size, decoded } = await visibleAsset(preview)
      const expected = picture(scenes[i])
      assert.deepEqual({ source, size, decoded }, { source: expected.source, size: expected.size, decoded: true })
    }
  }
}

export async function choose(ui, i, touch = false) {
  const option = ui.choices.nth(i)
  await center(option)
  const thumb = option.locator('img')
  if (await thumb.count()) {
    await readyPhoto(thumb)
    await checkPhoto(thumb, scenes[i])
  }
  await option[touch ? 'tap' : 'click']()
  await settle(option.page())
  await checkOffer(ui, i)
}

export async function coreStory(page) {
  const ui = await storyUI(page)
  await readArticle(page, ui)
  for (const i of [1, 3, 1, 0, 2, 4, 3, 4]) await choose(ui, i)
  return ui.kind
}
