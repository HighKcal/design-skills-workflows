import assert from 'node:assert/strict'
import test from 'node:test'
import {firefox} from 'playwright'
import {withBrowser,settle} from '../research/browser.mjs'
import {openShop} from '../research/continuity/check.mjs'
import {compareSlips,enterNames,star,emoji,samples} from '../research/surface/stars.mjs'

async function warning(page,issues) {
  const edit=page.locator('#rename')
  const fields=page.locator('#person-form input')
  const first=fields.first(), second=fields.last()
  const status=page.locator('#warning')
  const text=star+'\ufe0e'
  const before=await page.locator('.who b').allTextContents()
  await edit.click()
  for(const [values,field,why] of [
    [[star,star],second,/다르게/],
    [['가을','가을'.normalize('NFD')],second,/다르게/],
    [['눈', '눈\u200d'],second,/제어/],
    [['아주아주빛나는별님',star],first,/여덟/],
    [samples.plain,second,/같은 이름/],
    [samples.reversed,second,/같은 이름/],
    [[text,emoji],second,/같은 이름/],
    [[' 밤하늘⭐ ',text],second,/같은 이름/]
  ]){
    assert.equal(await enterNames(page,values),false)
    assert.match(await status.innerText(),why)
    assert.equal(await field.getAttribute('aria-invalid'),'true')
    assert.equal(await field.getAttribute('aria-describedby'),'warning')
    assert.ok(await field.evaluate(node=>node===document.activeElement))
    assert.deepEqual(await fields.evaluateAll(fs=>fs.map(f=>f.value)),values)
    assert.deepEqual(await page.locator('.who b').allTextContents(),before)
    await page.evaluate(()=>{
      const dialog=document.querySelector('#names').getBoundingClientRect()
      for(const target of [document.activeElement,document.querySelector('#warning')]){
        const box=target.getBoundingClientRect()
        if(box.top<dialog.top||box.bottom>dialog.bottom)throw Error('Hidden '+target.tagName)
      }
    })
  }
  await page.keyboard.press('Escape')
  await edit.click()
  assert.deepEqual(await fields.evaluateAll(fs=>fs.map(f=>f.value)),before)
  assert.equal(await enterNames(page,[emoji,star]),false)
  const accepted=['달빛운동장친구⭐\ufe0f','달빛운동장친구1']
  await second.fill(accepted[1])
  assert.equal(await status.textContent(),'')
  assert.equal(await page.locator('[aria-invalid]').count(),0)
  await first.fill(accepted[0])
  await first.press('Enter')
  await settle(page)
  assert.ok(await page.locator('#names').isHidden())
  assert.deepEqual(await page.locator('.who b').allTextContents(),accepted)
  assert.ok((await page.locator('.who').first().getAttribute('aria-label')).includes(accepted[0]))
  await page.locator('#exchange').click()
  await page.locator('#turn').click()
  assert.equal(await page.locator('#to').innerText(),accepted[0])
  if(await page.locator('#compare').isVisible())await page.keyboard.press('Escape')
  await page.locator('#view').click()
  assert.deepEqual(await page.locator('.slip li b').allTextContents(),accepted)
  assert.deepEqual(await page.locator('.slip li p').allTextContents(),['스핀','랠리'])
  await page.locator('#return').click()
  await page.locator('#studio').waitFor()
  await edit.click()
  assert.deepEqual(await fields.evaluateAll(fs=>fs.map(f=>f.value)),accepted)
  assert.equal(await enterNames(page,[star,emoji]),false)
  await page.goForward()
  await page.locator('#proof').waitFor()
  assert.ok(await page.locator('#names').isHidden())
  assert.deepEqual(await page.locator('.slip li b').allTextContents(),accepted)
  assert.deepEqual(issues,[])
}

for(const engine of ['chromium','firefox','webkit'])for(const edition of ['studio','together']){
  test(`${engine} ${edition} keeps the same two people through warning, correction and history`,async()=>{
    await withBrowser(engine,browser=>openShop(browser,edition,{width:320,height:320},warning))
  })
  test(`${engine} ${edition} requests distinct nicknames and preserves the two different symbols`,async()=>{
    await withBrowser(engine,async browser=>{
      const result=await compareSlips(browser,edition)
      assert.equal(result.plain,false)
      assert.equal(result.reversed,false)
      assert.ok(result.distinct&&result.exchanged)
      assert.ok(result.control.changed>0)
    })
  })
}

test('Firefox minimum size 20 keeps the message beside the field that needs editing',async()=>{
  const browser=await firefox.launch({firefoxUserPrefs:Object.fromEntries(
    ['ko','x-western','x-unicode','ja','zh-CN'].map(key=>['font.minimum-size.'+key,20]))})
  try{
    for(const edition of ['studio','together']){
      for(const [width,height] of [[320,320],[558,320]]){
        await openShop(browser,edition,{width,height},warning)
      }
    }
  }finally{await browser.close()}
})
