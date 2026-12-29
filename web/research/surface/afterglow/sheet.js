// A single still image, including the legend. No measurement of the on-screen preview.
function makeSheet(colors) {
  const {panels,palette} = pattern
  const page = glass.canvas(1080,1540)
  const ctx = page.getContext('2d')
  const ink = '#192f29', rust = '#a3391b', paper = '#fffaf0'
  ctx.fillStyle = paper
  ctx.fillRect(0,0,page.width,page.height)
  const label = (text,x,y,size,fill=ink,weight=500,align='left',family='sans-serif') => {
    ctx.font = `${weight} ${size}px ${family}`
    ctx.fillStyle = fill
    ctx.textBaseline = 'middle'
    ctx.textAlign = align
    ctx.fillText(text,x,y)
  }
  function line(x,y,w) {
    ctx.fillStyle='#b4ae9e'
    ctx.fillRect(x,y,w,1.5)
  }
  label('볕그림   /   01',62,66,26,rust,700)
  label('노을 진 바다',58,126,54,ink,700,'left','serif')
  label('색 조합표',1018,66,29,ink,700,'right')
  label('20 × 23 cm     ·     12조각',1018,125,25,ink,500,'right')
  line(62,188,956)
  ctx.save()
  ctx.translate(210,232)
  ctx.scale(1.65,1.65)
  glass.draw(ctx,colors)
  ctx.restore()
  panels.forEach(({x,y},i) => {
    const cx = x*1.65+210, cy = y*1.65+232
    ctx.beginPath()
    ctx.arc(cx,cy,23,0,Math.PI*2)
    ctx.fillStyle=paper
    ctx.fill()
    ctx.lineWidth=2.5
    ctx.strokeStyle=ink
    ctx.stroke()
    label(i+1,cx,cy+.7,29,ink,700,'center')
  })
  panels.forEach(({name},i) => {
    const [dye,hex]=palette[colors[i]]
    const x=i<6?62:573, y=1074+i%6*68
    line(x,y-34,445)
    label(String(i+1).padStart(2,'0'),x,y,31,rust,700)
    label(name,x+60,y,36,ink,700)
    ctx.beginPath()
    ctx.arc(x+273,y,20,0,Math.PI*2)
    ctx.fillStyle=hex
    ctx.fill()
    ctx.lineWidth=1.6
    ctx.strokeStyle='#523d267d'
    ctx.stroke()
    label(dye,x+311,y,36)
  })
  line(62,1448,445)
  line(573,1448,445)
  label('빛의 방향과 유리의 결에 따라 보이는 색이 달라질 수 있어요.',62,1495,22,'#55594a')
  return page.toDataURL('image/png')
}
