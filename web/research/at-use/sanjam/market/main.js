'use strict'

const plates = {
  P7: {
    title: '저녁 숲',
    cue: '초승달과 소나무',
    palette: '남색 잉크 · 은빛 달',
    scene: '남색 산 아래 길게 누운 은빛 초승달과 소나무 세 그루',
    notes: {
      T4: '밝은 메밀 실을 따라 눈길을 내리면, 소나무 세 그루 곁에 은빛 초승달이 길게 누워 있어요.',
      T8: '짙은 오디 실과 남색 숲 사이로 은빛 초승달이 가늘게 빛나요. 소나무 세 그루가 달 아래 모여 있어요.'
    }
  },
  P9: {
    title: '저녁 숲',
    cue: '보름달과 새',
    palette: '남색 잉크 · 은빛 달',
    scene: '남색 밤하늘의 둥근 은빛 달 앞을 가로지르는 가지와 날아가는 새 한 마리',
    notes: {
      T4: '메밀 실처럼 환한 보름달 앞, 나뭇가지를 떠난 새 한 마리가 두 날개를 활짝 폈어요.',
      T8: '오디 실의 깊은 자줏빛이 남색 밤하늘과 이어져요. 가지 너머로 새 한 마리가 은빛 보름달을 가로질러요.'
    }
  },
  R2: {
    title: '갯가',
    cue: '노을과 갈대',
    palette: '적갈색 잉크 · 주홍 해',
    scene: '적갈색 갈대 사이로 보이는 주홍빛 해와 붉은 노을, 반짝이는 물비늘',
    notes: {
      T4: '메밀 실처럼 가느다란 갈대 사이로 주홍 해가 져요. 물 위에는 밝은 노을이 잔잔하게 번져요.',
      T8: '주홍빛 노을에 오디 실을 얹으면 해 질 무렵의 색이 한데 모여요. 갈대 너머 물비늘이 반짝여요.'
    }
  }
}
const ties = {
  T4: { name: '메밀', color: '밝은 베이지색', dyes: ['#887058','#b89c74','#efdcb5','#fff3d7'] },
  T8: { name: '오디', color: '어두운 자주색', dyes: ['#260f24','#532039','#873d59','#be788b'] }
}
const el = selector => document.querySelector(selector)
const scene = el('#scene')
const dialog = el('dialog')
const expanded = el('#expanded')
const pi = Math.PI
const tau = pi * 2
const { sin, cos, abs, min, max, floor } = Math
let seed
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
function rand(a,b) { return a + (b-a)*random() }
function choose(values) { return values[floor(random()*values.length)] }
function makeCanvas(w,h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
function stroke(c, points, color, width = 1) {
  c.beginPath()
  for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function shape(c, path, color) {
  c.fillStyle = color
  c.fill(new Path2D(path))
}
function oval(c, x,y,rx,ry,color,angle=0) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,tau)
  c.fillStyle=color
  c.fill()
}
function ramp(c, x,y,x2,y2,colors) {
  const g = c.createLinearGradient(x,y,x2,y2)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function grain(c, amount, chips=0) {
  const {width:w,height:h} = c.canvas
  const image=c.getImageData(0,0,w,h)
  const d=image.data
  for(let i=0;i<d.length;i+=4) {
    const delta=(random()+random()-1)*amount + (chips && random()<chips?rand(15,133):0)
    d[i]+=delta
    d[i+1]+=delta
    d[i+2]+=delta
  }
  c.putImageData(image,0,0)
}
function fibers(c,w,h,n,dark,light) {
  for(let i=0;i<n;i++){
    const x=rand(0,w), y=rand(0,h), a=rand(-pi,pi), len=rand(2,21)
    stroke(c,[x,y,x+cos(a)*len*.55,y+sin(a)*len*.5,x+cos(a+.08)*len,y+sin(a+.08)*len],
      random()<.5?dark:light,rand(.3,1.5))
  }
}

// A family of hand-cut hills. The engraved lines follow each undulating ridge.
function hill(c,y,amplitude,phase,color,cut,peak=0) {
  const edge=x=>y+amplitude*(sin(x*.012+phase)+.26*cos(x*.053-phase)+.11*sin(x*.097+1)
        +.048*sin(x*.24+phase)+.025*sin(x*.96)) - peak*max(0,1-abs(x-155)/180)
  const outline = new Path2D()
  outline.moveTo(-10,1300)
  for(let x=-10;x<=440;x+=2) outline.lineTo(x,edge(x)+rand(-2,2))
  outline.lineTo(440,1300)
  c.fillStyle=color
  c.fill(outline)
  for(let row=0;row<15;row++){
    for(let x=-10;x<430;){
      const end=x+rand(11,77)
      const line=[]
      const d=rand(0,4)+row*5
      for(let t=x;t<end;t+=4) line.push(t,edge(t)+3+d+rand(-.7,.7))
      stroke(c,line,cut,rand(.6,2.4))
      x=end+rand(3,19)
    }
  }
}
function stars(c) {
  for(let i=0;i<158;i++){
    const x=rand(15,405),y=rand(110,710),r=rand(.35,2.6)
    oval(c,x,y,r,r*rand(.7,1.5),choose(['#f9edcfb0','#ecead08c','#b5d2d278']))
  }
  for(const [x,y,size] of [[106,235,10],[294,173,6],[326,341,12],[48,318,5],[249,286,5]]){
    shape(c,`M${x} ${y-size}q0 ${size} ${size*.8} ${size}q-${size*.8} 0 -${size*.8} ${size}q0 -${size} -${size*.8} -${size}q${size*.8} 0 ${size*.8} -${size}`,'#fff0d2')
  }
}
function clouds(c,y,color) {
  for(let i=0;i<12;i++){
    const x=rand(-70,365), y0=y+rand(-80,80)
    for(let j=0;j<7;j++){
      const left=x+rand(-20,18), top=y0+4*j, len=rand(32,156)
      stroke(c,[left,top,left+len*.35,top+rand(-3,1),left+len*.69,top+1,left+len,top+rand(-2,2)],color,rand(.6,3))
    }
  }
}
function silver(c,crescent) {
  const g=ramp(c,110,377,320,594,['#fbf3dd','#cdd6d4','#f1eddc','#c7d6d9'])
  c.save()
  const moon=new Path2D()
  if(crescent) {
    moon.moveTo(76,445)
    moon.bezierCurveTo(131,536,291,543,347,438)
    moon.bezierCurveTo(319,615,99,613,76,445)
  } else moon.ellipse(207,505,133,133,0,0,tau)
  c.fillStyle=g
  c.fill(moon)
  c.clip(moon)
  for(let i=0;i<640;i++){
    const x=rand(60,345),y=rand(368,639)
    oval(c,x,y,rand(1,8),rand(.2,1.7),choose(['#4a717a27','#fff8e7aa']),-.13)
  }
  c.restore()
}
function pine(c,x,y,s,dir) {
  const shade='#0e2231'
  c.save()
  c.translate(x,y)
  c.scale(s*dir,s)
  shape(c,'M-19 425Q6 318 -12 226Q-19 203 -8 172Q8 129 -4 108L5 -4L4 92Q18 124 4 171Q-5 197 8 228Q17 344 12 425Z',shade)
  for(let i=0;i<6;i++){
    const u=rand(0,8)
    stroke(c,[u,rand(67,150),u-10,202,u,258,u-4,rand(320,411)],'#f2e9cb55',rand(.6,1.7))
  }
  function cluster(x,y,scale) {
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    for(let i=0;i<10;i++) {
      const a=rand(-24,25), b=abs(a)*.36+rand(-6,7), w=rand(13,23)
      oval(c,a,b,w,w*.42,shade,rand(-.18,.14))
      for(let j=0;j<19;j++) {
        const angle=rand(0,pi),len=rand(12,28)
        stroke(c,[a,b+7,a+cos(angle)*len,b-sin(angle)*len*.63],shade,rand(1,3))
      }
    }
    for(let i=0;i<23;i++){
      const a=rand(-33,33),b=rand(-7,3)+abs(a)*.25
      stroke(c,[a,b,a+rand(-6,6),b+rand(-9,-3)],'#d0dacc85',rand(.9,2.2))
    }
    c.restore()
  }
  for(const [sx,sy,tx,ty,r] of [[0,264,-77,219,1.12],[-3,230,63,193,1.08],[1,173,82,133,1.06],
    [-4,154,-61,122,.95],[0,100,50,72,.86],[0,75,-34,44,.81],[2,45,17,26,.67]]) {
    const k=ty+32
    stroke(c,[sx,sy,tx*.44,k-5,tx*.74,k,tx,ty],shade,6)
    stroke(c,[tx*.45,k-6,tx*.5,ty-16],shade,4)
    cluster(tx,ty,r)
    cluster(tx*.55,ty-13,r*.73)
  }
  cluster(1,1,.8)
  c.restore()
}
function branch(c) {
  const ink='#101e28'
  shape(c,'M421 721Q350 689 294 613L241 584L186 565Q153 531 109 527L-4 497L105 536L154 553L179 576L234 604L286 638Q320 713 421 773Z',ink)
  shape(c,'M328 661Q274 619 285 571L279 535L242 512L226 479L252 506L289 523L298 571Q314 608 361 649Z',ink)
  shape(c,'M217 593L173 594L117 626L85 619L119 619L166 583L205 579Z',ink)
  for(const [x,y,dx,dy] of [[392,682,-33,-105],[298,604,-52,-36],[286,551,28,-75],[276,528,-12,-45],
    [174,557,-49,-70],[143,544,-65,8],[93,526,-33,-88],[87,526,-62,28],[192,586,-38,68],[140,604,-42,2],
    [244,597,-31,-60],[345,683,-59,31],[327,662,15,-74],[265,622,-44,14],[120,618,-31,26],[91,524,6,-38]]) {
    stroke(c,[x,y,x+dx*.65-6,y+dy*.48,x+dx,y+dy],ink,rand(2.4,5.5))
    for(let i=0;i<5;i++){
      const t=rand(.46,1.02)
      c.save()
      c.translate(x+dx*t-2,y+dy*t)
      c.rotate(Math.atan2(dy,dx)+rand(-1.2,1.2))
      const r=rand(.6,1.2)
      c.scale(r,r)
      shape(c,'M0 0Q14 -16 37 -6Q21 7 0 0Z',ink)
      stroke(c,[1,0,19,-4,26,-4],'#e5dbb982',1)
      c.restore()
    }
  }
  for(let i=0;i<9;i++){
    const t=rand(-3,7)
    stroke(c,[303+t,641,334+t,678,390,720+t*2],'#d3c8b659',rand(.6,2.1))
  }
  // One bird, wings at different angles.
  shape(c,'M137 442Q150 431 164 432Q182 431 193 389Q200 403 190 424Q212 409 227 411L245 405L231 418L250 417L214 432L185 442Q205 457 223 499Q200 493 185 470Q169 451 153 446Z',ink)
  stroke(c,[180,447,203,480,214,490],'#dddbcc93',2)
}
function water(c,top,warm) {
  const dye=warm?['#eeaf75','#bc5e40','#78362d','#62312a']:['#91aab0','#4e737f','#244359','#192e40']
  c.fillStyle=ramp(c,0,top,0,1230,dye)
  c.fillRect(0,top,420,1250-top)
  for(let i=0;i<960;i++) {
    const x=rand(-20,411),y=rand(top,1240)
    const w=rand(4,64)
    const sun=abs(x-189)<rand(2,(y-top)*.32+40)
    const tone=sun ? choose(['#fff1c6cc','#faedcd99','#fce6bfaa'])
      : warm ? choose(['#7133289d','#ffdf9c88','#feb18157']):choose(['#13233899','#ebead875','#98b3b481'])
    stroke(c,[x,y,x+w*.5,y+rand(-2,2),x+w,y],tone,rand(.5,3.35))
  }
}
function reeds(c) {
  for(const [x,y,u,v] of [[-8,1227,137,653],[119,1240,49,494],[58,1254,156,768],[316,1255,377,452],[278,1264,320,579],
    [351,1233,219,864],[382,1213,298,691],[414,1194,368,566],[20,1236,52,816],[151,1270,89,751]]) {
    const ink=choose(['#49201b','#5b241d','#66251d'])
    const a=(u-x)*.001+rand(-.3,.3)
    const bend=rand(-48,48)
    const line=[]
    for(let i=0;i<35;i++) {
      const k=i/34
      line.push(x+(u-x)*k+sin(pi*k)*bend,y+(v-y)*k)
    }
    stroke(c,line,ink,rand(3,6))
    for(let i=0;i<5;i++) {
      const n=floor(rand(3,24))*2,b=line[n],d=line[n+1]
      const w=rand(36,125)*(i%2?1:-1),h=rand(51,196)
      shape(c,`M${b} ${d}q${w*.22} -${h*.88} ${w} -${h}q-${w*.51} 35 -${w} ${h+12}`,ink)
    }
    c.save()
    c.translate(u,v)
    c.rotate(a)
    for(let j=0;j<106;j++) {
      const f=rand(-84,4),dx=rand(-17,17)*(1+f/120)
      stroke(c,[0,f+10,dx,f-rand(5,29),dx*1.45,f-rand(36,55)],ink,rand(.9,3.1))
    }
    for(let j=0;j<24;j++) {
      const f=rand(-84,4)
      stroke(c,[0,f,rand(-9,9),f-rand(10,24)],'#efb47791',1.8)
    }
    c.restore()
  }
}
function paintPlate(code) {
  seed=code==='P7'?731:code==='P9'?924:315
  const paper=makeCanvas(840,2640)
  const c=paper.getContext('2d')
  c.scale(2,2)
  c.fillStyle=ramp(c,0,0,420,1320,['#f5edd9','#faf3e1','#f4ebd3','#ede1c8'])
  c.fillRect(0,0,420,1320)
  c.save()
  c.beginPath()
  for(let x=27;x<=393;x+=3)c.lineTo(x,122+rand(-1.5,2))
  for(let y=122;y<1219;y+=3)c.lineTo(393+rand(-1.6,1),y)
  for(let x=393;x>=27;x-=3)c.lineTo(x,1219+rand(-1,2))
  for(let y=1219;y>122;y-=3)c.lineTo(27+rand(-1,2),y)
  c.clip()
  const warm=code==='R2'
  c.fillStyle=ramp(c,0,110,0,790,warm?['#73271e','#ae4831','#dd7951','#f6c084','#f3d299']:['#0d2137','#163256','#284b68','#69899a','#c3cbbd'])
  c.fillRect(0,0,420,1320)
  if(warm) {
    clouds(c,257,'#f8af7090')
    oval(c,206,497,108,108,'#e53f1f')
    clouds(c,589,'#ffce8c99')
    hill(c,655,32,4,'#a94b32','#f1ae7075')
    hill(c,712,25,2,'#763125','#e2915788')
    water(c,735,true)
    for(let row=0;row<35;row++){
      const x=rand(162,206), y=745+row*12, width=rand(9,52)
      stroke(c,[x-width,y,x+2,y+rand(-3,2),x+width,y],choose(["#ffecb7","#efb77f","#ffcc93"]),rand(1,4))
    }
    reeds(c)
  } else {
    stars(c)
    clouds(c,315,'#a1b9c03d')
    if(code==='P7'){
      hill(c,393,22,3,'#588196','#ced6c1a1',74)
      hill(c,421,24,1,'#244764','#a3bcc974',23)
      c.fillStyle=ramp(c,0,449,0,832,['#244764','#668a9d','#dad4af'])
      c.fillRect(0,449,420,460)
      silver(c,true)
      clouds(c,633,'#d7dfd57a')
      hill(c,724,38,2,'#728f9a','#efdfbb80')
      hill(c,790,41,5,'#405f73','#d5ded875')
      water(c,855,false)
      pine(c,76,663,.80,-1)
      pine(c,333,685,.75,1)
      pine(c,227,606,1.04,1)
      hill(c,985,23,2,'#162d41','#aec3bf88')
      hill(c,1042,38,5,'#0f2537','#7f9aa898')
    } else {
      silver(c,false)
      clouds(c,731,'#e4e1d187')
      hill(c,787,55,1,'#7295a0','#cad0bead',82)
      hill(c,854,30,5,'#354f65','#f3dfb872')
      water(c,882,false)
      branch(c)
      hill(c,1155,62,5,'#11243a','#7b9dabca')
    }
  }
  // Uninked fibres and small broken cuts give the print its uneven edges.
  for(let i=0;i<4700;i++){
    const x=rand(18,401),y=rand(113,1228)
    oval(c,x,y,rand(.35,2.55),rand(.19,1.24),choose(['#feeac582','#faeed535','#f8ecd752','#fff5dfac','#322d2940']),rand(-.33,.15))
  }
  for(let i=0;i<1100;i++){
    const x=random()<.5?rand(26,31):rand(389,395)
    oval(c,x,rand(122,1220),rand(1,6),rand(.3,2.4),'#eedbc3ae')
  }
  c.restore()
  // A small vermilion mountain seal, below the block.
  c.save()
  c.translate(340,1237)
  c.rotate(.035)
  shape(c,'M1 2L49 0L50 51L0 49Z','#b8482d')
  shape(c,'M6 8H44V43H6ZM9 11V39H41V11ZM13 22H17V32H22V14H27V32H33V20H37V36H13Z','#f4e5cb')
  c.restore()
  fibers(c,420,1320,3900,'#5f492a2a','#fff2d339')
  grain(c,44,.029)
  c.globalCompositeOperation='destination-out'
  oval(c,210,65,16,16,'#000')
  c.globalCompositeOperation='source-over'
  c.beginPath()
  c.arc(210,65,16,0,tau)
  c.strokeStyle='#ad9674'
  c.lineWidth=2
  c.stroke()
  return paper
}

// The still life is drawn in the same units as the print (ten per millimetre).
function book(c,w) {
  c.save()
  c.translate(w*.132,956)
  c.rotate(-.33)
  c.shadowColor='#42291d77'
  c.shadowBlur=24
  c.shadowOffsetX=17
  c.shadowOffsetY=23
  c.fillStyle='#444e51'
  c.fillRect(-1120,0,1120,1600)
  c.shadowColor='transparent'
  c.fillStyle=ramp(c,-58,0,-2,0,['#937658','#fff1d5','#dbc6a4'])
  c.fillRect(-72,8,67,1580)
  for(let i=0;i<72;i++) {
    const x=rand(-69,-5)
    stroke(c,[x,rand(5,30),x+rand(-1,1),745,x,1370],choose(['#7b523b56','#fff9df77']),rand(.4,1.8))
  }
  c.translate(-51,-16)
  c.shadowColor='#452b208c'
  c.shadowBlur=8
  c.shadowOffsetX=5
  c.shadowOffsetY=7
  c.fillStyle=ramp(c,0,0,-360,972,['#4c6069','#253944','#172e3d'])
  c.fillRect(-1120,0,1120,1620)
  c.shadowColor='transparent'
  for(let j=0;j<1200;j+=3.8) {
    stroke(c,[0,j,-980,j],'#1215114d',1.4)
    stroke(c,[-j,0,-j,1170],'#bac2b33c',1.55)
  }
  for(const d of [25,36,39]){
    stroke(c,[-920,d,-d,d,-d,1270],'#bdad83bb',2.4)
  }
  c.restore()
}
function ginkgo(c,x,y,s,angle,colors) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(s,s)
  const contour = new Path2D('M0 0')
  const veins=[]
  for(let i=0;i<=202;i++){
    const a=i/202*2.85-1.43
    const len=294-abs(a)*47 + sin(19*a)*6+sin(43*a+1)*5+rand(-5,5)-
      max(0,1-abs(a-.12)*6)*99 - max(0,1-abs(a+.87)*21)*45 - max(0,1-abs(a-.99)*29)*39
    const u=sin(a)*len, v=-cos(a)*len
    contour.lineTo(u,v)
    veins.push([u,v])
  }
  contour.closePath()
  c.shadowColor='#63411e77'
  c.shadowBlur=16
  c.shadowOffsetX=11
  c.shadowOffsetY=17
  c.beginPath()
  c.moveTo(0,0)
  c.quadraticCurveTo(-35,95,27,242)
  c.lineWidth=6
  c.strokeStyle='#84592c'
  c.stroke()
  c.fillStyle=ramp(c,0,0,0,-290,colors)
  c.fill(contour)
  c.shadowColor='transparent'
  c.beginPath()
  c.moveTo(-2,0)
  c.quadraticCurveTo(-37,95,25,242)
  c.lineWidth=3
  c.strokeStyle='#dfb95c'
  c.stroke()
  c.clip(contour)
  for(const [u,v] of veins) {
    c.beginPath()
    c.moveTo(0,0)
    c.quadraticCurveTo(u*.18,v*.59,u,v)
    c.lineWidth=rand(.6,3.3)
    c.strokeStyle=choose(['#9444206b','#ffef8d69','#ffe3a562','#7a391d4d'])
    c.stroke()
    if(random()<.18){
      oval(c,u*.89,v*.91,rand(1,6),rand(.7,4),'#74391e73')
    }
  }
  const fold=ramp(c,-200,0,200,0,['#81381970','#ffe47d28','#6d300e65','#fff4ac4a','#7e492077'])
  c.fillStyle=fold
  c.fillRect(-340,-380,680,430)
  c.restore()
}
function bough(c,w,h) {
  const mask=makeCanvas(c.canvas.width,c.canvas.height)
  const m=mask.getContext('2d')
  m.scale(mask.width/w,mask.height/h)
  m.fillStyle='#593f25'
  m.translate(w*.065,h*.095)
  m.rotate(-.42)
  for(const [x,y,a,s] of [[128,5,.4,.79],[364,-49,.03,.9],[130,202,.75,1.17],[48,370,1.3,1.2],
    [-94,-160,1.17,1.57],[341,-137,.44,.7],[24,135,-.03,1]]) {
    m.save()
    m.translate(x,y)
    m.rotate(a)
    m.scale(s,s)
    shape(m,'M-520 -23Q-250 -106 26 -50Q178 -38 340 76Q171 58 4 55Q-122 56 -520 -23','#573e26')
    m.restore()
  }
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.filter='blur('+Math.round(mask.height*.024)+'px)'
  c.globalAlpha=.18
  c.drawImage(mask,0,0)
  c.restore()
}
function backdrop(width,height,detail) {
  const sheet=makeCanvas(width,height)
  const c=sheet.getContext('2d')
  const h=detail?1620:1710, w=h*width/height
  c.scale(height/h,height/h)
  c.fillStyle=ramp(c,0,0,w,h,['#c8b79c','#e6d7be','#e8ddc8','#deceb5','#cab998'])
  c.fillRect(0,0,w,h)
  for(let i=0;i<520;i++){
    const x=rand(0,w),y=rand(0,h),r=rand(40,175)
    const gradient=c.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,random()>.53?'#78451c16':'#fffbe82b')
    gradient.addColorStop(1,'#fffeec00')
    c.fillStyle=gradient
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  for(let i=0;i<20000;i++){
    const x=rand(0,w),y=rand(0,h),length=rand(4,175)
    const pts=i%2?[x,y,x+length,y+rand(-1,2)]:[x,y,x+rand(-2,1),y+length]
    stroke(c,pts,choose(['#43290015','#fff9e334']),rand(.5,2.3))
  }
  fibers(c,w,h,17580,'#5b3b1936','#fffbe860')
  if(!detail) {
    bough(c,w,h)
    book(c,w)
    const size=min(1.04,w/1460)
    const lift=w>h?92:0
    ginkgo(c,w*.851,1308-lift,size*.86,-.86,['#a1601a','#bc671b','#d3822f','#8f4a19'])
    ginkgo(c,w*.862,1234-lift,size,.34,['#9b651c','#e6ac28','#f6c443','#ca7515'])
  }
  grain(c,35)
  return sheet
}

// Sample cubic curves by arc length to wrap fibres around the cord.
function cord(c,dyes,route,radius) {
  const knots=[route.slice(0,2)]
  for(let i=2;i<route.length;i+=6){
    const [x,y]=knots[knots.length-1]
    const [x1,y1,x2,y2,x3,y3]=route.slice(i,i+6)
    const steps=100
    for(let j=1;j<=steps;j++){
      const t=j/steps, u=1-t, a=u*u*u,b=3*u*u*t,d=3*u*t*t,e=t*t*t
      knots.push([x*a+x1*b+x2*d+x3*e,y*a+y1*b+y2*d+y3*e])
    }
  }
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  c.shadowColor='#3f211b73'
  c.shadowBlur=radius*.65
  c.shadowOffsetX=radius*.4
  c.shadowOffsetY=radius*.76
  stroke(c,knots.flat(),dyes[0],radius*2)
  c.shadowColor='transparent'
  stroke(c,knots.flat(),dyes[1],radius*1.91)
  const bands=[[-.8,2,.21],[-.35,2,.8],[-.54,3,.35],[.2,2,.35],[.74,0,.2]]
  for (const [distance,ink,wide] of bands) {
    const points=[]
    for(let i=1;i<knots.length;i++){
      const [x,y]=knots[i],dx=x-knots[i-1][0],dy=y-knots[i-1][1]
      const a=Math.atan2(dy,dx)
      points.push(x-sin(a)*distance*radius,y+cos(a)*distance*radius)
    }
    stroke(c,points,dyes[ink],radius*wide)
  }
  let carry=0
  for(let i=1;i<knots.length;i++){
    const [x,y]=knots[i-1],dx=knots[i][0]-x,dy=knots[i][1]-y
    const len=Math.hypot(dx,dy)
    if(!len)continue
    while(carry<len){
      c.save()
      c.translate(x+dx*carry/len,y+dy*carry/len)
      c.rotate(Math.atan2(dy,dx))
      c.scale(radius,radius)
      stroke(c,[-.32,-.91,.11,-.22,.32,.18,.37,.83],dyes[0]+'ac',.16)
      stroke(c,[-.53,-.85,-.22,-.34,.06,.22],dyes[3]+'a4',.22)
      stroke(c,[-.36,-1.02,.03,-.75,.4,.06],dyes[3]+'8b',.069)
      if(random()<.18)stroke(c,[0,0,rand(.2,1),rand(-1.59,1.75)],dyes[1]+'aa',.062)
      c.restore()
      carry+=radius*.61
    }
    carry-=len
  }
  c.restore()
}
function drape(c,dyes,spread) {
  seed=2404
  const arc=x=>264+(x-264)*spread
  const ends=[[arc(654),264],[arc(698),207]]
  for(let i=0;i<2;i++) {
    const [x,y]=ends[i]
    for(let j=0;j<31;j++) {
      const dx=rand(16,78)
      stroke(c,[x-8+rand(-6,6),y-6,x+dx*.27,y+rand(3,15),x+dx*.73,y+rand(16,36),
        x+dx,y+rand(33,60)],choose(dyes),rand(.8,3.8))
    }
    const path=i===0?[198,58,185,-148,arc(317),-236,arc(445),-121,arc(558),-20,arc(487),161,x,y]
      :[218,60,213,-154,arc(344),-210,arc(460),-140,arc(599),-59,arc(560),147,x,y]
    cord(c,dyes,path,13)
    for(let j=0;j<4;j++) stroke(c,[x-20+j*4,y+1+j*3,x-7+j*4,y-19+j*3],dyes[j%2+1],5)
  }
  cord(c,dyes,[199,58,187,41,174,16,184,-14,195,-25,233,-24,243,-17,252,-9,239,38,219,56],9)
  cord(c,dyes,[184,-18,194,-10,233,-4,240,-13],9)
  cord(c,dyes,[184,-30,199,-25,233,-22,241,-27],9)
}
function threadSample(canvas,tie) {
  canvas.width=canvas.height=130
  const c=canvas.getContext('2d')
  c.fillStyle=tie.dyes[1]
  c.fillRect(0,0,130,130)
  c.translate(65,65)
  c.rotate(-.61)
  for(let i=-80;i<=80;i+=20)cord(c,tie.dyes,[-100,i,-50,i-8,53,i+8,103,i],11)
}
const stageCache = new WeakMap()
function showProduct(canvas,plate,tie) {
  const detail=canvas===expanded
  const bounds=canvas.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return
  const scale=min(max(2,devicePixelRatio),2200/max(bounds.width,bounds.height))
  const width=Math.round(bounds.width*scale),height=Math.round(bounds.height*scale)
  let bg=stageCache.get(canvas)
  if(!bg || bg.width!==width || bg.height!==height) {
    seed=834201
    bg=backdrop(width,height,detail)
    stageCache.set(canvas,bg)
  }
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext('2d')
  c.drawImage(bg,0,0)
  const h=detail?1620:bounds.width>bounds.height?1645:1710
  const ratio=min(height/h,width/(detail?715:865))
  c.scale(ratio,ratio)
  c.translate((width/ratio)/2-(detail?54:42),(height/ratio)/2+(detail?107:81))
  if(!detail)c.rotate(-.139)
  c.translate(-210,-660)
  c.shadowColor='#4030235e'
  c.shadowOffsetX=13*ratio
  c.shadowOffsetY=20*ratio
  c.shadowBlur=28*ratio
  c.drawImage(plate.image,0,0,420,1320)
  c.shadowColor='#321d128f'
  c.shadowOffsetX=3*ratio
  c.shadowOffsetY=5*ratio
  c.shadowBlur=6*ratio
  c.drawImage(plate.image,0,0,420,1320)
  c.shadowColor='transparent'
  const spread=min(1,(width/ratio/2-(detail?110:85))/434)
  drape(c,tie.dyes,spread)
  canvas.setAttribute('aria-label','한지 책갈피. '+plate.scene+'. '+tie.color+' '+tie.name+' 실.')
}

function option(group,code,title,extra,checked) {
  const label=document.createElement('label')
  label.innerHTML=`<input type="radio" name="${group}" value="${code}" ${checked?'checked':''}>
    <span class="face">
      <canvas aria-hidden="true"></canvas>
      <span><strong>${title}</strong> <small>${code}</small></span>
      ${extra?'<em>'+extra+'</em>':''}
    </span>`
  const color=extra?plates[code].palette:ties[code].color
  label.querySelector('input').setAttribute('aria-label',[title,code,extra,color].filter(Boolean).join(' '))
  el('.'+group).append(label)
  return label.querySelector('canvas')
}
for(const [code,plate] of Object.entries(plates)) {
  plate.image=paintPlate(code)
  const thumb=option('prints',code,plate.title,plate.cue,code==='P7')
  thumb.width=570
  thumb.height=444
  const top={ P7:410,P9:351,R2:369 }[code]
  thumb.getContext('2d').drawImage(plate.image,60,top*2,720,562,0,0,570,444)
}
for(const [code,tie] of Object.entries(ties)){
  const sample=option('threads',code,tie.name,'',code==='T4')
  threadSample(sample,tie)
}
function selected(){
  const p=el('.prints input:checked').value
  const t=el('.threads input:checked').value
  return {p,t,plate:plates[p],tie:ties[t]}
}
let messageTimeout
function change(){
  const {p,t,plate,tie}=selected()
  el('.status').textContent=''
  el('#palette').textContent=plate.palette
  el('#shade').textContent=tie.color
  el('#choice').textContent=plate.cue+' · '+tie.name+' 실'
  el('#codes').textContent=p+' + '+t
  el('#expanded-name').textContent=plate.title+' · '+plate.cue+' × '+tie.name
  el('#description').textContent=plate.notes[t]
  showProduct(scene,plate,tie)
  if(dialog.open)showProduct(expanded,plate,tie)
}
el('.picker').addEventListener('change',change)
window.addEventListener('pageshow',event=>{ if(event.persisted)change() })
el('.enlarge').addEventListener('click',()=>{
  dialog.showModal()
  const {plate,tie}=selected()
  showProduct(expanded,plate,tie)
})
el('.close').addEventListener('click',()=>dialog.close())
dialog.addEventListener('click',event=>{
  if(event.target===dialog)dialog.close()
})
el('#record').addEventListener('click',()=>{
  const {p,t,plate,tie}=selected()
  const content=[
    '산잠 판화 공방  ·  가을 야시장',
    '한지 책갈피  |  '+p+' + '+t,
    '',
    plate.title+' — '+plate.cue,
    plate.notes[t],
    '',
    '부스에서 보여 줄 조합',
    '판화  '+p+'  '+plate.title+' ('+plate.cue+')',
    '그림  '+plate.scene,
    '색    '+plate.palette,
    '실    '+t+'  '+tie.name+' ('+tie.color+')',
    '크기  42 × 132 mm',
    '가격  한 장 3,500원',
    '',
    '포장과 결제는 야시장 부스에서만 가능해요.',
    ''
  ].join('\r\n')
  const file=new Blob(['\uFEFF',content],{type:'text/plain;charset=utf-8'})
  const url=URL.createObjectURL(file)
  const a=document.createElement('a')
  a.href=url
  a.download=`산잠_한지책갈피_${p}_${t}_${plate.cue.replaceAll(' ','')}_${tie.name}.txt`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
  clearTimeout(messageTimeout)
  el('.status').textContent=p+' + '+t+' 조합의 TXT 다운로드를 요청했어요.'
  messageTimeout=setTimeout(()=>{el('.status').textContent=''},1850)
})
const watch=new ResizeObserver(entries=>{
  const {plate,tie}=selected()
  for(const entry of entries)showProduct(entry.target,plate,tie)
})
watch.observe(scene)
watch.observe(expanded)
change()
