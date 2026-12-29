// The illuminated drawing and the magnified cuts come from one square.
const full=document.getElementById('full')
const glasswork=makeSunCatcher(Goldfish,{resolution:1280})
const source=glasswork.paint()
const halfSteps=[]

function fitGlass() {
  const size=Math.max(1,Math.min(1440,Math.round(full.getBoundingClientRect().width*devicePixelRatio)))
  let from=source, step=0
  while(from.width>size*2) {
    const next=halfSteps[step]??=document.createElement('canvas')
    const half=from.width/2
    if(next.width!==half)next.width=next.height=half
    next.getContext('2d').drawImage(from,0,0,half,half)
    from=next
    step++
  }
  if(full.width!==size)full.width=full.height=size
  const art=full.getContext('2d')
  art.imageSmoothingQuality='high'
  art.drawImage(from,0,0,size,size)
}
fitGlass()
new ResizeObserver(fitGlass).observe(full)
window.addEventListener('resize',fitGlass)
