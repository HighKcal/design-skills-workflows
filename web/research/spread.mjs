// Use the same pixels for a side-by-side sheet and for two separate panels.
import assert from 'node:assert/strict'
import {plainPng} from './review-screens.mjs'

export const gutter=24
export async function spread(page,input){
  assert.equal(input.length,2)
  for(const bytes of input)plainPng(bytes)
  const w=input[0].readUInt32BE(16),h=input[0].readUInt32BE(20)
  for(const b of input)assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[w,h])
  assert.ok(w===390&&h===844||w===1440&&h===900)
  const width=w===390?390:960,height=w===390?844:600
  await page.setViewportSize({width:2*width+gutter,height})
  await page.setContent('<style>body{display:flex;margin:0;background:#aaa;gap:'+gutter+'px}</style>')
  await page.evaluate(async({src,width,height})=>{
    for(const data of src){
      const image=new Image()
      image.src='data:image/png;base64,'+data
      await image.decode()
      const tile=document.createElement('canvas')
      tile.width=width
      tile.height=height
      const ctx=tile.getContext('2d',{alpha:false})
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(image,0,0,width,height)
      document.body.append(tile)
    }
  },{width,height,src:input.map(b=>b.toString('base64'))})
  const [left,right]=await page.locator('canvas').all()
  const pictures=[await left.screenshot(),await right.screenshot(),await page.screenshot()]
  for(const b of pictures)plainPng(b)
  const same=await page.evaluate(async({pictures,gutter,width,height})=>{
    const [a,b,duo]=await Promise.all(pictures.map(async data=>{
      const el=new Image()
      el.src='data:image/png;base64,'+data
      await el.decode()
      const canvas=document.createElement('canvas')
      canvas.width=el.width
      canvas.height=el.height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(el,0,0)
      return ctx
    }))
    const pixels=(ctx,x)=>ctx.getImageData(x,0,width,height).data
    return [a,b].map((ctx,i)=>{
      const single=pixels(ctx,0),paired=pixels(duo,i*(width+gutter))
      return single.every((v,j)=>v===paired[j])
    })
  },{pictures:pictures.map(b=>b.toString('base64')),gutter,width,height})
  assert.deepEqual(same,[true,true])
  return pictures
}
