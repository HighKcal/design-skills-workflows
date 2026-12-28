// Measure only the drawn lettering in the two local audiobook covers.
// The masks do not estimate reading ability. A missing sample has no minimum.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {withBrowser} from '../browser.mjs'

export async function measure(page,edition,side=1200) {
  assert.ok(['moon','dusk'].includes(edition))
  assert.ok(Number.isInteger(side) && side>=1 && side<=1200)
  const source=await readFile(new URL('./shelf/art/'+edition+'.svg',import.meta.url),'utf8')
  return page.evaluate(async({source,edition,side})=>{
    const svg=new DOMParser().parseFromString(source,'image/svg+xml').documentElement
    if (svg.getAttribute('viewBox')!=='0 0 1200 1200') throw Error('Unexpected plate')
    const [copy,publisher]=[...svg.children].filter(node=>node.localName==='g').slice(-2)
    if(copy.children.length!==3 || [...copy.children,publisher].some(g=>!g.hasAttribute('fill')))
      throw Error('Unexpected lettering')
    const groups=[
      ['title',[copy.children[0],copy.children[1]]],
      ['author',[copy.children[2]]],
      ['publisher',[publisher]]
    ]
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=side
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    async function pixels() {
      const img=new Image()
      const markup=new XMLSerializer().serializeToString(svg)
      img.src=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml'}))
      try {
        await img.decode()
        ctx.clearRect(0,0,side,side)
        ctx.drawImage(img,0,0,side,side)
        return ctx.getImageData(0,0,side,side).data
      } finally {URL.revokeObjectURL(img.src)}
    }
    function level(rgb) {
      return rgb.reduce((v,c,j)=>v+[.2126,.7152,.0722][j]*
        (c<=10?c/3294.6:((c/255+.055)/1.055)**2.4),.05)
    }
    const original=await pixels()
    for(const [,group] of groups) for(const element of group) element.setAttribute('display','none')
    const paper=await pixels()
    const style=document.createElementNS(svg.namespaceURI,'style')
    svg.append(style)
    const result=[]
    for(const [name,group] of groups) {
      for(const element of group) {
        element.removeAttribute('display')
        element.setAttribute('data-ink','')
      }
      async function mask(color) {
        style.textContent='[data-ink],[data-ink] *{fill:'+color+'!important}'
        return pixels()
      }
      const white=await mask('white'),black=await mask('black')
      const values=[]
      let min=null
      for(let i=0;i<original.length;i+=4) {
        if (white[i]-black[i]<238 || white[i+1]-black[i+1]<238 || white[i+2]-black[i+2]<238) continue
        const fg=[...original.subarray(i,i+3)],bg=[...paper.subarray(i,i+3)]
        const a=level(fg),b=level(bg),r=Math.max(a,b)/Math.min(a,b)
        values.push(r)
        if (!min || r<min.r) min={r,x:i/4%side,y:Math.floor(i/(4*side)),fg,bg}
      }
      values.sort((a,b)=>a-b)
      result.push({edition,side,name,count:values.length,min,
        median:values[Math.floor(values.length/2)]??null,under3:values.filter(r=>r<3).length})
      for(const element of group) {
        element.removeAttribute('data-ink')
        element.setAttribute('display','none')
      }
    }
    style.remove()
    for(const [,group] of groups) for(const element of group) element.removeAttribute('display')
    const restored=await pixels()
    if(!restored.every((n,i)=>n===original[i])) throw Error('Unstable raster')
    return result
  },{edition,side,source})
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  await withBrowser(process.argv[2]||'chromium',async browser=>{
    const page=await browser.newPage()
    for(const size of [1200,210,140,96]) for(const edition of ['moon','dusk'])
      for(const row of await measure(page,edition,size)) console.log(JSON.stringify(row))
  })
}
