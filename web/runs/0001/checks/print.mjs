import assert from 'node:assert/strict'
import { button, compare } from './common.mjs'
import { total } from './price.mjs'

const money = n => n.toLocaleString('ko-KR')+'원'
await compare('print',async ({page,act,record,notes})=>{
  const qty=page.getByRole('spinbutton',{name:'수량'}).or(page.getByRole('textbox',{name:'수량'}))
  const amount=page.locator('#amount')
  const stored=page.locator('#saved-total,#stored-total')
  const savedSpec=page.locator('#saved-options,#stored-options')
  const store=button(page,/^견적 보관|^보관 중|^보관 완료|^보관본 교체/)
  const check = async n => {
    assert.equal(await amount.isVisible(),true)
    assert.equal((await amount.innerText()).replace(/\s/g,''),money(n))
  }
  const option = name => page.getByRole('radio',{name:new RegExp('^'+name)})
  const choose = async name => {
    await act(option(name).locator('..'))
    assert.equal(await option(name).isChecked(),true)
  }
  const expected = n => total('귀리 재생지','군청','양면',n)
  await check(20000)
  const original=await page.getByRole('img',{name:/백색 면지.*먹/}).count()
  assert.ok(original>0)
  for (const name of ['귀리 재생지','군청','양면']) await choose(name)
  assert.ok(await page.getByRole('img',{name:/귀리 재생지.*군청/}).count())
  await page.locator('h1').scrollIntoViewIfNeeded()
  await record(page,'stock','05')
  for (const n of [190,200]) {
    await qty.fill(String(n))
    await check(expected(n))
  }
  await act(store)
  await qty.fill('500')
  await check(expected(500))
  await amount.evaluate(el=>el.scrollIntoView({block:'center'}))
  await record(page,'compare','06')
  assert.equal(await stored.innerText(),money(49600))
  for (const text of ['귀리 재생지','군청','양면','200장']) assert.ok((await savedSpec.innerText()).includes(text))
  assert.ok((await page.locator('#difference').innerText()).includes(money(62400)))
  const messages=[]
  for (const invalid of ['', '55', '510']) {
    await qty.fill(invalid)
    await qty.evaluate(el=>el.scrollIntoView({block:'center'}))
    assert.equal(await store.isDisabled(),true)
    assert.doesNotMatch(await amount.innerText(),/\d+원/)
    assert.equal(await stored.innerText(),money(49600))
    const error=page.getByRole('alert')
    assert.ok(await error.isVisible())
    messages.push(await error.innerText())
    if (invalid==='55') await record(page,'invalid','07')
  }
  notes.errors=messages
  await qty.fill('50')
  for (const name of ['백색 면지','형광 주홍','단면']) await choose(name)
  await check(total('백색 면지','형광 주홍','단면',50))
  await act(button(page,/불러오기/))
  for (const name of ['귀리 재생지','군청','양면']) assert.ok(await option(name).isChecked())
  assert.equal(await qty.inputValue(),'200')
  await check(expected(200))
  await record(page,'restored')
})
