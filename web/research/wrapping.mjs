// Read actual line fragments from the interactive specimen, independently of its result label.
import assert from 'node:assert/strict'
import { settle, withBrowser, visit } from './browser.mjs'
import { audit, layout } from './signals.mjs'

const modes = ['normal','keep','legacy','flexible','bounded']
const samples = ['일반 제목','긴 기관명','영문 코드']
const screen = {width:320,height:640}

async function readRow(page, index) {
  return page.locator('article').nth(index).evaluate(row => {
    const title = row.querySelector('h2')
    const range = document.createRange()
    const lines = new Map()
    // Only the three bundled strings, whose glyphs each occupy one UTF-16 code unit.
    for (let i=0; i<title.textContent.length; i++) {
      range.setStart(title.firstChild,i)
      range.setEnd(title.firstChild,i+1)
      const {top} = range.getBoundingClientRect()
      lines.set(top,(lines.get(top) || '') + title.textContent[i])
    }
    const edge=row.getBoundingClientRect().right
    return {
      spill:Math.max(0,Math.round(row.lastElementChild.getBoundingClientRect().right-edge)),
      lines:[...lines.values()].map(s=>s.trim()).filter(Boolean).join(' / ')
    }
  })
}

for (const engine of ['chromium','firefox','webkit']) {
  await withBrowser(engine, browser => visit(browser,'research/wrap-lab',screen,async (page,issues) => {
    console.log(engine,browser.version())
    const size = page.getByRole('slider',{name:'제목 크기'})
    const mode = page.getByRole('combobox',{name:'A 줄바꿈 방식'})
    const reset = page.getByRole('button',{name:'처음으로'})
    const textbox = page.getByRole('textbox',{name:'직접 입력'})
    const region = page.getByRole('region',{name:/A 제목과 공개 상태/})
    await region.focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => document.activeElement.scrollLeft > 0)
    for (const px of [16,24]) {
      await reset.click()
      await settle(page)
      for (let step=24; step>px; step--) await size.press('ArrowLeft')
      assert.equal(await size.inputValue(),String(px))
      for (const sample of samples) {
        await page.getByRole('button',{name:sample,exact:true}).click()
        for (const key of modes) {
          await mode.selectOption(key)
          await settle(page)
          const data=await readRow(page,0)
          const control=await readRow(page,1)
          const label=await page.locator('.result').first().textContent()
          const reported=Number.parseInt(label,10)||0
          assert.ok(Math.abs(data.spill-reported)<=1,'Incorrect result label '+label)
          assert.equal(control.spill,0)
          if (key==='flexible' || key==='bounded') assert.equal(data.spill,0)
          if (sample==='영문 코드' && key==='keep') assert.ok(data.spill>0)
          assert.equal((await layout(page)).overflow,0)
          console.log([px,sample,key,data.spill,data.lines].join('\t'))
        }
      }
    }
    await textbox.fill('사용자가 고른 자료')
    await page.getByRole('slider',{name:'모의 화면 폭'}).press('End')
    await settle(page)
    assert.equal(await page.locator('h2').last().textContent(),'사용자가 고른 자료')
    assert.equal((await layout(page)).overflow,0)
    await reset.click()
    await settle(page)
    assert.equal(await mode.inputValue(),'keep')
    assert.equal(await size.inputValue(),'24')
    assert.equal(await page.locator('#width').inputValue(),'320')
    assert.equal(await textbox.inputValue(),'해양환경공동체기록보존관리위원회')
    assert.deepEqual(issues,[])
    if (engine==='chromium') {
      const result=await audit(page)
      assert.deepEqual(result.violations,[])
      console.log('Manual checks:',result.incomplete.map(rule=>rule.id))
    }
  }))
}
