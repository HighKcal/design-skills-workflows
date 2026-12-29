// The same pattern is used for a hung object and its light on the wall.
const room = (() => {
  const {canvas,draw,random} = glass
  function loop(ctx,x,y,width,height,angle,size) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    const metal = ctx.createLinearGradient(0,-height*.98,0,height)
    for(const [at,color] of [[0,'#291307'],[.17,'#785431'],[.24,'#ffeca7'],[.35,'#ca8d3f'],
        [.62,'#422e19'],[.8,'#382816'],[.92,'#f2bf69'],[1,'#855329']])metal.addColorStop(at,color)
    ctx.beginPath()
    ctx.ellipse(0,0,width,height,0,0,Math.PI*2)
    ctx.lineWidth = size+.56
    ctx.strokeStyle = '#503716'
    ctx.stroke()
    ctx.strokeStyle = metal
    ctx.lineWidth = size
    ctx.stroke()
    ctx.restore()
  }
  function hang(ctx) {
    for (const sign of [-1,1]) {
      const eye = 200+sign*136
      const x = eye+sign*5
      const y = 48
      const x1 = 196, y1 = -170
      const count=34
      const dx=(x1-59)/count,dy=(y-y1)/count
      const angle=-sign*Math.atan2(dx,dy)
      for (let k=count;k>0;k--) {
        loop(ctx,x-sign*(1.4+k*dx),y-2.4-k*dy,k%2?2.32:.52,5.50,angle,1.26)
      }
      loop(ctx,x,y,6.96,7.43,-sign*.5,2.48)
      loop(ctx,eye,53.6,2.62,4.6,sign*.85,1.8)
    }
    const knob=ctx.createRadialGradient(197,-176,.4,200,-172,7.5)
    knob.addColorStop(0,'#fff2b6')
    knob.addColorStop(.4,'#d0974b')
    knob.addColorStop(.7,'#825021')
    knob.addColorStop(.9,'#39230f')
    knob.addColorStop(1,'#bb8641')
    ctx.fillStyle=knob
    ctx.beginPath()
    ctx.arc(200,-172,7.5,0,Math.PI*2)
    ctx.fill()
  }
  function object(ctx,colors) {
    draw(ctx,colors)
    hang(ctx)
  }
  // The browser may sample just two pixels on either side of a long seam
  // when it shrinks a much larger canvas. Downsample once at a nearer size.
  function mount(frame) {
    const preview = frame.querySelector('.ornament')
    const projection = frame.querySelector('.cast')
    const main = canvas(1296,2208)
    function resize() {
      const target = preview.getBoundingClientRect().width * devicePixelRatio
      const width = [432,648,864].find(w => w >= target*1.18) ?? 1296
      if (width !== preview.width) {
        preview.width = width
        preview.height = width*736/432
      }
      const out=preview.getContext('2d')
      out.clearRect(0,0,preview.width,preview.height)
      out.imageSmoothingQuality='high'
      out.drawImage(main,0,0,preview.width,preview.height)
    }
    new ResizeObserver(resize).observe(frame)
    return (colors,flat=false) => {
      paint(main,projection,colors,flat)
      resize()
    }
  }
  function paint(main,projection,colors,flat) {
    const ctx = main.getContext('2d')
    ctx.clearRect(0,0,main.width,main.height)
    ctx.save()
    ctx.scale(main.width/432,main.width/432)
    ctx.translate(16,260)
    if (flat) draw(ctx,colors)
    else object(ctx,colors)
    ctx.restore()
    if (flat) return
    const shadow=projection.getContext('2d')
    shadow.clearRect(0,0,projection.width,projection.height)
    shadow.drawImage(main,0,0,projection.width,projection.height)
  }
  function paper() {
    const texture=canvas(400,400), ctx=texture.getContext('2d')
    const pixels=ctx.createImageData(400,400)
    const rand=random(853)
    for(let k=0;k<pixels.data.length;k+=4){
      const value=115+Math.round(85*(rand()+rand()-1))
      pixels.data.set([value,value,value,255],k)
    }
    ctx.putImageData(pixels,0,0)
    return texture.toDataURL()
  }
  return {mount,paper}
})()
