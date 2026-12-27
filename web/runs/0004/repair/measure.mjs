import { results } from './output.mjs'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { screens, withBrowser, visit, settle } from '../../../research/browser.mjs'
import { textIntersections } from '../../../research/text-intersection.mjs'
import { sites, path } from './paths.mjs'

const folder = fileURLToPath(new URL('.', import.meta.url))
const args = new Set(process.argv.slice(3))
const filter = (all, key=String) => all.some(item=>args.has(key(item))) ? all.filter(item=>args.has(key(item))) : all
const engines = filter(['chromium','firefox','webkit'])
const pages = filter(Object.keys(sites))
const widths = filter([...screens].reverse(), v=>String(v.width))
const scales = filter([200,100])
const variants = filter(['raw','repair'])
const shot = args.has('--shot')
const rules = Object.fromEntries(await Promise.all(pages.map(async p=>[p, await readFile(folder+p+'.css','utf8')])))
const selectors = {
  story: ['#current','#dismiss','.light-table button','.plate figcaption .source','.tools','#prev','#scale','#next','#passage','footer h2','.to-top'],
  list: ['.workspace','#sheet','.assigned','.assigned .show-assigned','.assigned .text-button','.assigned .number','.library-photo:last-child .assignment','#choices .choice','.exercise label','textarea','#download-button'],
  cards: ['.masthead','#jump','.lesson','.exercise h3','.exercise.complete h3 .icon','.choice.filled .review','.choice.filled .change','.exercise label','textarea','#download','#viewer .viewer-head','#sheet-title','#confirm-title','#proceed']
}

async function state(page, site) {
  await page.mouse.move(0,0)
  await settle(page)
  // The change confirmation covers an open viewer. Their rectangles must not be compared.
  const top = await page.locator('#confirm[open]').count() ? '#confirm' :
      await page.locator('dialog[open]').count() ? 'dialog[open]' : 'body'
  const tags = 'h1,h2,h3,h4,p,a,button,label,summary,output'
  const blocks = page.locator(top).locator(':is('+tags+'):visible:not(:has(:is('+tags+')))')
  const {pairs} = await textIntersections(blocks)
  const measured = await page.evaluate(({top,selectors})=>{
    const root = document.documentElement
    const region = document.querySelector(top)
    const name = el => el?.id || el?.classList?.[0] || el?.localName
    const round = value => Math.round(value * 100)/100
    const controls = {}
    for (const sel of selectors) {
      const rects = []
      for (const el of region.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        const css = getComputedStyle(el)
        let hit=0, seen=0, mast=0
        for (const ix of [.15,.5,.85]) for (const iy of [.1,.5,.9]) {
          const elAt = document.elementFromPoint(r.x+r.width*ix, r.y+r.height*iy)
          if (elAt) seen++
          if (elAt && el.contains(elAt)) hit++
          if (elAt?.closest('.masthead')) mast++
        }
        rects.push({box:[r.x,r.y,r.width,r.height].map(round), excess:el.scrollWidth-el.clientWidth,
          ...(el.localName==='textarea' ? {vertical:el.scrollHeight-el.clientHeight}:{}),
          hit,seen,mast,size:css.fontSize, displayed:css.visibility==='visible' && css.opacity !== '0'})
      }
      if (rects.length) controls[sel] = rects
    }
    return {scope:region.id || region.localName, root:root.scrollWidth-root.clientWidth,
      dialog:top==='body'?0:region.scrollWidth-region.clientWidth, scrollX, active:name(document.activeElement),
      base:[root,document.body,document.querySelector('h1')].map(el=>getComputedStyle(el).fontSize),
      controls}
  },{top,selectors:selectors[site]})
  return {...measured,clipped:pairs.filter(pair=>pair.insetClip).length, pairs:pairs.filter(pair=>!pair.insetClip)}
}

const renderPhases = {
  story:['photo','full','credits','passage-end'],
  list:['result','picker','focus0'],
  cards:['assigned0','assigned2','typed2','result','focus0','focus1','jump','photo']
}
let failures = 0
for (const engine of engines) await withBrowser(engine,async browser=>{
  for (const site of pages) for (const vp of widths) for (const size of scales) for (const variant of variants) {
    const key=[engine,site,vp.width,size,variant].join('-')
    const record={engine,version:browser.version(),site,...vp,size,variant,steps:{},issues:[]}
    try {
      await visit(browser,sites[site],vp,async(page,issues)=>{
        record.issues=issues
        if (size !== 100)
          await page.evaluate(n=>document.documentElement.style.setProperty('font-size',n+'%','important'),size)
        if (variant==='repair') await page.addStyleTag({content:rules[site]})
        await path(page,site,async phase=>{
          const current=record.steps[phase]=await state(page,site)
          assert.equal(current.base[0],(size===200?'32px':'16px'))
          if(shot && vp.width===320 && size===200 && renderPhases[site].includes(phase))
            await page.screenshot({path:results+key+'-'+phase+'.png',caret:'hide'})
        })
      }, {acceptDownloads:true})
      assert.deepEqual(record.issues,[])
    } catch (error) {
      record.error=error.message.slice(0,500)
      console.error(key,record.error)
      failures++
    }
    await writeFile(results+key+'.json',JSON.stringify(record)+'\n')
    console.log(key,Object.keys(record.steps).length)
  }
})
if(failures) process.exitCode=1
