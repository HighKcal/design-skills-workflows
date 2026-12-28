// Compare the middle half of the four sides separately. Count only pixels that
// have the expected solid color both before and after a one-property mutation.
export function bands(face, bleed, w, h) {
  const [x,y,r,b] = face
  const dx = (r-x)/4, dy = (b-y)/4
  const bound = (v,limit)=>Math.max(0,Math.min(limit,Math.round(v)))
  const box = (x1,y1,x2,y2)=>[bound(x1,w),bound(y1,h),bound(x2,w),bound(y2,h)]
  return {
    left:box(x-bleed-1,y+dy,x,b-dy),
    right:box(r,y+dy,r+bleed+1,b-dy),
    top:box(x+dx,y-bleed-1,r-dx,y),
    bottom:box(x+dx,b,r-dx,b+bleed+1)
  }
}

export async function colors({regions,sources,viewport,color}) {
  const [width,height] = viewport
  const canvas = document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const frames=[]
  for (const src of sources) {
    const image = new Image()
    image.src='data:image/png;base64,'+src
    await image.decode()
    if (image.naturalWidth!==width || image.naturalHeight!==height) throw Error('Expected 1:1 image')
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(image,0,0)
    frames.push(new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer))
  }
  ctx.fillStyle=color
  ctx.fillRect(0,0,1,1)
  const target = new Uint32Array(ctx.getImageData(0,0,1,1).data.buffer)[0]
  const [normal,hidden,restored]=frames
  const sides = {}
  for (const [side,[x1,y1,x2,y2]] of Object.entries(regions)) {
    let matches=0, unstable=0
    for(let y=y1;y<y2;y++) for(let x=x1;x<x2;x++) {
      const i=y*width+x
      if (normal[i]!==restored[i]) unstable++
      else if (normal[i]===target && hidden[i]!==target) matches++
    }
    sides[side]={matches,unstable}
  }
  return sides
}
