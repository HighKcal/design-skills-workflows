// A second pass on a single text run. Use original pixels and both sets of masks.
// A moving illustration elsewhere can make full-page comparisons inconclusive.
import assert from 'node:assert/strict'
import {contrast} from '../contrast.mjs'
import {inspectBackground} from './backdrop.mjs'

async function read({images,chars}) {
  const frames=await Promise.all(images.map(async src=>{
    const img=new Image()
    img.src='data:image/png;base64,'+src
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    return ctx.getImageData(0,0,img.width,img.height)
  }))
  const {width,height}=frames[0]
  if(!frames.every(f=>f.width===width&&f.height===height))throw Error('Unequal frame sizes')
  const [a,r,t,w,b,a2,r2,t2,w2,b2]=frames.map(f=>f.data)
  const seen=new Set()
  const pairs=[[a,r],[a2,r2],[a,a2],[t,t2],[w,w2],[b,b2]]
  const glyphs=chars.map(({segment,rects})=>{
    const points=[]
    let overlaps=0,sharedBounds=0,outside=false,changed=0,peak=0
    for (const [l,top,right,btm] of rects) {
      if(l<0||top<0||right>width||btm>height)outside=true
      for(let y=Math.max(0,Math.ceil(top-.5));y<Math.min(height,btm-.5);y++) {
        for(let x=Math.max(0,Math.ceil(l-.5));x<Math.min(width,right-.5);x++) {
          const i=4*(y*width+x)
          const shared=seen.has(i)
          if(shared)sharedBounds++
          seen.add(i)
          let diff=0
          for (const [before,after] of pairs) for(let k=i;k<i+4;k++)
            diff=Math.max(diff,Math.abs(before[k]-after[k]))
          if (diff)changed++
          peak=Math.max(peak,diff)
          const delta=Math.min(w[i]-b[i],w[i+1]-b[i+1],w[i+2]-b[i+2])
          if(delta>0) {
            if(shared)overlaps++
            points.push({x,y,delta,bg:[t[i],t[i+1],t[i+2]]})
          }
        }
      }
    }
    return {segment,overlaps,sharedBounds,outside,changed,peak,points}
  })
  // A caret advance can be narrower than the painted shape (negative tracking,
  // italic overhang). Look one character box height beyond each rectangle for evidence
  // of ink not covered by any range. Ignore unrelated differences elsewhere.
  const extra=new Set()
  for (const {rects} of chars) for(const [l,top,right,btm] of rects) {
    const pad=Math.ceil(btm-top)
    for(let y=Math.max(0,Math.floor(top)-pad);y<Math.min(height,btm+pad);y++) {
      for(let x=Math.max(0,Math.floor(l)-pad);x<Math.min(width,right+pad);x++) {
        const i=4*(y*width+x)
        if(seen.has(i))continue
        seen.add(i)
        if(Math.min(w[i]-b[i],w[i+1]-b[i+1],w[i+2]-b[i+2],
          w2[i]-b2[i],w2[i+1]-b2[i+1],w2[i+2]-b2[i+2])>0)extra.add(i)
      }
    }
  }
  // A few locations to inspect, including the farthest edge of the shape.
  const samples=[...extra]
  const example=[samples[0],samples[Math.floor(samples.length/2)],samples.at(-1)]
  return {glyphs,unassigned:extra.size,example:[...new Set(example)].filter(Number.isInteger).map(i=>({
    x:(i/4)%width,y:Math.floor(i/4/width),bg:[t[i],t[i+1],t[i+2]]
  }))}
}

function frames({before,restored,masks}) {
  return [before,restored,masks.blank,masks.white,masks.black]
}

export async function compareStrokes(page, first, second, cutoff=4.5) {
  assert.ok(Number.isFinite(cutoff)&&cutoff>=1&&cutoff<=21)
  const [target]=first.masks.targets
  assert.equal(first.masks.targets.length,1,'inspect a single target')
  assert.deepEqual(first.masks.targets,second.masks.targets,'target changed')
  const {glyphs:samples,unassigned,example}=await page.evaluate(read,{chars:target.chars,
    images:[...frames(first),...frames(second)].map(b=>b.toString('base64'))})
  const issues=new Set()
  if(unassigned)issues.add('unassigned ink')
  for(const {rows:[row]} of [first,second]) {
    for(const effect of row.effects)issues.add(effect)
    if(!row.glyphs.length||row.missing.length)issues.add('missing glyph')
  }
  const levels=[1,12,128,238]
  const byGlyph=samples.map(({points,...rest},i)=>{
    if(rest.changed)issues.add('pixels changed')
    if(rest.outside)issues.add('out of bounds')
    if(rest.overlaps)issues.add('shared pixels')
    assert.equal(points.length,first.rows[0].glyphs[i].pixels)
    const colors=target.fg ? points.map(p=>({...p,ratio:contrast(target.fg,p.bg)})) : []
    const stats=levels.map(min=>{
      const covered=colors.filter(p=>p.delta>=min)
      const low=covered.filter(p=>p.ratio<cutoff)
      const weakest=covered.reduce((prev,p)=>!prev||p.ratio<prev.ratio?p:prev,null)
      return {min,count:covered.length,low:low.length,weakest}
    })
    return {...rest,stats}
  })
  const weak=byGlyph.map(g=>g.stats[0].weakest).filter(Boolean).sort((a,b)=>a.ratio-b.ratio)[0]
  const local=issues.size ? null : weak?.ratio??null
  const figures=levels.map((min,i)=>{
    const entries=byGlyph.map(g=>g.stats[i])
    const total=field=>entries.reduce((a,b)=>a+b[field],0)
    return {min,count:total('count'),low:total('low')}
  })
  return {selector:target.selector,unassigned,example, label:first.rows[0].label, fg:target.fg,cutoff,figures,
    full:[first.stable,second.stable],issues:[...issues],local,weak,byGlyph}
}

export async function inspectStrokes(page,selector,cutoff) {
  const attempt=()=>inspectBackground(page,[selector],{includeMasks:true})
  const first=await attempt()
  const report=await compareStrokes(page,first,await attempt(),cutoff)
  return {report,first}
}
