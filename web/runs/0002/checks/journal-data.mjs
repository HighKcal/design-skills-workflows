import assert from 'node:assert/strict'
import { screens,settle,visit,withBrowser } from '../../../research/browser.mjs'
import { fileURLToPath } from 'node:url'
import { run,btn,normalized } from './common.mjs'

export const ids=['037','036','035','034','033','032']
export const article=page=>page.locator('main > article').first()
export const row=(page,id)=>page.locator('.index li').filter({has:page.locator('a[href="#read-'+id+'"]')}).first()
export const opener=(page,id)=>btn(row(page,id),/미리|보기/).first()
export const panel=page=>page.getByRole('dialog')
export const menu=page=>page.getByRole('link',{name:/기록 목록/}).first()
export const large=page=>btn(page,'큰 글자')
export const reader=page=>panel(page).getByRole('link',{name:/읽기|본문|기록/}).first()

// Compare geometry, not generated SVG IDs or the order of other icons on the page.
async function drawing(root){
  return root.locator('svg[viewBox="0 0 640 440"]').evaluate(svg=>{
    const keys=['d','transform','width','height','x','y','cx','cy','r']
    return Array.from(svg.querySelectorAll('g,path,rect,circle'),node=>
      [node.localName,...keys.map(k=>node.getAttribute(k))])
  })
}
export async function originals(){
  const data={}
  const base=fileURLToPath(new URL('frozen/brief/journal/',run))
  await withBrowser('chromium',async browser=>visit(browser,base,screens[0],async(page,issues)=>{
    for (const id of ids) {
      await row(page,id).getByRole('link').click()
      await page.waitForURL('**/#read-'+id)
      await settle(page)
      const content=article(page)
      const caption=normalized(await content.locator('figcaption').innerText())
      const match=caption.match(/(\d+년) 준공 · (\S+) (\S+) 입면도/)
      assert.ok(match,caption)
      const [,year,place,type]=match
      data[id]={
        title:await content.locator('h1').textContent(),
        intro:await content.locator('.intro').innerText(), year,place,type,
        image:await drawing(content)
      }
    }
    assert.equal(new Set(ids.map(id=>JSON.stringify(data[id].image))).size,6)
    assert.deepEqual(issues,[])
  }))
  return data
}
export async function verifyDetail(page,data){
  const pane=panel(page)
  await pane.waitFor()
  await settle(page)
  const text=normalized(await pane.innerText())
  for (const term of [data.title,data.intro,data.year,data.place,data.type]) {
    assert.ok(text.includes(normalized(term)),'Missing '+term)
  }
  const image=await drawing(pane)
  if (JSON.stringify(image)!==JSON.stringify(data.image)) throw Error('Inspect the drawing of '+data.title)
}
export async function selected(page){
  return page.locator('.index a[aria-current="page"]').first().getAttribute('href')
}
