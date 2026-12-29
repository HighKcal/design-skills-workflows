// Original glass, lead and brass. One fixed texture is shared by the proof
// and the editor. Only the paint under it changes when a pane is coloured.
const glass = (() => {
  const {palette, panels, border} = pattern
  const paths = panels.map(p => new Path2D(p.path))
  const outer = new Path2D(border)
  const canvas = (width, height) => Object.assign(document.createElement('canvas'), {width, height})
  const tile = 256
  function random(seed) {
    let n = seed
    return () => ((n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296)
  }
  const pick = random(324)
  const grains = Float32Array.from({length:tile * tile}, () => pick() * 2 - 1)

  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y)
    const i = a & 255, j = b & 255
    const i1 = (a + 1) & 255, j1 = (b + 1) & 255
    const fx = x - a, fy = y - b
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
    return (grains[i + j * tile] * (1-u) + grains[i1 + j * tile] * u) * (1-v)
      + (grains[i + j1 * tile] * (1-u) + grains[i1 + j1 * tile] * u) * v
  }

  function surface(side, kind) {
    const result = canvas(side, side)
    const ctx = result.getContext('2d')
    const pixels = ctx.createImageData(side,side)
    const rand = random(4139)
    const size = (side + 2)
    const height = new Float32Array(size*size)
    const step = 666/side
    for (let y=0, k=0; y<size; y++) {
      for (let x=0; x<size; x++, k++) {
        const u = x*step, v = y*step
        const a = u + 2.3*noise(u*.18,v*.115) + 2.9*noise(u*.09,v*.065)
        const b = v + 3.7*noise(u*.035,v*.073)
        const curve = Math.sin(.83*a + 2*noise(a*.044, b*.16))
        height[k] = kind ?
          .98*noise(a*.128,b*.109) + .73*noise(u*.144,v*.171) + .19*noise(u*.41,v*.31) :
          .36*curve + .59*noise(u*.21,b*.066) + .13*noise(u*.41,v*.23) + .61*noise(a*.131,b*.09)
      }
    }
    for(let y=0, t=0; y<side; y++) {
      for(let x=0, k=(y+1)*size+1; x<side; x++, k++, t+=4) {
        const dx=(height[k+1]-height[k-1])/(2*step)
        const dy=(height[k+size]-height[k-size])/(2*step)
        const slope = (dx * .83 + dy*.54)
        const u = x*step, v=y*step
        const rough = noise(u*.043,v*.029)
        const large = noise(u*.013,v*.011)
        const specular = (dx-.44)*(dx-.44) + (dy-.23)*(dy-.23)*.68
        const body = 126 + 18*large + 7*rough + 28*slope + 6*height[k]
        const light = body + 350*Math.max(0,slope-.45)*Math.max(0,rough+.7) +
          125*Math.max(0,1-specular*33)**2 + 8*(rand()-.5)
        pixels.data[t] = light + 2
        pixels.data[t+1] = light
        pixels.data[t+2] = light - 4
        pixels.data[t+3] = 255
      }
    }
    ctx.putImageData(pixels,0,0)
    return result
  }
  const sheets=[]
  function paintTexture(ctx, i) {
    const kind = [0,1,3,5,7,9,11].includes(i) ? 1 : 0
    const sheet = sheets[kind] ??= surface(1120,kind)
    ctx.save()
    ctx.translate(200,230)
    const angle = [26,-19,63,12,86,-55,-83,-90,-119,82,102,94]
    ctx.rotate(angle[i] * Math.PI/180)
    ctx.scale(i%2 ? -1 : 1, i%3 ? 1 : -1)
    ctx.globalCompositeOperation = 'hard-light'
    ctx.globalAlpha = [.86,.62,.86,.52,.86,.68,.86,.65,.93,.66,.94,.78][i]
    ctx.drawImage(sheet,-333,-333,666,666)
    ctx.restore()
  }
  function edge(ctx, path, width, ink, x = 0, y = 0) {
    ctx.save()
    ctx.translate(x,y)
    ctx.lineWidth = width
    ctx.lineJoin = 'round'
    ctx.strokeStyle = ink
    ctx.stroke(path)
    ctx.restore()
  }
  function pane(ctx, path, i, color) {
    ctx.save()
    ctx.clip(path)
    const {x,y} = panels[i]
    ctx.fillStyle = palette[color][1]
    ctx.fillRect(0,0,400,460)
    const glow = ctx.createRadialGradient(x-28,y+7,0,x,y,145)
    glow.addColorStop(0, '#fffbd54a')
    glow.addColorStop(.49, '#efcc7c0d')
    glow.addColorStop(1, '#3d251113')
    ctx.fillStyle = glow
    ctx.fillRect(0,0,400,460)
    paintTexture(ctx,i)
    edge(ctx,path,17,'#4526110c',0,1.6)
    edge(ctx,path,10,'#42240722',1,1.6)
    edge(ctx,path,8,'#fff3cd73',-.7,-1.1)
    edge(ctx,path,6,'#6f4937a0',.9,1)
    edge(ctx,path,5,'#fff6d394',.35,.45)
    ctx.restore()
  }
  function joints(ctx,paths,w) {
    const steel = ctx.createLinearGradient(0,0,245,388)
    for (const [s,c] of [[0,'#2b221b'],[.14,'#83634b'],[.2,'#46362d'],
        [.41,'#1e1b19'],[.57,'#514234'],[.62,'#927559'],[.72,'#362921'],[1,'#1c1716']])
      steel.addColorStop(s,c)
    const metal = new Path2D()
    paths.forEach(p=>metal.addPath(p))
    edge(ctx,metal,w+.9,'#362a1a52',.5,1.5)
    edge(ctx,metal,w,'#1d1611')
    edge(ctx,metal,w*.75,steel,-.15,-.35)
    edge(ctx,metal,w*.24,'#fff3ba84',-.5,-.66)
    edge(ctx,metal,w*.16,'#0c0c0b91',.5,1)
  }
  function draw(ctx, colors) {
    paths.forEach((p,i) => pane(ctx,p,i,colors[i]))
    joints(ctx,paths,4.2)
    joints(ctx,[outer],7.4)
  }
  function sample(i) {
    const piece=canvas(126,126)
    const ctx=piece.getContext('2d')
    ctx.translate(-137,-167)
    ctx.fillStyle=palette[i][1]
    ctx.fillRect(137,167,126,126)
    paintTexture(ctx,i)
    return piece
  }
  return {draw,paths,outer,canvas,noise,random,sample}
})()
