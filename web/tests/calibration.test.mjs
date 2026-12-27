import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder, withBrowser, visit } from '../research/browser.mjs'
import { layout, focusSample, audit } from '../research/signals.mjs'

const screen = { width:320, height:640 }
const wrap = html => '<!doctype html><html lang="ko"><meta charset="utf-8"><title>연습</title><main>' +
  '<h1>차편</h1>' + html + '</main></html>'

test('calibration with controlled regressions', async t => {
  const dir = await mkdtemp(join(await outputFolder('.local/tmp'), 'cases-'))
  try {
    await writeFile(join(dir,'index.html'), wrap('<button>선택</button>'))
    await withBrowser('chromium', async browser => {
      await t.test('root width misses a clipped label, local clip probe catches it', async () => {
        await visit(browser, dir, screen, async page => {
          await page.setContent(wrap('<div style="overflow:hidden;width:80px;white-space:nowrap">저녁 급행열차 탑승권 교환처 변경</div>'))
          const broken = await layout(page)
          assert.equal(broken.overflow,0)
          assert.equal(broken.cut.length,1)
          await page.addStyleTag({ content:'div{white-space:normal!important}' })
          assert.deepEqual(await layout(page), { overflow:0, cut:[] })
        })
      })
      await t.test('Tab reaches a covered control that cannot be clicked', async () => {
        await visit(browser, dir, screen, async page => {
          await page.setContent(wrap('<button>선택</button><div style="position:fixed;inset:0;background:white"></div>'))
          const button = page.getByRole('button')
          await page.keyboard.press('Tab')
          assert.equal(await button.isVisible(),true)
          assert.equal((await focusSample(page)).visiblePoints,0)
          await assert.rejects(button.click({trial:true,timeout:300}), {name:'TimeoutError'})
          await page.addStyleTag({content:'div{display:none}'})
          assert.equal((await focusSample(page)).visiblePoints,9)
          await button.click({trial:true})
        })
      })
      await t.test('same confirmation text can mask the wrong saved item', async () => {
        for (const correct of [true,false]) {
          const write = correct ? 'this.value' : '"오전"'
          await writeFile(join(dir,'index.html'), wrap(
            '<button value="오전">오전</button><button value="오후">오후</button><p role="status"></p><output></output>' +
            '<script>document.querySelector("output").textContent=localStorage.choice||"";' +
            'for(const b of document.querySelectorAll("button")) b.onclick=function(){localStorage.choice='+write+
            ';document.querySelector("p").textContent="저장 완료"}</script>'))
          await visit(browser, dir, screen, async page => {
            await page.getByRole('button',{name:'오후'}).click()
            assert.equal(await page.locator('p').innerText(),'저장 완료')
            await page.reload()
            assert.equal(await page.locator('output').innerText()==='오후',correct)
          })
        }
      })
      await t.test('axe reports an unnamed button but missed checks stay separate', async () => {
        await visit(browser, dir, screen, async page => {
          await page.setContent(wrap('<button></button>'))
          const result = await audit(page)
          assert.ok(result.violations.some(item => item.id === 'button-name'))
          assert.ok(Array.isArray(result.incomplete))
          assert.notEqual(result.targetSize,'not run')
          await page.locator('button').evaluate(button => button.setAttribute('aria-label','선택'))
          assert.ok(!(await audit(page)).violations.some(item => item.id === 'button-name'))
        })
      })
    })
  } finally { await rm(dir, {recursive:true,force:true}) }
})
