import assert from 'node:assert/strict'
import { crc32, inflateSync } from 'node:zlib'

// Only the 8-bit RGB and RGBA non-interlaced screenshots produced by the three engines.
function decode(png,width,height) {
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  const n=({2:3,6:4})[png[25]], parts=[]
  assert(png.toString('ascii',12,16)==='IHDR' && n && png[24]===8 && png[28]===0)
  assert(png.readUInt32BE(16)===width && png.readUInt32BE(20)===height,'DPR or viewport mismatch')
  let chunk, i=8
  while (i<png.length) {
    const end=i+8+png.readUInt32BE(i)
    assert(end+4<=png.length && crc32(png.subarray(i+4,end))===png.readUInt32BE(end))
    chunk=png.toString('ascii',i+4,i+8)
    if (chunk==='IDAT') parts.push(png.subarray(i+8,end))
    i=end+4
  }
  assert(chunk==='IEND' && parts.length>0)
  const row=width*n, size=height*(row+1)
  const bytes=inflateSync(Buffer.concat(parts),{maxOutputLength:size}), pixels=Buffer.alloc(height*row)
  assert.equal(bytes.length,size)
  for (let j=0,k=0;k<pixels.length;) {
    const mode=bytes[j++]
    assert(mode<=4)
    for (let x=0;x<row;x++,k++) {
      const a=x<n?0:pixels[k-n], b=pixels[k-row]||0, c=x<n?0:pixels[k-row-n]||0
      const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c)
      const paeth=pa<=pb && pa<=pc?a:pb<=pc?b:c
      pixels[k]=bytes[j++]+(mode===0?0:mode===1?a:mode===2?b:mode===3?(a+b)>>1:paeth)
    }
  }
  return {pixels,n,width}
}

function measure({pixels,n,width},cell,bounds) {
  const [l,t,r,b]=bounds, box=[Infinity,Infinity,-Infinity,-Infinity]
  let count=0, expected=0, diff=0, furthest=0, minB=255, painted=false
  let deep=0, signal=0, red=0, green=0, orange=0, brown=0
  for (let y=cell[1];y<cell[3];y++) for (let x=cell[0];x<cell[2];x++) {
    const k=(y*width+x)*n, R=pixels[k], G=pixels[k+1], B=pixels[k+2]
    if (n===4 && pixels[k+3]!==255) throw Error('Unexpected transparency')
    if (Math.abs(R-B)>50) painted=true
    minB=Math.min(B,minB)
    signal+=Math.min(1,Math.max(0,(240-B)/192))
    if (R===246 && G===59 && B===48) red++
    if (R===26 && G===184 && B===48) green++
    if (R===255 && G===130 && B===48) orange++
    if (R===164 && G===93 && B===48) brown++
    const actual=B<144, ideal=x+.5>=l && x+.5<r && y+.5>=t && y+.5<b
    if (ideal) expected++
    if (actual) {
      count++
      box[0]=Math.min(x,box[0])
      box[1]=Math.min(y,box[1])
      box[2]=Math.max(x+1,box[2])
      box[3]=Math.max(y+1,box[3])
    }
    if (actual!==ideal) {
      diff++
      const gap=Math.abs(Math.min(x+.5-l,r-x-.5,y+.5-t,b-y-.5))
      furthest=Math.max(gap,furthest)
      if (gap>1+1e-8) deep++
    }
  }
  assert(painted,'Missing colour swatch in screenshot')
  const error=count && r>l && b>t?Math.max(...box.map((v,i)=>Math.abs(v-bounds[i]))):null
  return {bounds,observed:count?box:null,error,count,expected,diff,furthest,minB,
    idealArea:(r-l)*(b-t),deep,signal,red,green,orange,brown}
}

export function inspect(coverPlan,{sheet,engine,dpr,key},frame,png) {
  const image=decode(png,sheet.viewport.width*dpr,sheet.viewport.height*dpr)
  return sheet.tests.map(({id,source,keep,pos,cell,origin,box},i) => {
    const {rect,position,rendering,padding:[pl,pr]}=frame.layout[i]
    const [x,y,w,h]=rect
    function project(area) {
      const plan=coverPlan(source,area.slice(2),keep,pos)
      const bounds=keep.map((v,j) => {
        const a=j%2,start=plan.visible[a],end=plan.visible[a+2]
        const offset=(Math.max(start,Math.min(end,v))-start)*area[a+2]/(end-start)
        return dpr*(area[a]+offset)
      })
      assert(bounds.every(Number.isFinite),'Invalid geometric projection')
      return {plan,bounds}
    }
    function compare(area) {
      const {plan,bounds}=project(area)
      return {plan,...measure(image,cell.map(n=>n*dpr),bounds)}
    }
    const result={key,sheet:sheet.name,engine,dpr,id,position,rendering,...compare(rect)}
    const declared=project([...origin,...box])
    result.declared=declared.plan
    result.layoutDelta=Math.max(...result.bounds.map((v,j)=>Math.abs(v-declared.bounds[j])))
    if (pl || pr) result.content=compare([x+pl,y,w-pl-pr,h])
    return result
  })
}
