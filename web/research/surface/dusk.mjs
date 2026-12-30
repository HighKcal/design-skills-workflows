import assert from 'node:assert/strict'
import {mkdtemp, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder, settle, visit, withBrowser} from '../browser.mjs'
import {visitFile} from '../local-file.mjs'

const site = 'research/surface/dusk'
const editions = ['index.html','story.html']
const sizes = [
  [320,320],[320,640],[360,395],[375,620],[390,844],[412,915],[520,700],
  [568,320],[608,320],[667,375],[736,414],[768,900],[820,720],[840,700],
  [841,910],[895,710],[950,525],[960,540],[961,540],[980,580],[1010,680],
  [1024,700],[1108,768],[1160,800],[1161,755],[1240,835],[1280,800],
  [1440,900],[1920,740],[2560,1400]
]

// Retain the raw warnings. A vertical line can have an ink-free margin outside
// its own line box. Check it against the caption, the page and the actual image.
export function layout() {
  const q = selector => document.querySelector(selector)
  const r = el => el.getBoundingClientRect()
  const modal = q('dialog').open
  const labels = modal ? 'dialog button, dialog label, .toolbar h2' :
    'h1, nav a, .brand, .caption, figure, .magnify, figure label, .copy, footer a'
  const hits = modal ? 'dialog button, dialog label' : 'nav a, figure label, .magnify'
  const pairs = modal ? [
    ['.toolbar h2','.modes'],['.exit','.modes'],['.toolbar h2','.exit'],['.detail-view','.passes']
  ] : [
    ['.brand','nav'],['fieldset','.magnify'],['.title','figure'],
    ['h1','.copy p'],['footer a','footer a:last-child']
  ]
  const warnings = []
  const overlap = (a,b) => a.bottom>b.y+.5 && a.y+.5<b.bottom && a.x+.5<b.right && a.right>b.x+.5
  for (const el of document.querySelectorAll(labels)) {
    const box = r(el)
    const name = el.className || el.innerText.trim().slice(0,12) || el.tagName
    if (box.x<-.5 || box.right>innerWidth+.5) warnings.push('side '+name)
    if (modal && (box.y<-.5 || box.bottom>innerHeight+.5)) warnings.push('scroll '+name)
    if (el.scrollWidth>el.clientWidth+1 && !el.matches('.detail-view')) warnings.push('inner '+name)
  }
  for (const el of document.querySelectorAll(hits)) {
    const box = r(el)
    if (box.bottom<3 || box.top>innerHeight-3) continue
    const x = box.x+box.width/2, y = (Math.max(0,box.top)+Math.min(box.bottom,innerHeight))/2
    if (!el.contains(document.elementFromPoint(x,y))) warnings.push('miss '+el.innerText)
  }
  for (const [a,b] of pairs) if (overlap(r(q(a)),r(q(b)))) warnings.push('over '+a+'/'+b)
  if (document.documentElement.scrollWidth>innerWidth) warnings.push('overflow page')
  const heading = q('h1')
  const vertical = getComputedStyle(heading).writingMode === 'vertical-rl'
  const range = new Range()
  range.selectNodeContents(heading)
  const bounds = [...range.getClientRects(),r(q('.sun'))]
  const outside = bounds.some(b=>b.left<-.5 || b.right>innerWidth+.5 || overlap(b,r(q('.caption'))))
  if (outside && !modal) warnings.push('heading touches caption or leaves page')
  return {modal,vertical,warnings,zoom:getComputedStyle(document.documentElement).fontSize}
}

async function reflow(page,out) {
  const rows = []
  const home = page.url()
  for (const file of editions) {
    await page.goto(new URL(file,home).href)
    await settle(page)
    for (const modal of file==='index.html' ? [false,true] : [false]) {
      if (modal) {
        await page.setViewportSize({width:390,height:844})
        await page.evaluate(()=>{document.documentElement.style.fontSize='100%'})
        await page.locator('.detail').click()
        await page.locator('[name=pass][value=even]+span').click()
      }
      for (const size of [100,150,200]) {
        await page.evaluate(n=>{document.documentElement.style.fontSize=n+'%'},size)
        for (const [width,height] of sizes) {
          await page.setViewportSize({width,height})
          await page.evaluate(()=>{scrollTo(0,0); document.querySelector('dialog').scrollTop=0})
          await settle(page)
          const row = await page.evaluate(layout)
          rows.push({file,width,height,size,...row})
          if ([320,390].includes(width) && height>320 && size>100) {
            const path = join(out,[modal?'viewer':file[0],width,size].join('-'))
            await page.screenshot({path:path+'.png'})
            if (!modal) {
              // Include the margins. A locator screenshot clips the overhang of the final stroke.
              await page.locator('.title').evaluate(el=>el.scrollIntoView({block:'center'}))
              await settle(page)
              await page.screenshot({path:path+'-title.png'})
            }
          }
        }
      }
    }
  }
  return rows
}

function reading() {
  const q = selector => document.querySelector(selector)
  const word = q('.detail')
  const r = word.getBoundingClientRect()
  const x = r.x+r.width/2, y = r.y+r.height/2
  const clear = r.top>=0 && r.bottom<=innerHeight && word.contains(document.elementFromPoint(x,y))
  const p = q('.proof img:not([hidden])').getBoundingClientRect()
  const stripe = [p.x+p.width*1028/1200,p.y+p.height*646/960]
  return {
    x,y,clear,focus:word===document.activeElement, size:r.height, viewport:innerHeight,
    scroll:scrollY, limit:document.documentElement.scrollHeight-innerHeight,
    ink:q('[name=ink]:checked').value, art:q('.proof img:not([hidden])').getAttribute('src'),
    artWidth:p.width, inView:q('.proof').contains(document.elementFromPoint(...stripe))
  }
}

function closeUp() {
  const frame = document.querySelector('.detail-view').getBoundingClientRect()
  const img = document.querySelector('.detail-view img:not([hidden])')
  const r = img.getBoundingClientRect()
  const contains = (u,v) => {
    const x = r.x+r.width*u/1200, y = r.y+r.height*v/960
    return x>frame.left && x<frame.right && y>frame.top && y<frame.bottom
  }
  return {
    chosen:document.querySelector('[name=pass]:checked').value, file:img.getAttribute('src'),
    rect:[r.x,r.y,r.width,r.height], rim:contains(995,630)&&contains(1041,660),
    gap:contains(1028,646),sun:contains(367,241)
  }
}

async function findWord(page,level) {
  await page.evaluate(at=>{
    const r = document.querySelector('.detail').getBoundingClientRect()
    scrollBy(0,at==='center' ? r.top+r.height/2-innerHeight/2 : r.bottom-innerHeight+24)
  },level)
  await settle(page)
  const result = await page.evaluate(reading)
  assert.ok(result.clear)
  return result
}

// The image can be larger than the viewport. Its centre must still be visible.
async function keyboard(page,width,height,size) {
  const rows = []
  const record = async key => {
    await page.keyboard.press(key)
    await settle(page)
    const state = await page.evaluate(()=>{
      const active = document.activeElement
      const label = active.tagName==='INPUT' ? active.nextElementSibling : active
      const {x,y,width:w,height:h} = label.getBoundingClientRect()
      const style = getComputedStyle(label)
      const pad = Math.max(0,parseFloat(style.outlineOffset)+parseFloat(style.outlineWidth))
      const fits = h+2*pad<=innerHeight+.5 && w+2*pad<=innerWidth+.5
      const whole = x>=pad-1 && y>=pad-1 && x+w<=innerWidth-pad+1 && y+h<=innerHeight-pad+1
      const centre = label.contains(document.elementFromPoint(x+w/2,y+h/2))
      const name = active.name || active.className || active.tagName
      return {name,whole,fits,centre,outline:style.outlineStyle}
    })
    rows.push({width,height,size,key,...state})
    return state.name
  }
  await page.setViewportSize({width,height})
  await page.reload()
  await page.evaluate(n=>{document.documentElement.style.fontSize=n+'%'},size)
  await settle(page)
  for (let n=0;n<6;n++) {
    const name = await record('Tab')
    if (name==='ink') for (let i=0;i<2;i++) await record('ArrowRight')
    if (name==='detail') {
      await record('Enter')
      for (let i=0;i<5;i++) {
        if (await record('Tab')==='pass') for (let j=0;j<3;j++) await record('ArrowRight')
      }
      await record('Escape')
    }
  }
  return rows
}

export async function compare(page,level,next) {
  const before = await findWord(page,level)
  await page.mouse.click(before.x,before.y)
  await page.locator('dialog[open]').waitFor()
  const prints = []
  for (const key of [null,'even','red','blue','pair']) {
    if (key) await page.locator('[name=pass][value='+key+']+span').click()
    await settle(page)
    prints.push(await page.evaluate(closeUp))
  }
  if (next) await page.setViewportSize(next)
  await settle(page)
  const last = await page.evaluate(closeUp)
  if (level==='bottom') await page.keyboard.press('Escape')
  else await page.locator('.exit').click()
  await page.locator('dialog[open]').waitFor({state:'detached'})
  await settle(page)
  const after = await page.evaluate(reading)
  const failures = []
  const edge = after.size/2+7
  const y = Math.min(after.viewport-edge, Math.max(edge,before.y/before.viewport*after.viewport))
  const expectedScroll = Math.min(after.limit,Math.max(0,after.scroll+after.y-y))
  const offset = after.scroll-expectedScroll
  if (!after.clear || !after.focus) failures.push('line or focus')
  if (Math.abs(offset)>1) failures.push('reading position')
  for (const view of [before,after]) if (view.ink!=='blue' || view.art!=='blue.webp') failures.push('article')
  const order = ['pair','even','red','blue','pair','pair']
  for (const [i,print] of [...prints,last].entries()) {
    if (!print.rim || !print.gap || print.sun) failures.push('crop '+i)
    if (print.chosen!==order[i] || print.file!==order[i]+'.webp') failures.push('selection '+i)
  }
  if (prints.some(p=>p.rect.some((n,i)=>Math.abs(n-prints[0].rect[i])>1))) failures.push('shift')
  return {level,next,before,prints,last,after,offset,failures}
}

async function turns(page) {
  const rows = []
  for (const file of editions) {
    await page.goto(new URL(file,page.url()).href)
    await page.locator('[name=ink][value=blue]+span').click()
    for (const [width,height,w,h,size] of [
      [320,640,640,320,200],[390,844,844,390,150],[390,844,844,390,100],
      [667,375,375,667,100],[1440,900,390,844,100],[390,844,1440,900,100]
    ]) for (const level of ['bottom','center']) for (const next of [null,{width:w,height:h}]) {
      await page.setViewportSize({width,height})
      await page.evaluate(n=>{document.documentElement.style.fontSize=n+'%'},size)
      await settle(page)
      rows.push({file,width,height,size,...await compare(page,level,next)})
    }
  }
  return rows
}

async function readTogether(page,out) {
  const rows = []
  for (const file of editions) for (const [width,height] of [[390,844],[1440,900]]) {
    await page.setViewportSize({width,height})
    await page.goto(new URL(file,page.url()).href)
    await settle(page)
    const path = join(out,file[0]+'-'+width+'-')
    await page.screenshot({path:path+'first.png'})
    for (const level of ['bottom','center']) {
      const position = await findWord(page,level)
      rows.push({file,width,height,level,...position})
      await page.screenshot({path:path+level+'.png'})
    }
  }
  return rows
}

async function study(engine,dir) {
  const out = await outputFolder(join(dir,engine))
  const write = (name,rows) => writeFile(join(out,name+'.json'),JSON.stringify(rows,null,2)+'\n')
  await withBrowser(engine,async browser=>{
    const phone = {width:390,height:844}
    await visitFile(browser,site,phone,async(page,issues)=>{
      const pages = await reflow(page,out)
      await write('layout',pages)
      const warnings = pages.filter(r=>r.warnings.length)
      console.log(engine,'layout',pages.length,'inspect',warnings.length,
        'vertical heading only',warnings.filter(r=>r.vertical && r.warnings.join()==='inner 한 판만 더').length)
      if (warnings.some(r=>!r.vertical || r.warnings.join()!=='inner 한 판만 더')) process.exitCode = 1
      assert.deepEqual(issues,[])
    })
    await visit(browser,site,phone,async(page,issues)=>{
      const rows = await readTogether(page,out)
      await write('reading',rows)
      console.log(engine,'both in view',rows.filter(r=>r.inView).map(r=>r.file[0]+r.width+' '+r.level))
      const paths = await turns(page)
      await write('turns',paths)
      const failed = paths.filter(r=>r.failures.length)
      console.log(engine,'comparisons',paths.length,'failures',failed.length,'max drift',Math.max(...paths.map(r=>Math.abs(r.offset))))
      if (failed.length) process.exitCode = 1
      assert.deepEqual(issues,[])
    },{hasTouch:true})
    await visit(browser,site,phone,async(page,issues)=>{
      const rows = []
      for (const file of editions) {
        await page.goto(new URL(file,page.url()).href)
        for (const args of [[320,640,200],[390,844,150],[320,320,100],[667,375,100],
          [1440,900,100],[841,430,100],[640,320,200]]) {
          for (const row of await keyboard(page,...args)) rows.push({file,...row})
        }
      }
      await write('keys',rows)
      const failed = rows.filter(r=>!r.centre || r.outline==='none' || (!r.whole && (r.fits || r.name!=='proof')))
      console.log(engine,'key steps',rows.length,'oversize',rows.filter(r=>!r.fits).length,'failures',failed.length)
      if (failed.length || rows.length!==252) process.exitCode = 1
      assert.deepEqual(issues,[])
    })
  })
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const dir=await mkdtemp(join(await outputFolder('work'),'dusk-'))
  console.log(dir)
  for (const engine of ['chromium','firefox','webkit']) await study(engine,dir)
}
