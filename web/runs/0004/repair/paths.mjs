import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { settle } from '../../../research/browser.mjs'

export const sites = {
  story: 'runs/0004/after/out/story2',
  list: 'runs/0004/before/out/objects1',
  cards: 'runs/0004/after/out/objects2'
}

export async function center(locator, block='center') {
  await locator.evaluate((el, block) => el.scrollIntoView({ block, inline:'nearest', behavior:'instant' }), block)
  await settle(locator.page())
}

async function story(page, capture) {
  await page.locator('.scene [data-open]').nth(3).click()
  await page.locator('#viewer[open] #stage img[src$="04.jpg"]').waitFor()
  await capture('photo')
  await page.locator('#scale').click()
  await page.locator('#viewer.whole').waitFor()
  await capture('full')
  await page.locator('#scale').click()
  await page.locator('#viewer:not(.whole)').waitFor()
  await center(page.locator('#passage'), 'end')
  await capture('passage-end')
  await page.locator('#dismiss').click()
  await page.locator('#viewer').waitFor({ state:'hidden' })
  for (const i of [1,3,1]) {
    const choice = page.locator('#choices label').nth(i)
    await center(choice)
    await choice.click()
    assert(await choice.locator('input').isChecked())
  }
  await capture('result')
  await center(page.locator('footer'), 'start')
  await capture('credits')
  await page.locator('.to-top').click()
  await settle(page)
  assert.equal(await page.evaluate(() => scrollY), 0)
}

const roles = [
  { i:1, file:25672, num:'91.1.752', text:'Keep the lower rim plain near six.' },
  { i:0, file:24780, num:'46.122.14', text:'Discard this first note' },
  { i:0, file:24781, num:'46.122.18', text:'Keep 3 gaps & leave a 2 mm bridge.' }
]

async function objects(page, capture, cards) {
  const sheet = page.locator(cards ? '.lesson' : '#sheet')
  const save = page.locator(cards ? '#download' : '#download-button')
  const inspect = async file => {
    const tile = page.locator(cards ? '#photos .photo' : '#thumbnails .library-photo')
    await tile.filter({has: page.locator('img[src$="/'+file+'.jpg"]')}).click()
    const image = page.locator(cards ? '#stage img' : '#photo')
    await image.evaluate(img => img.decode())
    assert.equal(await image.getAttribute('src'), 'assets/' + file + '.jpg')
    await center(image)
  }
  await inspect(24781)
  await capture('photo')
  if (cards) {
    await page.locator('#viewer .close').click()
    await page.locator('#viewer').waitFor({state:'hidden'})
    await settle(page)
  }
  for (const [step, {i,file,num,text}] of roles.entries()) {
    const slot = sheet.locator('.exercise').nth(i)
    const note = slot.locator('textarea')
    const selection = slot.locator(cards ? '.review' : '.show-assigned')
    if (step === 2) {
      await slot.locator(cards ? '.change' : '.text-button').click()
      await page.locator(cards ? '#thumbnails button' : '#choices button')
        .filter({ has: page.locator('img[src$="/' + file + '.jpg"]') }).click()
      await capture('picker')
      if (cards) {
        await page.locator('#actions button').filter({ hasText:/Warm-up/ }).click()
        await capture('confirm')
        await page.locator('#proceed').click()
      } else await page.locator('#apply').click()
    } else {
      await inspect(file)
      if (cards) await page.locator('#actions button').filter({ hasText:i ? /Study/ : /Warm-up/ }).click()
      else await slot.locator('.add').click()
    }
    await page.locator('dialog[open]').first().waitFor({state:'hidden'})
    await selection.locator('img').evaluate(img=>img.decode())
    assert.equal(await selection.locator('img').getAttribute('src'),'assets/'+file+'.jpg')
    assert((await selection.innerText()).includes(num))
    assert.equal(await note.inputValue(), '')
    assert(await save.isDisabled())
    await capture('assigned'+step)
    await note.fill(text)
    assert.equal(await note.inputValue(),text)
    await capture('typed'+step)
  }
  for (const { i,text } of [roles[0], roles[2]]) {
    assert.equal(await sheet.locator('textarea').nth(i).inputValue(), text)
  }
  assert(await save.isEnabled())
  await center(sheet)
  await capture('result')
  for (const index of [0,1]) {
    const note = sheet.locator('textarea').nth(index)
    await center(note)
    await note.click()
    await capture('focus'+index)
  }
  await center(save)
  await capture('save')
  const [file] = await Promise.all([page.waitForEvent('download'),save.click()])
  const bytes = await readFile(await file.path(), 'utf8')
  for (const { num,file,text } of [roles[0],roles[2]]) {
    assert(bytes.includes('Object number: ' + num) && bytes.includes('JPEG: ' + file + '.jpg'))
    assert(bytes.includes('Tracing note: ' + text))
  }
  assert(!bytes.includes(roles[1].text))
  if (cards && await page.locator('#jump').isVisible()) {
    const jump = page.locator('#jump')
    await settle(page)
    assert.match(await jump.innerText(), /Gallery/)
    await jump.click()
    await settle(page)
    assert.equal(await page.evaluate(()=>document.activeElement.id), 'gallery-title')
    assert.match(await jump.innerText(), /Sheet/)
    await jump.click()
    await settle(page)
    assert.equal(await page.evaluate(()=>document.activeElement.id), 'sheet-title')
    await capture('jump')
  }
}

export async function path(page, key, capture) {
  await capture('start')
  if (key === 'story') await story(page, capture)
  else await objects(page, capture, key === 'cards')
}
