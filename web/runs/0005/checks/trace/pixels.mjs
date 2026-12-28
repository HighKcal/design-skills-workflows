// Runs on decoded screenshot pixels, independent of how the page was drawn.
// Each box spans the visible veneer only, without labels or external padding.
// For manual inspection return a separate overlay; never measure the overlay.
export function inspect(image, boxes, sleeve, edge) {
  const {width, height, data} = image
  if(!['left','right'].includes(edge)) throw Error('Unknown joining edge')
  if(!Object.keys(boxes).length) throw Error('No visible veneer selected')
  for(const [part,[x,y,w,h]] of Object.entries(boxes)){
    if(!['single','lid'].includes(part) || ![x,y,w,h].every(Number.isInteger) ||
      x<0 || y<0 || w<=0 || h<=0 || x+w>width || y+h>height)
      throw Error('Use an integer rectangle inside the screenshot')
  }
  const pixel = (x,y) => {
    const i = (Math.floor(x) + width*Math.floor(y))*4
    return [data[i],data[i+1],data[i+2]]
  }
  const luma = ([r,g,b]) => .213*r + .715*g + .072*b
  const quantile = (a,t) => a.sort((x,y)=>x-y)[Math.floor((a.length-1)*t)]
  const median = a => quantile(a,.5)
  const mmError = [], contrast = [], targets = []
  let dark = 0, count = 0, unequal = 0, pairs = 0
  for(const part of ['single','lid']) {
    if(!Object.hasOwn(boxes,part)) continue
    const [x0,y0,w,h] = boxes[part]
    const lid = part === 'lid'
    const sx = w/(lid?200:100), sy = h/140
    if(lid) for(let i=0;i<Math.floor(w/2);i++)for(let y=0;y<h;y++){
      const a = pixel(x0+i,y0+y), b = pixel(x0+w-1-i,y0+y)
      if(a.some((v,k)=>v!==b[k])) unequal++
      pairs++
    }
    for(const side of lid?[-1,1]:[0]){
      const start = x0+(side===1 ? Math.ceil(w/2):0), end = start+Math.floor(w/(lid?2:1))
      const xAt = x => x0+sx*(lid?100+side*(edge==='left'?x:100-x):x)
      const yAt = y => y0+sy*y
      function target(kind,x,y){
        const u = xAt(x), v = yAt(y)
        targets.push({part,side,kind,x:u,y:v,s:sx})
        if(lid){
          count++
          if(luma(pixel(u,Math.min(y0+h-1,v)))<115)dark++
        }
      }
      for(const [k,x] of sleeve.band_x.entries()) {
        const level = 35*k
        target('band',x,level)
        // Independent full-row search for the darkest strip about 10 mm wide.
        const row = []
        const y1 = Math.max(y0,Math.floor(yAt(level-1.5)))
        const y2 = Math.min(y0+h,Math.ceil(yAt(level+1.5)))
        for(let i=start;i<end;i++) {
          const values = []
          for(let j=y1;j<y2;j++) values.push(luma(pixel(i,j)))
          row.push(median(values))
        }
        const base = median([...row])
        const weights = row.map(l=>Math.max(0,base-l))
        const span = Math.max(1,Math.round(10*sx))
        let peak = 0, best = null, sum = 0
        for(let i=0;i<weights.length;i++){
          sum += weights[i]-(weights[i-span]||0)
          if(i>=span-1 && sum>peak){peak=sum;best=i+1-span/2}
        }
        let mass = 0, moment = 0
        if(best!==null)weights.forEach((weight,i)=>{
          if(Math.abs(i+.5-best)<=8*sx){mass+=weight;moment+=weight*(i+.5)}
        })
        mmError.push(mass ? (start+moment/mass-xAt(x))/sx : null)
      }
      // The pin may be a dot or ring. Compare nearby colours without assuming polarity.
      const [kx,ky] = sleeve.knot_xy
      target('knot',kx,ky)
      const u=xAt(kx), v=yAt(ky), centre=[], surround=[]
      for(let j=Math.floor(v-8*sy);j<v+8*sy;j++)
        for(let i=Math.floor(u-8*sx);i<u+8*sx;i++){
          const d=Math.hypot((i+.5-u)/sx,(j+.5-v)/sy)
          if(d<=4) centre.push(pixel(i,j))
          if(d>=6 && d<=8) surround.push(pixel(i,j))
        }
      if(!centre.length || !surround.length){contrast.push(null);continue}
      const bg = [0,1,2].map(k=>median(surround.map(c=>c[k])))
      contrast.push(quantile(centre.map(c=>Math.hypot(...c.map((v,k)=>v-bg[k]))),.95))
    }
  }
  return {mmError, contrast, dark, count, unequal, pairs, targets}
}

async function readScreen({png,boxes,sleeve,edge,save}){
  const photo = new Image()
  photo.src='data:image/png;base64,'+png
  await photo.decode()
  const canvas=document.createElement('canvas')
  canvas.width=photo.width
  canvas.height=photo.height
  const c=canvas.getContext('2d')
  c.drawImage(photo,0,0)
  const m=inspect(c.getImageData(0,0,photo.width,photo.height),boxes,sleeve,edge)
  if(save){
    for(const {x,y,s,kind} of m.targets){
      c.beginPath()
      if(kind==='band'){
        for(const dir of [-1,1]){
          c.moveTo(x+dir*6*s,y)
          c.lineTo(x+dir*9*s,y)
          c.moveTo(x,y+dir*2*s)
          c.lineTo(x,y+dir*4*s)
        }
      }else c.arc(x,y,5*s,0,2*Math.PI)
      c.strokeStyle='#101d27'
      c.lineWidth=2.5
      c.stroke()
      c.strokeStyle='#4ffff2'
      c.lineWidth=1.3
      c.stroke()
    }
    m.overlay=canvas.toDataURL().split(',')[1]
  }
  delete m.targets
  return m
}

// Call with a fresh offline Playwright context and screenshot buffers.
// The page under test never receives the target positions.
export async function screenshotReader(context){
  const reader=await context.newPage()
  await reader.addScriptTag({content:inspect.toString()})
  return ({png,boxes,sleeve,edge,save=true})=>
    reader.evaluate(readScreen,{png:png.toString('base64'),boxes,sleeve,edge,save})
}
