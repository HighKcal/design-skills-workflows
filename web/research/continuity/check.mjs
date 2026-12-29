// A local check for the rotated postcards. No editor data or external site is read.
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {outputFolder,visit,withBrowser,settle} from '../browser.mjs'

const site='research/continuity/weekend'
export const editions=['index','studio','together']

export function openShop(browser,edition,viewport,use,mode=visit,options) {
  assert.ok(editions.includes(edition))
  return mode(browser,site,viewport,async(page,issues)=>{
    if(edition!=='index'){
      await page.goto(new URL(edition+'.html',page.url()).href)
      await settle(page)
      const failed=await page.evaluate(()=>window.labFailedAssets??[])
      assert.deepEqual(failed,[])
    }
    return use(page,issues)
  },options)
}
const widths=[320,336,360,367,368,375,390,412,480,540,541,639,716,740,741,768,820,860,861,
  900,901,930,1024,1100,1200,1201,1280,1366,1440,1680,1920]
const viewport={width:390,height:844}
const letters=['차곡차곡모은가을','한발두발세발네발']
const designs=['랠리','스핀','스트라이크']

export async function prepare(page) {
  await page.locator('#rename').click()
  await page.locator('[name=first]').fill(letters[0])
  await page.locator('[name=second]').fill(letters[1])
  await page.locator('#person-form [type=submit]').click()
  await page.locator('.who').last().click()
  await page.locator('input[value=strike]').click()
  await page.evaluate(()=>scrollTo(0,0))
  await settle(page)
}

// Inspect only the intersection that the boxes suggest, after bringing it
// into view. Both controls participate in hit testing. This is not a general
// visibility test for ink, drop shadows or pointer-events:none overlays.
function intersection() {
  const el=s=>document.querySelector(s)
  const box=s=>el(s).getBoundingClientRect()
  const hits=[]
  for(const [a,b] of [['.card','.turn'],['.card','#caption']]){
    const bounds=()=>{
      const p=box(a),q=box(b)
      return [Math.max(p.x,q.x),Math.max(p.y,q.y),Math.min(p.right,q.right),Math.min(p.bottom,q.bottom)]
    }
    let [l,t,r,d]=bounds()
    if(l>=r||t>=d)continue
    if(d>innerHeight||t<0)el(b).scrollIntoView({block:'center'})
    ;[l,t,r,d]=bounds()
    if(l<0||r>innerWidth||t<0||d>innerHeight)throw Error('Intersection outside the viewport')
    let paper=0,art=0
    for(let x=Math.ceil(l);x<r;x++)for(let y=Math.ceil(t);y<d;y++){
      const here=document.elementsFromPoint(x,y)
      if(here.includes(el(b))&&here.includes(el(a))){
        paper++
        if(here.includes(el('#art')))art++
      }
    }
    hits.push({with:b,paper,art})
  }
  scrollTo(0,0)
  return hits
}
export const checkPicture=page=>page.evaluate(intersection)

async function inspect(page,issues) {
  await prepare(page)
  let checked=0,warnings=0
  for(const width of widths)for(const height of width<=740?[640,844]:[680,800,820,821,900]){
    await page.setViewportSize({width,height})
    const overlaps=await checkPicture(page)
    for(const row of overlaps) {
      warnings++
      assert.equal(row.paper,0,JSON.stringify({width,height,row}))
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    checked++
  }
  assert.deepEqual(issues,[])
  return {checked,warnings}
}

async function proof(page,issues) {
  const dir=await mkdtemp(join(await outputFolder('work'),'print-check-'))
  await prepare(page)
  for(const a of [0,1,2])for(const b of [0,1,2]){
    for(const [i,key] of [a,b].entries()) {
      await page.locator('.who').nth(i).click()
      await page.getByRole('radio',{name:designs[key],exact:true}).check()
    }
    await page.locator('#view').click()
    await settle(page)
    const path=join(dir,a+'-'+b+'.pdf')
    await page.pdf({path,preferCSSPageSize:true})
    const text=execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'})
    assert.equal(text.split('\f').filter(p=>p.trim()).length,1)
    const rows=text.replace(/[ \t]/g,'').split(/\r?\n/).filter(row=>/[가-힣]/.test(row))
    const start=rows.indexOf(letters[0]+'1장')
    assert.ok(start>0)
    assert.deepEqual(rows.slice(start,start+5),[
      letters[0]+'1장',designs[a],letters[1]+'1장',designs[b],'한세트·2장6,000원'
    ])
    await page.locator('#return').click()
    await page.locator('#studio').waitFor()
  }
  assert.deepEqual(issues,[])
  return dir
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const name of ['chromium','webkit','firefox'])await withBrowser(name,async b=>{
    const result=await visit(b,site,viewport,inspect)
    console.log(name,result)
    if(name==='chromium'&&process.argv.includes('--pdf'))
      for(const edition of editions)
        console.log(edition,'nine PDFs',await openShop(b,edition,viewport,proof))
  })
}
