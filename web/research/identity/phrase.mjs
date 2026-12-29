// Inspect simple, direct text runs on unscrolled local fixtures at DPR 1.
// Report one number per phrase, without assigning overhangs to graphemes.
import assert from 'node:assert/strict'
import {settle} from '../browser.mjs'
import {contrast} from '../contrast.mjs'
import {inspectBackground} from './backdrop.mjs'
import {compareStrokes} from './strokes.mjs'

function describe(selector) {
  const element=document.querySelector(selector)
  const issues=[]
  // Allow a line break or a simple decorative SVG. Neither supplies more text.
  const decoration=node=>node.matches('br,wbr')||
    (node.matches('svg[aria-hidden="true"]')&&!node.textContent.trim()&&
      [...node.querySelectorAll('*')].every(item=>item.matches('path,circle,ellipse,rect,line,polyline,polygon,g')))
  if(element.shadowRoot||[...element.children].some(node=>!decoration(node)))issues.push('nested content')
  for(const node of [element,...element.querySelectorAll('*')]){
    const generated=['::before','::after'].some(pseudo=>
      !['none','normal','""'].includes(getComputedStyle(node,pseudo).content))
    if(generated||getComputedStyle(node).display.includes('list-item'))issues.push('generated content')
  }
  for(let parent=element;parent;parent=parent.parentElement){
    const style=getComputedStyle(parent)
    if(style.clipPath!=='none'||(style.maskImage&&style.maskImage!=='none')||
        style.clip!=='auto'||style.textOverflow==='ellipsis'||
        ['hidden','clip'].some(x=>style.overflowX===x||style.overflowY===x)){
      issues.push('possible clipping')
      break
    }
  }
  return issues
}

async function measure({images,chars}){
  const frames=await Promise.all(images.map(async src=>{
    const image=new Image()
    image.src='data:image/png;base64,'+src
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    return ctx.getImageData(0,0,image.width,image.height)
  }))
  const {width,height}=frames[0]
  if(!frames.every(f=>f.width===width&&f.height===height))throw Error('Frame sizes changed')
  const [before,blank,w,b,repeat,t2,w2,b2,restored,iw,ib]=frames.map(f=>f.data)
  const bounds=new Uint16Array(width*height)
  for(const {rects} of chars)for(const [left,top,right,bottom] of rects){
    for(let y=Math.max(0,Math.ceil(top-.5));y<Math.min(height,bottom-.5);y++)
      for(let x=Math.max(0,Math.ceil(left-.5));x<Math.min(width,right-.5);x++)bounds[y*width+x]++
  }
  const counts={all:0,extra:0,duplicate:0,partial:0,attenuated:0,amplified:0,lostSolid:0,changed:0}
  const points=[]
  let example=null
  for(let i=0;i<w.length;i+=4){
    const pixel=i/4
    const x=pixel%width,y=Math.floor(pixel/width)
    const r=w[i]-b[i],g=w[i+1]-b[i+1],bv=w[i+2]-b[i+2]
    const delta=Math.min(r,g,bv),max=Math.max(r,g,bv)
    const a=iw[i]-ib[i],b1=iw[i+1]-ib[i+1],c=iw[i+2]-ib[i+2]
    const clean=Math.min(a,b1,c)
    if(Math.max(a-r,b1-g,c-bv)>3)counts.attenuated++
    if(Math.max(r-a,g-b1,bv-c)>3)counts.amplified++
    if(clean>=253&&delta<250){
      counts.lostSolid++
      if(!example||delta<example.delta)
        example={x,y,delta,clean,painted:[before[i],before[i+1],before[i+2]],bg:[blank[i],blank[i+1],blank[i+2]]}
    }
    if(delta>0){
      counts.all++
      if(!bounds[pixel])counts.extra++
      else counts.duplicate+=bounds[pixel]-1
    }else if(max>0)counts.partial++
    if(max<=0&&Math.max(a,b1,c)<=0&&w2[i]===b2[i]&&w2[i+1]===b2[i+1]&&w2[i+2]===b2[i+2])continue
    for(let j=i;j<i+4;j++){
      if(before[j]!==repeat[j]||before[j]!==restored[j]||blank[j]!==t2[j]||w[j]!==w2[j]||b[j]!==b2[j]){
        counts.changed++
        break
      }
    }
    if(max>0)points.push({x,y,delta,max,bg:[blank[i],blank[i+1],blank[i+2]]})
  }
  return {counts,points,example}
}

export async function inspectPhrase(page,selector,cutoff=4.5){
  const capture=()=>inspectBackground(page,[selector],{includeMasks:true})
  if(/:has\s*\(/i.test(selector))throw Error('Choose a selector without :has for the isolation pass')
  const first=await capture(),second=await capture()
  const report=await compareStrokes(page,first,second,cutoff)
  const issues=new Set(report.issues.filter(issue=>!['unassigned ink','shared pixels'].includes(issue)))
  for(const issue of await page.evaluate(describe,selector))issues.add(issue)
  // Keep the original element and all its ancestors in place, including
  // their backgrounds. A different response need not mean an overlay.
  const matches=':is('+selector+')'
  const hide='*:not('+matches+'):not(:has('+matches+')),*::before,*::after{visibility:hidden!important}'
  const rule=await page.addStyleTag({content:hide})
  let isolated
  try{
    const missed=await page.evaluate(selector=>{
      const el=document.querySelector(selector)
      if(getComputedStyle(el).visibility!=='visible')return true
      return [...document.querySelectorAll('*')].some(node=>{
        if(!node.contains(el)&&getComputedStyle(node).visibility==='visible'&&
          node.getClientRects().length>0)return true
        return ['::before','::after'].some(name=>{
          const css=getComputedStyle(node,name)
          return css.visibility==='visible'&&!['normal','none'].includes(css.content)
        })
      })
    },selector)
    if(missed)issues.add('isolation incomplete')
    isolated=await capture()
  }finally{
    await rule.evaluate(node=>node.remove())
    await settle(page)
  }
  const restored=await page.screenshot({fullPage:true,animations:'disabled',caret:'hide'})
  if(![first,second,isolated].every(frame=>frame.stable)||
    !restored.equals(first.before))issues.add('page changed')
  const [target]=first.masks.targets
  assert.deepEqual(isolated.masks.targets[0].chars,target.chars,'Text moved during isolation')
  if(isolated.masks.targets[0].ink!==target.ink)issues.add('ink changed')
  const views=frame=>[frame.before,frame.masks.blank,frame.masks.white,frame.masks.black]
  const images=[...views(first),...views(second),restored,isolated.masks.white,isolated.masks.black]
  const {counts,points,example}=await page.evaluate(measure,{
    images:images.map(b=>b.toString('base64')),chars:target.chars
  })
  assert.equal(counts.all-counts.extra+counts.duplicate,report.figures[0].count)
  if(counts.changed)issues.add('phrase changed')
  if(counts.attenuated||counts.amplified||counts.lostSolid)issues.add('interaction with other paint')
  if(!counts.all)issues.add('no stroke')
  // Level 0 keeps channel fringes. Higher levels require every channel
  // to react by at least min. Every location is counted once per level.
  const {fg}=target
  const levels=[0,1,12,128,238].map(min=>({min,count:0,low:0,weakest:null}))
  if(fg)for(const point of points){
    const ratio=contrast(fg,point.bg)
    for(const level of levels){
      if(level.min>point.delta&&level.min!==0)continue
      level.count++
      if(ratio<cutoff)level.low++
      if(!level.weakest||ratio<level.weakest.ratio)level.weakest={...point,ratio}
    }
  }
  const minimum=issues.size?null:levels[0].weakest?.ratio??null
  report.phrase={minimum,counts,example,issues:[...issues],levels}
  return {report,first,isolated}
}
