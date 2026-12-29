const preview=document.querySelector('canvas')
const query=new URLSearchParams(location.search)
const stage=Goldfish
const overrides=query.get('palette')==='ember' ? {...stage.ember} : {}
for (const pane of stage.panes) {
  const color=query.get(pane.id)
  if (/^[a-f0-9]{6}$/i.test(color)) overrides[pane.id]='#'+color
}
const requested=Number(query.get('res'))
const options={
  resolution:Number.isInteger(requested)&&requested>=280&&requested<=1536?requested:960,
  flat:query.get('view')==='flat',
  backdrop:query.get('view')!=='cut'
}
const t0=performance.now()
const renderer=makeSunCatcher(stage,options)
const t1=performance.now()
const sample=renderer.paint(overrides)
window.stats={setup:t1-t0,paint:performance.now()-t1}

// Downsample in halves first so thin links survive even when only bilinear
// filtering is available. Rearranging the page never rerolls the texture.
const levels=[]
function show() {
  const size=Math.max(1,Math.min(1440,Math.round(preview.clientWidth*devicePixelRatio)))
  let input=sample, level=0
  while (input.width>size*2) {
    const next=levels[level]??=document.createElement('canvas')
    const half=Math.ceil(input.width/2)
    if (next.width!==half) next.width=next.height=half
    const c=next.getContext('2d')
    c.globalCompositeOperation='copy'
    c.drawImage(input,0,0,half,half)
    input=next
    level++
  }
  if (preview.width!==size) preview.width=preview.height=size
  const c=preview.getContext('2d')
  c.globalCompositeOperation='copy'
  c.imageSmoothingQuality='high'
  c.drawImage(input,0,0,size,size)
}
show()
window.addEventListener('resize',show)
