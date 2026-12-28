// Diagnostics only. Read the pages first. Keep text clipping and ink overlap separate.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser,settle,visit} from '../browser.mjs'
import {matchConditions} from '../coverage.mjs'
import {layout,audit} from '../signals.mjs'
import {textIntersections} from '../text-intersection.mjs'

export const shops=['binding','jong','midnight']
export const pages=['home','all','book&book=coast','book&book=coast&edition=audio','read&book=pool','shelf']
export const widths=[320,390,590,591,740,741,768,920,921,950,951,1140,1141,1440]
const parts=[
  '.mast nav a','.mast .mine','h1','h2','h3','h4','p','.primary','.sample','.option','legend',
  '.type-size button','.type-size span','.filters a','.remove','.visit','.wordmark','.breadcrumb a',
  '.section-title .link','.intro a','.chapter>a','blockquote'
].join(',')

export async function inspect(page) {
  const geometry=await layout(page)
  const {blocks,withText,pairs}=await textIntersections(page.locator(parts))
  const imageTest=await page.evaluate(selector=>{
    const collisions=[]
    const images=[...document.images].filter(img=>img.getBoundingClientRect().width>0)
    const targets=document.querySelectorAll(selector)
    for(const img of images) {
      if(!img.complete || !img.naturalWidth)throw Error('Missing artwork')
      const image=img.getBoundingClientRect()
      for (const el of targets) {
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
        for(let node=walker.nextNode();node;node=walker.nextNode()){
          if(!node.data.trim()||node.parentElement.closest('.sr,[hidden]')) continue
          const range=new Range()
          range.selectNodeContents(node)
          for (const box of range.getClientRects()) {
            const x=Math.max(image.left,box.left),y=Math.max(image.top,box.top)
            const width=Math.min(image.right,box.right)-x
            const height=Math.min(image.bottom,box.bottom)-y
            if (width>0 && height>0)
              collisions.push({art:img.getAttribute('src'),text:node.data.trim().slice(0,32),x,y,width,height})
          }
        }
      }
    }
    const interactive=[...document.querySelectorAll('.mast a, .primary, .actions a, .editions label, .filters a, .type-size button')]
    const controls=[]
    for(let i=0;i<interactive.length;i++) for(let j=i+1;j<interactive.length;j++) {
      const a=interactive[i].getBoundingClientRect(),b=interactive[j].getBoundingClientRect()
      const width=Math.min(a.right,b.right)-Math.max(a.left,b.left)
      const height=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)
      if(width>0 && height>0)controls.push({i,j,width,height})
    }
    return {images:images.length,collisions,controls}
  },parts)
  assert.ok(imageTest.images>0)
  const clipped=pairs.filter(pair=>pair.insetClip)
  return {blocks,withText,pairs:pairs.filter(pair=>!pair.insetClip),clipped,...geometry,...imageTest}
}

export function summary(rows) {
  return Object.fromEntries(['overflow','cut','pairs','clipped','collisions','controls','violations','incomplete']
    .map(k=>[k,rows.filter(row=>{
      const value=row[k]??row.audit?.[k]
      return Array.isArray(value)?value.length>0:!!value
    }).length]))
}

export async function review(engine,dir='research/identity/shelf') {
  const dest=await mkdtemp(join(await outputFolder('work/continuity'),'scenes-'))
  console.log(relative(process.cwd(),dest))
  const rows=[]
  await withBrowser(engine,async browser=>{
    await visit(browser,dir,{width:390,height:844},async(page,problems)=>{
      const origin=new URL(page.url()).origin
      for (const shop of shops) for (const view of pages) {
        const url=origin+'/?shop='+shop+'&view='+view
        for (const zoom of [1,2]) {
          for(const width of zoom===1?widths:[320,390,768,1440]) {
            const height=width===320?640:width<=590?844:900
            await page.setViewportSize({width,height})
            const cold=[320,390,768,1440].includes(width)
            if (cold) {
              await page.goto(url)
              if(zoom===2) await page.addStyleTag({content:'html{font-size:200%!important}'})
            }
            await settle(page)
            const result=await inspect(page)
            const row={shop,view,width,height,zoom,cold,...result}
            if (zoom===1 && [390,1440].includes(width)) row.audit=await audit(page)
            rows.push(row)
          }
        }
      }
      assert.deepEqual(problems,[])
    })
    const plan=shops.flatMap(shop=>pages.flatMap(view=>[
      ...widths.map(width=>({shop,view,zoom:1,width})),
      ...[320,390,768,1440].map(width=>({shop,view,zoom:2,width}))
    ]))
    matchConditions(['shop','view','zoom','width'],plan,rows)
    assert.equal(rows.filter(r=>r.audit).length,shops.length*pages.length*2)
    const report={engine,version:browser.version(),rows}
    await writeFile(join(dest,'results.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
    for(const zoom of [1,2]) {
      const group=rows.filter(r=>r.zoom===zoom)
      console.log(engine,zoom,group.length,summary(group))
    }
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  await review(process.argv[2])
