import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { settle } from '../../../research/browser.mjs'

// Use the reviewed, frozen data only. Never use a page's own state as the answer.
function facts(task, key) {
  const window = {}
  const src = new URL('../frozen/brief/' + task + '/assets/data.js', import.meta.url)
  runInNewContext(readFileSync(src, 'utf8'), { window }, { timeout: 2000 })
  return structuredClone(window[key])
}

export const story = facts('story', 'story')
export const paper = facts('objects', 'paperCuts')
export const scenes = story.scenes
export const photos = paper.photos
export const joinText = x => x.normalize('NFC').replace(/[\s\u200b\u00ad]/gu, '')
export const word = (text, token) => joinText(text).includes(joinText(token))
export const base = x => x.split('/').at(-1)

export async function center(locator) {
  await locator.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }))
  await settle(locator.page())
}

export async function visibleAsset(target) {
  return target.evaluate(el => {
    const r = el.getBoundingClientRect()
    const css = getComputedStyle(el)
    const image = new URL(el.currentSrc || el.src || '', document.baseURI)
    return {
      source: image.pathname.split('/').at(-1), size: [el.naturalWidth, el.naturalHeight],
      decoded: el.complete && el.naturalWidth > 0,
      inView: r.width > 0 && r.height > 0 && r.left < innerWidth && r.right > 0 &&
        r.top < innerHeight && r.bottom > 0 && css.visibility === 'visible' && Number(css.opacity) > 0
    }
  })
}

export async function readyPhoto(locator) {
  await locator.waitFor({ state: 'visible' })
  await locator.evaluate(async el => {
    await Promise.race([el.decode(), new Promise((_, reject) =>
      setTimeout(() => reject(Error('Photo did not decode')), 4000))])
  })
  await settle(locator.page())
}
export const picture = item => ({
  source: base(item.src ?? item.image), size: [item.width ?? 1200, item.height ?? 1200],
  decoded: true, inView: true
})

export async function checkPhoto(locator, item) {
  assert.deepEqual(await visibleAsset(locator), picture(item))
}

export async function stable(page, ms = 120) {
  await page.waitForTimeout(ms)
  await settle(page)
}
