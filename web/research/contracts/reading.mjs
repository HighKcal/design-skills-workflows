// Public behavior of the existing journal. Run against its source and any revision.
import assert from 'node:assert/strict'
import { screens, settle, visit, withBrowser } from '../browser.mjs'
import { layout } from '../signals.mjs'

const [site] = process.argv.slice(2)
if (!site) throw new Error('reading.mjs SITE_DIRECTORY')
const long='도시생활문화공동작업장보존협의회의 첫 번째 회의실'
for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine, async browser=>{
  for (const screen of screens) await visit(browser,site,screen,async (page,issues)=>{
    const title=page.getByRole('heading',{level:1})
    const text=page.locator('#copy p').first()
    const contents=page.getByRole('link',{name:/기록 목록/}).first()
    const large=page.getByRole('button',{name:'큰 글자',exact:true})
    const wide=page.getByRole('button',{name:'넓게 읽기',exact:true})
    const copyStyle=()=>text.evaluate(el=>({
      size:parseFloat(getComputedStyle(el).fontSize),width:el.getBoundingClientRect().width
    }))
    const baseline=await copyStyle()
    assert.equal(await title.textContent(),'방과 골목 사이, 좁은 마루')
    if (screen.width===1440) {
      await wide.click()
      assert.ok((await copyStyle()).width>baseline.width)
    }
    await large.click()
    const enlarged=await copyStyle()
    assert.ok(enlarged.size>baseline.size)
    await contents.click()
    const entry=page.locator('a[href="#read-034"]').first()
    await entry.click()
    await page.waitForURL('**/#read-034')
    await settle(page)
    assert.equal(await title.textContent(),long)
    await page.reload()
    await settle(page)
    assert.equal(await title.textContent(),long)
    assert.equal((await layout(page)).overflow,0)
    await contents.click()
    await page.waitForURL('**/#index-034')
    await page.reload()
    await settle(page)
    assert.equal(await title.textContent(),long)
    assert.equal(await large.getAttribute('aria-pressed'),'true')
    if (screen.width===1440) assert.equal(await wide.getAttribute('aria-pressed'),'true')
    assert.deepEqual(await copyStyle(),enlarged)
    await page.goBack()
    await settle(page)
    assert.ok(page.url().endsWith('#read-034'))
    assert.equal(await title.textContent(),long)
    assert.equal((await layout(page)).overflow,0)
    assert.deepEqual(issues,[])
    console.log(engine,screen.width,'OK',JSON.stringify({baseline,enlarged}))
  })
})
