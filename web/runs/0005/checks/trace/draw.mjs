// Entirely synthetic controls. These are never read back by the pixel probe.
export function draw({sleeve,edge,trial,boxes}){
  const sheet = document.querySelector('canvas')
  document.querySelectorAll('svg').forEach(el=>el.remove())
  sheet.hidden = trial==='svg-ring'
  if(sheet.hidden){
    // Independent SVG renderer. Neither its elements nor paths reach the reader.
    const [cx,cy]=sleeve.knot_xy
    const pts=sleeve.band_x.map((x,i)=>x+','+35*i).join(' ')
    const leaf=`<rect width="100" height="140" fill="#f4dfb7"/>
      <polyline fill="none" stroke="#433831" stroke-linejoin="round" stroke-width="10" stroke-linecap="square" points="${pts}"/>
      <circle cx="${cx}" cy="${cy}" r="2.8" fill="none" stroke="#2d3435" stroke-width="1.2"/>`
    for(const [part,[x,y,w,h]] of Object.entries(boxes)){
      const lid=part==='lid', offset=edge==='left'?100:0
      const original=`<g transform="translate(${offset},0)">${leaf}</g>`
      const pair=`${original}<g transform="translate(200,0) scale(-1,1)">${original}</g>`
      document.body.insertAdjacentHTML('beforeend',
        `<svg style="position:absolute;left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="0 0 ${lid?200:100} 140">${lid?pair:leaf}</svg>`)
    }
    return
  }
  sheet.width=innerWidth
  sheet.height=innerHeight
  const c = sheet.getContext('2d')
  c.fillStyle='#f4f2ee'
  c.fillRect(0,0,innerWidth,innerHeight)
  // Deliberately much darker than the naïve point test and with a hollow knot.
  const ink = trial==='ring'
  const tiny = trial==='tiny'
  const veneer = ink?'#574235':'#eac08b'
  const band = ink?'#211514':'#785037'
  const [x,y] = sleeve.knot_xy
  function leaf(second,finished){
    c.save()
    c.beginPath()
    c.rect(0,0,100,140)
    c.clip()
    c.fillStyle=veneer
    c.fillRect(0,0,100,140)
    if(ink && second) {
      // One small annotation outside the landmarks, e.g. a UI registration line.
      c.fillStyle='#eca'
      c.fillRect(7,8,5,.8)
    }
    c.lineWidth=.38
    c.strokeStyle=ink?'#ecb9a026':'#a57e5533'
    for(let u=0;u<100;u+=3.8){
      c.beginPath()
      c.moveTo(u,0)
      c.bezierCurveTo(u+14,60,u-7,100,u,140)
      c.stroke()
    }
    const X = sleeve.band_x.map((a,i)=>a+(((finished && trial==='quarter')||(!finished && trial==='thumbnail')) && i===1?12:0))
    c.fillStyle=band
    if(finished && trial==='dashes'){
      X.forEach((a,i)=>c.fillRect(a-5,i*35-3,10,6))
    }else{
      // Filled ribbon, exact width across x. Linear and cubic interpolants share readings.
      c.beginPath()
      c.moveTo(X[0]-5,0)
      for(let j=1;j<=4;j++)
        if(ink)c.bezierCurveTo(X[j-1]-5,35*j-20,X[j]-5,35*j-15,X[j]-5,35*j)
        else c.lineTo(X[j]-5,35*j)
      c.lineTo(X[4]+5,140)
      for(let j=3;j>=0;j--)
        if(ink)c.bezierCurveTo(X[j+1]+5,35*j+15,X[j]+5,35*j+20,X[j]+5,35*j)
        else c.lineTo(X[j]+5,35*j)
      c.closePath()
      c.fill()
    }
    if(!finished || trial!=='missing'){
      c.beginPath()
      c.arc(x,y+(finished && trial==='offset'?10:0),tiny ? .7 : 2.6,0,Math.PI*2)
      if(ink){
        c.strokeStyle='#fff5db'
        c.lineWidth=1
        c.stroke()
      }else{
        c.fillStyle='#251613'
        c.fill()
      }
    }
    c.restore()
  }
  for(const [part,[left,top,w,h]] of Object.entries(boxes)){
    const lid=part==='lid'
    c.save()
    c.fillStyle='#30281e'
    c.font='14px sans-serif'
    c.fillText(lid?edge+' edge / '+trial:sleeve.id,left,top-10)
    c.translate(left,top)
    c.scale(w/(lid?200:100),h/140)
    if(!lid)leaf(false,false)
    else {
      const atLeft = (edge==='right') !== (trial==='wrong-edge')
      c.save()
      c.translate(atLeft?0:100,0)
      leaf(false,true)
      c.restore()
      c.save()
      c.translate(atLeft?100:0,0)
      if(trial!=='copy'){c.translate(100,0);c.scale(-1,1)}
      if(trial==='half-turn'){c.translate(0,140);c.scale(1,-1)}
      leaf(true,true)
      c.restore()
    }
    c.restore()
  }
}
