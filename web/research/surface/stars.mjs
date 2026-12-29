// Compare two print slips after changing only the nicknames.
// Decode in the browser: equal DOM strings and equal pixels are different tests.
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withBrowser,outputFolder,settle} from '../browser.mjs'
import {openShop,editions} from '../continuity/check.mjs'

export const star='밤하늘\u2b50'
export const emoji=star+'\ufe0f'
export const crescent='밤하늘🌙'
export const samples={
  plain:[star,emoji], reversed:[emoji,star],
  distinct:[star,crescent], exchanged:[crescent,star]
}

export async function pixels(page,frames) {
  const raw=frames.map(shot=>shot.toString('base64'))
  return page.evaluate(async encoded=>{
    const images=await Promise.all(encoded.map(async bytes=>{
      const image=new Image()
      image.src='data:image/png;base64,'+bytes
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=image.width
      canvas.height=image.height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      return ctx.getImageData(0,0,canvas.width,canvas.height)
    }))
    const [first,second]=images
    if(first.height!==second.height||first.width!==second.width)throw Error('Different sizes')
    let changed=0, peak=0
    for(let i=0;i<first.data.length;i+=4){
      let d=0
      for(let k=i;k<i+3;k++)d=Math.max(d,Math.abs(first.data[k]-second.data[k]))
      if(d)changed++
      peak=Math.max(peak,d)
    }
    return {changed,peak}
  },raw)
}

export async function enterNames(page,caseNames) {
  const field=page.locator('#person-form input')
  for(const [i,value] of caseNames.entries())await field.nth(i).fill(value)
  await field.last().press('Enter')
  await settle(page)
  return page.locator('#names').isHidden()
}

export async function slip(page,issues,caseNames,path) {
  await page.locator('#rename').click()
  const accepted=await enterNames(page,caseNames)
  if(accepted){
    assert.deepEqual(await page.locator('.who b').allTextContents(),caseNames)
    await page.locator('#view').click()
    await settle(page)
    assert.deepEqual(await page.locator('.slip li').evaluateAll(rows=>rows.map(li=>[
      li.querySelector('b').textContent,li.querySelector('p').textContent,li.querySelector('img').getAttribute('src')
    ])),[[caseNames[0],'랠리','rally.svg'],[caseNames[1],'스핀','spin.svg']])
    assert.ok(await page.evaluate(()=>!location.hash&&!location.search&&
      Object.keys(history.state??{}).every(key=>['instance','proof'].includes(key))))
  }else{
    assert.deepEqual(await page.locator('.who b').allTextContents(),['민서','하준'])
    assert.ok(await page.locator('#warning').textContent())
  }
  await page.mouse.move(0,0)
  const shot=await page.screenshot({path,fullPage:true,caret:'hide'})
  assert.deepEqual(issues,[])
  return {accepted,shot}
}

export async function compareSlips(browser,edition,prefix) {
  const receipts={}
  const result={}
  for(const [name,values] of Object.entries(samples)) {
    await openShop(browser,edition,{width:375,height:750},async(page,issues)=>{
      const {accepted,shot}=await slip(page,issues,values,prefix?prefix+name+'.png':undefined)
      receipts[name]=accepted?shot:null
      result[name]=accepted
      for(const [a,b,key] of [['plain','reversed','stars'],['distinct','exchanged','control']]){
        if(name===b&&receipts[a]&&receipts[b])result[key]=await pixels(page,[receipts[a],receipts[b]])
      }
    })
  }
  return result
}

async function printSlips(dir) {
  const letters=['달빛운동장친구⭐\ufe0f','달빛운동장친구1']
  const cases=[[emoji,crescent],[crescent,emoji],letters,letters.toReversed()]
  await withBrowser('chromium',async browser=>{
    for(const edition of ['studio','together']){
      await openShop(browser,edition,{width:320,height:320},async(page,issues)=>{
        for(const [i,values] of cases.entries()){
          await page.locator('#rename').click()
          assert.ok(await enterNames(page,values))
          await page.locator('#view').click()
          await settle(page)
          const file=join(dir,edition+'-'+i)
          await page.pdf({path:file+'.pdf',preferCSSPageSize:true})
          const text=execFileSync('pdftotext',['-layout',file+'.pdf','-'],{encoding:'utf8'})
          assert.equal(text.split('\f').filter(p=>p.trim()).length,1)
          const lines=text.replace(/[ \t]/gu,'').split(/\r?\n/).filter(line=>/[가-힣]/u.test(line))
          const start=lines.indexOf(values[0]+'1장')
          assert.ok(start>=0)
          assert.deepEqual(lines.slice(start,start+5),[
            values[0]+'1장','랠리',values[1]+'1장','스핀','한세트·2장6,000원'
          ])
          execFileSync('pdftoppm',['-r','74','-png','-singlefile',file+'.pdf',file])
          await page.locator('#return').click()
          await page.locator('#studio').waitFor()
        }
        assert.deepEqual(issues,[])
        console.log(edition,cases.length,'single-page print slips, inspect rendered names and symbols')
      })
    }
  })
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=await mkdtemp(join(await outputFolder('work'),'stars-'))
  console.log(dir)
  if(process.argv.includes('--pdf'))await printSlips(dir)
  for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
    for(const edition of editions){
      console.log(engine,browser.version(),edition,
        JSON.stringify(await compareSlips(browser,edition,join(dir,engine+'-'+edition+'-'))))
    }
  })
}
