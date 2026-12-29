// An inexpensive way to look for difficult widths. Cross-check against
// a real top-level window before trusting any frame measurements.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {visit,settle,outputFolder} from '../browser.mjs'
import {openShop} from '../continuity/check.mjs'
import {minimum,people,inspectPaper} from './lettering.mjs'

const site='research/continuity/weekend'
const sizes=[]
const widths=[320,330,344,350,365,375,390,410,430,454,480,499,500,530,539,540,541,555,559,560,600,620,645,700,740,741,750,769,800,857,860,861,890,960,1024,1080,1280,1440,1680]
const heights=[320,330,359,365,366,379,389,390,391,399,415,450,459,465,466,480,489,490,491,499,500,501,521,539,540,541,570,600,650,686,740,778,800,819,820,844,900]
for(const width of widths)for(const height of heights)sizes.push({width,height})

function layouts(series) {
  const q=s=>document.querySelector(s)
  const box=e=>e.getBoundingClientRect()
  const text=e=>{
    const range=document.createRange()
    range.selectNodeContents(e)
    return box(range)
  }
  const paper=q('#back .sheet')||q('#back')
  const card=paper.closest('.card')
  const dialog=q('#compare')
  return series.map(({width,height})=>{
    if(frameElement){
      frameElement.width=width
      frameElement.height=height
      // Force the outer document to lay out the new frame before reading.
      void frameElement.offsetWidth
    }
    if(innerWidth!==width||innerHeight!==height)throw Error('Unexpected size')
    const sheet=box(paper)
    const hand=box(q('#turn'))
    const margin=card?height-(hand.bottom-box(card).top+10):null
    const transform=card?.style.transform
    // Remove the card rotation only while comparing the local rectangles.
    if(card)card.style.transform='none'
    try{
      const header=paper.querySelector('.stamp')
      const stamp=box(header)
      const label=text(header.nextElementSibling)
      const name=text(paper.querySelector('b'))
      const footer=text(paper.querySelector('small'))
      const rule=box(paper.querySelector('hr'))
      const round=v=>v===null?null:Math.round(10*v)/10
      return {
        width,height,
        pageX:document.documentElement.scrollWidth-width,
        dialogX:dialog?dialog.scrollWidth-dialog.clientWidth:null,
        dialogY:dialog?dialog.scrollHeight-dialog.clientHeight:null,
        wholeMargin:round(margin),
        labelStamp:round(Math.max(stamp.left-label.right,label.top-stamp.bottom)),
        nameRule:round(rule.top-name.bottom),
        nameFooter:footer.width?round(footer.top-name.bottom):null,
        outside:round(Math.max(0,name.right-box(paper).right,box(paper).left-name.left)),
        face:round(sheet.width)
      }
    }finally{if(card)card.style.transform=transform}
  })
}

async function prepare(page){
  const trigger=s=>page.locator(s).evaluate(el=>el.click())
  await trigger('#rename')
  for(const [index,value] of people.entries())await page.locator('#names input').nth(index).fill(value)
  await page.locator('#person-form').evaluate(form=>form.requestSubmit())
  await page.locator('.who').last().evaluate(el=>el.click())
  await trigger('[value=strike]')
  await trigger('#turn')
  await settle(page)
  assert.equal(await page.locator('#to').innerText(),people[1])
  assert.ok(await page.locator('#back').isVisible())
}

const initial={width:375,height:667}
export function withinFrame(browser,edition,series){
  assert.ok(['studio','together'].includes(edition))
  return visit(browser,site,initial,async(page,issues)=>{
    await page.evaluate(src=>{
      const frame=document.createElement('iframe')
      Object.assign(frame,{id:'case',width:'375',height:'667',src})
      frame.style.cssText='display:block;border:0'
      document.body.replaceChildren(frame)
    },edition+'.html')
    const sample=await (await page.locator('#case').elementHandle()).contentFrame()
    await sample.waitForSelector('#rename')
    await prepare(sample)
    const data=await sample.evaluate(layouts,series)
    assert.deepEqual(issues,[])
    return data
  })
}

export function withinWindow(browser,edition,series){
  return openShop(browser,edition,initial,async(page,issues)=>{
    await prepare(page)
    const data=[]
    for(const size of series){
      await page.setViewportSize(size)
      data.push(...await page.evaluate(layouts,[size]))
    }
    assert.deepEqual(issues,[])
    return data
  })
}

function summarise(data){
  const matches=f=>data.filter(f).length
  return {
    count:data.length,
    overflow:matches(r=>r.pageX||r.dialogX||r.dialogY),
    short:matches(r=>r.wholeMargin<0),
    nameBeyondPaper:matches(r=>r.outside>0),
    stampOverLabel:matches(r=>r.labelStamp<0),
    ruleOverName:matches(r=>r.nameRule<0),
    footerOverName:matches(r=>r.nameFooter<0),
    footerOmitted:matches(r=>r.nameFooter===null)
  }
}


// Inspect the largest box warning for each physical pair. Several can
// coincide on one sheet. Use a fresh top-level visit for the pixel evidence.
function candidates(data) {
  const chosen=new Map()
  for(const key of ['labelStamp','nameRule','nameFooter']){
    const first=data.filter(r=>r[key]<0).sort((a,b)=>a[key]-b[key])[0]
    if(!first)continue
    if(!chosen.has(first))chosen.set(first,{width:first.width,height:first.height,reasons:[]})
    chosen.get(first).reasons.push(key)
  }
  return [...chosen.values()]
}

async function checkInk(browser,edition,data,dir){
  const reports=[]
  for(const record of candidates(data)){
    const {width,height}=record
    await openShop(browser,edition,{width,height},async(page,issues)=>{
      const row=await inspectPaper(page,edition,async(key,bytes)=>{
        if(key==='original')await writeFile(dir+'-'+width+'-'+height+'.png',bytes)
      })
      assert.deepEqual(issues,[])
      reports.push({record,...row})
    })
  }
  if(reports.length)await writeFile(dir+'-ink.json',JSON.stringify(reports,null,2)+'\n')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=await mkdtemp(join(await outputFolder('work'),'fit-'))
  console.log(dir)
  const cross=process.argv.includes('--all-windows')?sizes:
    [[320,320],[330,365],[365,390],[390,415],[320,500],[344,366],[500,489],
     [620,320],[861,820],[1440,499],[320,600],[1440,900]].map(([width,height])=>({width,height}))
  for(const px of [0,16,18,20,24])await minimum(px,async browser=>{
    for(const edition of ['studio','together']){
      const data=await withinFrame(browser,edition,sizes)
      await writeFile(join(dir,edition+'-'+px+'.json'),JSON.stringify(data)+'\n')
      if(process.argv.includes('--ink'))await checkInk(browser,edition,data,join(dir,edition+'-'+px))
      const windows=await withinWindow(browser,edition,cross)
      const expected=cross.map(({width,height})=>data.find(r=>r.width===width&&r.height===height))
      assert.deepEqual(windows,expected,edition+' '+px+' frame differs from window')
      console.log(edition,px,windows.length,'cross-checks',JSON.stringify(summarise(data)))
    }
  })
}
