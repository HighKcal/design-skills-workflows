// Static local fixtures, DPR 1, at the top of the page. Diagnose direct text
// only. Do not treat anti-aliased outline pixels as specified foreground colors.
import assert from 'node:assert/strict'
import {settle} from '../browser.mjs'
import {contrast,opaqueRGB} from '../contrast.mjs'

function fragments(selectors) {
  if (devicePixelRatio!==1 || scrollX || scrollY) throw Error('Expected an unscrolled 1x viewport')
  const segmenter=new Intl.Segmenter('ko',{granularity:'grapheme'})
  return selectors.map(selector=>{
    const nodes=document.querySelectorAll(selector)
    if (nodes.length!==1) throw Error('Expected a unique text target '+selector)
    const el=nodes[0],style=getComputedStyle(el)
    const effects=[]
    const ink=s=>s.webkitTextFillColor||s.color
    for (const pseudo of ['::first-line','::first-letter']) {
      const part=getComputedStyle(el,pseudo)
      if (ink(part)&&ink(part)!==ink(style))effects.push('mixed ink')
    }
    if (style.textShadow!=='none'||parseFloat(style.webkitTextStrokeWidth)>0) effects.push('stroke or shadow')
    for (let ancestor=el;ancestor;ancestor=ancestor.parentElement) {
      const css=getComputedStyle(ancestor)
      if (css.opacity!=='1'||css.filter!=='none'||css.mixBlendMode!=='normal')effects.push('compositing')
      if (css.transform!=='none'||['fixed','sticky'].includes(css.position))effects.push('position')
    }
    const chars=[]
    for (const node of el.childNodes) {
      if (node.nodeType!==Node.TEXT_NODE)continue
      for (const {segment,index} of segmenter.segment(node.data)) {
        if (!segment.trim()) continue
        const range=new Range()
        range.setStart(node,index)
        range.setEnd(node,index+segment.length)
        const rects=Array.from(range.getClientRects(),r=>[r.left,r.top,r.right,r.bottom])
        chars.push({segment,rects})
      }
    }
    return {selector,ink:ink(style),
      effects:[...new Set(effects)],chars}
  })
}

// Use the black-on-white change to locate strokes, even if they happen to be
// painted the same color as their background in the real capture.
async function sample({images,targets}) {
  async function decode(bytes) {
    const img=new Image()
    img.src='data:image/png;base64,'+bytes
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    return ctx.getImageData(0,0,img.width,img.height)
  }
  const [actual,blank,white,black]=await Promise.all(images.map(decode))
  const {width,height}=actual
  if (![blank,black,white].every(pic=>pic.width===width&&pic.height===height))
    throw Error('Geometry changed')
  return targets.map(({chars,fg})=>chars.map(({segment,rects})=>{
    let pixels=0,cores=0,peak=0,closest=null
    const colors=new Map()
    for (const [left,top,right,bottom] of rects) {
      for(let y=Math.max(0,Math.ceil(top-.5));y<Math.min(height,bottom-.5);y++){
        for(let x=Math.max(0,Math.ceil(left-.5));x<Math.min(width,right-.5);x++){
          const i=4*(y*width+x)
          const delta=Math.min(...[0,1,2].map(j=>white.data[i+j]-black.data[i+j]))
          if (delta<1)continue
          peak=Math.max(peak,delta)
          pixels++
          if (delta>=238)cores++
          const bg=Array.from(blank.data.subarray(i,i+3))
          if (!colors.has(bg.join()))colors.set(bg.join(),{x,y,bg,delta})
          if (!fg)continue
          const painted=Array.from(actual.data.subarray(i,i+3))
          const error=Math.max(...painted.map((v,j)=>Math.abs(v-fg[j])))
          if (!closest||error<closest.error)closest={x,y,painted,bg,error}
        }
      }
    }
    return {segment,pixels,cores,peak,closest,colors:[...colors.values()]}
  }))
}

export async function inspectBackground(page,selectors,{includeMasks=false}={}) {
  assert.ok(selectors.length && selectors.length===new Set(selectors).size)
  await settle(page)
  const targets=await page.evaluate(fragments,selectors)
  for(const t of targets) {
    try {t.fg=opaqueRGB(t.ink)}
    catch {t.effects.push('unsupported foreground')}
  }
  const snap=async()=>page.screenshot({fullPage:true,animations:'disabled',caret:'hide'})
  const before=await snap()
  const images=[before]
  for(const fill of ['transparent','white','black']) {
    const style=await page.addStyleTag({content:selectors.join(',')+'{-webkit-text-fill-color:'+fill+'!important}'})
    try {
      await settle(page)
      const revised=await page.evaluate(fragments,selectors)
      assert.deepEqual(revised.map(t=>t.chars),targets.map(t=>t.chars),'Text moved under mask')
      images.push(await snap())
    } finally {await style.evaluate(el=>el.remove())}
  }
  await settle(page)
  const restored=await snap()
  const stable=before.equals(restored)
  const data=await page.evaluate(sample,{images:images.map(b=>b.toString('base64')),targets})
  const rows=targets.map(({selector,fg,effects},index)=>{
    const glyphs=data[index].map(({colors,closest,...glyph})=>{
      let weakest=null
      if (fg) for(const point of colors) {
        const ratio=contrast(fg,point.bg)
        if (!weakest||ratio<weakest.ratio)weakest={...point,ratio}
      }
      if(closest)closest.ratio=contrast(closest.painted,closest.bg)
      return {...glyph,weakest,closest}
    })
    // Only estimate for targets with a witness of unblended specified ink.
    // A thin stroke may therefore need separate visual inspection.
    if (glyphs.length&&!glyphs.some(g=>g.closest?.error===0))effects.push('no exact ink')
    const missing=glyphs.filter(g=>!g.weakest||g.peak<12).map(g=>g.segment)
    const complete=stable && !!glyphs.length && !missing.length && effects.length===0
    const minimum=complete?Math.min(...glyphs.map(g=>g.weakest.ratio)):null
    return {selector,label:glyphs.map(g=>g.segment).join(''),fg,effects,missing,minimum,glyphs}
  })
  const result={stable,rows,before,restored}
  if (includeMasks) {
    const [,blank,white,black]=images
    result.masks={blank,white,black,targets}
  }
  return result
}
