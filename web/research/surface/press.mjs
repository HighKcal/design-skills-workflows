import {mkdtemp, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {withBrowser, outputFolder} from '../browser.mjs'

// Original two-block illustration. All coordinates are hand drawn in 1200 × 960 units.
function inkStudy({next=false,quality=.77}={}) {
  const scale = 2, width = 1200 * scale, height = 960 * scale
  let seed = 0x18372
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const between = (low, high) => low + rnd() * (high - low)
  function newBlock() {
    const board = document.createElement('canvas')
    board.width = width
    board.height = height
    const tool = board.getContext('2d', { willReadFrequently: true })
    tool.scale(scale, scale)
    tool.lineJoin = 'round'
    tool.lineCap = 'round'
    return tool
  }
  const red = newBlock(), blue = newBlock()
  let b = red
  function move(x, y, work, r = 0) {
    b.save()
    b.translate(x, y)
    b.rotate(r)
    work()
    b.restore()
  }
  function inside(path, work) {
    b.save()
    b.clip(new Path2D(path))
    work()
    b.restore()
  }
  function mode(cut) {
    b.globalCompositeOperation = cut ? 'destination-out' : 'source-over'
  }
  function shape(path, cut = false) {
    mode(cut)
    b.fill(new Path2D(path))
  }
  function oval(x, y, rx, ry, cut=false, angle=0) {
    mode(cut)
    b.beginPath()
    b.ellipse(x, y, rx, ry, angle, 0, Math.PI*2)
    b.fill()
  }
  function line(path, thickness, cut = false) {
    mode(cut)
    b.lineWidth = thickness
    b.stroke(new Path2D(path))
  }
  function blade(x, y, dx, dy, w, bow=0, cut=true) {
    const px = -dy / Math.hypot(dx,dy), py = dx / Math.hypot(dx,dy)
    const dot = (s,d) => (x + dx*s + px*d)+' '+(y + dy*s + py*d)
    shape('M'+dot(0,0)+'Q'+dot(.48,bow+w*.75)+' '+dot(1,0)+'Q'+dot(.29,bow-w*1.26)+' '+dot(0,0), cut)
  }
  const body = 'M592 477C544 491 498 521 473 579C406 553 380 475 335 417L262 424C330 513 327 659 464 687C481 753 527 783 578 794C682 817 854 812 947 786C1014 766 1056 704 1040 631C1020 539 961 491 914 476Z'
  const lid = 'M559 484Q571 461 611 456C661 402 818 396 890 453Q925 453 939 480C895 522 622 528 559 484Z'
  // Compare one later impression. Move the whole warm block, keeping the key block still.
  if(next)red.translate(23,-2)
  // The vermilion plate. White knife marks are knocked out of this block alone.
  oval(367,241,150,150)
  inside('M217 241a150 150 0 1 0 300 0a150 150 0 1 0 -300 0', () => {
    for(let j=0; j<36; j++) blade(between(185,519),between(85,426),between(5,90),between(-2,2),between(.5,2.4),between(-2,2))
    blade(185,213,141,-5,7,2)
    blade(425,304,118,-4,5,1)
    blade(456,312,98,0,3,1)
  })
  for (const [x,y,len,w] of [
    [102,191,147,3],[77,196,104,1.2],[138,200,73,2.2],[480,137,140,3],[546,142,102,1.6],
    [434,290,153,2.8],[525,294,89,1.6],[125,323,97,3.2],[108,325,83,1.7],[94,329,75,1.4],
    [867,160,115,2],[850,165,213,3.2],[959,171,95,2],[1063,174,39,1.5],[899,149,82,1.2]
  ]) blade(x,y,len,-2,w,1,false)
  move(-23, 2, () => {
    shape(body)
    shape(lid)
    // Enamel catches the last light, with paper shining through the gouges.
    shape('M523 616C525 578 551 553 589 539C564 557 534 613 536 643Q530 636 523 616Z',true)
    blade(549,563,-27,73,3,14)
    blade(558,583,-13,31,2.2,4)
    blade(544,598,-6,20,3,1)
    blade(522,653,10,28,4,1)
    blade(531,662,4,6,3,0)
    oval(574,563,5,12,true,.42)
    blade(588,548,-6,14,3,1)
    shape('M305 444Q328 463 355 520C340 506 317 461 305 444Z',true)
    blade(361,526,26,32,4,0)
    blade(338,481,27,40,2.5,-5)
    blade(563,700,100,48,4,24)
    blade(603,734,53,16,1.8,3)
    blade(634,447,73,-18,5,-5)
    inside(body, () => {
      for(let j=0; j<86; j++) {
        const x = between(467,1049), y = between(486,806)
        blade(x,y,between(1,20),between(-4,5),between(.35,1.6),1)
      }
    })
  })
  // Small windows glow through the blue plate.
  for(const [x,y,w,h] of [[109,536,74,84],[187,548,71,66],[1043,534,44,64]]) {
    shape('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')
  }
  b = blue
  b.save()
  b.clip(new Path2D('M61 41H1138V843H64Z'))
  // Street. The small irregular faces are cut as connected silhouettes.
  shape('M57 441L136 437L141 403L185 398L184 438L235 428L238 381L272 381L277 372L344 373L345 408L419 413L415 359L450 361L451 349L495 348L499 385L566 387L567 421L580 423L580 380L656 380L661 414L691 412L694 401L764 399L774 422L995 421L1012 390L1061 380L1060 339L1111 336L1111 327L1151 328L1160 795L54 795Z')
  for(const [x,y,n] of [[254,393,4],[435,376,3],[579,398,4],[1084,356,4]]) {
    for(let i=0;i<n;i++) {
      if(rnd()>.15) blade(x+i*16,y,1,between(12,21),between(5,10),1)
      if(rnd()>.55) blade(x+i*16,y+23,1,between(9,14),between(5,8),1)
    }
    blade(x-25,y-10,n*17+24,-1,1.8,1)
  }
  line('M459 354l-2 -53m-18 13l44 -3m-39 -6l1 20m16 -21l1 26m12 -28l2 14',3)
  line('M1080 344l-5 -56m-25 7l44 -4m-36 -6l2 22m18 -25l2 19m9 -21l2 15',3)
  // A sloping tiled roof, each ridge with two carved edges.
  function roof(x,y,w,n) {
    move(x,y,()=>{
      const roofBody='M0 0Q'+w*.45+' -9 '+w+' 7L'+(w+54)+' 118Q'+(w*.55)+' 96 -63 113Z'
      line(roofBody,16,true)
      shape(roofBody)
      for(let i=0;i<n;i++) {
        const u=i/n
        const sx=w*u, dx=-62+(w+115)*u-sx
        blade(sx,6,dx,94,between(3,8),between(-3,3))
        blade(sx+6,15,dx*.7,71,between(1,2.5),1)
        if(i%3!==0) blade(sx+9,16,dx*.31,between(14,29),2,1)
        blade(sx+dx+7,104,11,between(1,3),3,-8)
      }
      blade(-11,30,w+19,4,2,-12)
      blade(-36,72,w+65,2,3,-8)
      blade(-49,96,w+97,-1,2,-6)
      blade(-26,123,w+38,3,5,-4)
      blade(-43,132,w+82,0,2,0)
    },-.045)
  }
  roof(329,418,242,14)
  roof(942,433,260,14)
  roof(73,400,193,10)
  // The eave stops just before the small upstairs window.
  shape('M1035 521L1105 517L1110 598L1037 603Z')
  for(const [x,y,w,h,n=3] of [[132,539,51,78],[210,551,48,63],[1067,538,24,54,2],[287,564,84,68]]) {
    for(let i=0;i<n;i++) {
      for(let j=0;j<2;j++) {
        let left=x+i*w/n, top=y+j*h/2
        shape('M'+left+' '+top+'l'+(w/n-5)+' -2l1 '+(h/2-3)+'l-'+(w/n-5)+' 1Z',true)
      }
    }
    blade(x-9,y+h+4,w+14,0,3,1)
  }
  roof(75,635,252,11)
  for(let i=0; i<130; i++) {
    blade(between(68,1140),between(565,793),between(-2,3),between(7,39),between(.45,2.6),1)
  }
  // Utility lines and their shadows on a pole. The largest curve crosses the sun.
  shape('M167 667L201 149L221 147L201 672Z')
  line('M147 187L274 190M171 224L249 230M188 194L211 226L238 193',9)
  for(let [x,y] of [[155,185],[179,184],[247,186],[266,186],[184,223],[239,226]]) {
    line('M'+x+' '+y+'v-18',5)
    oval(x,y-14,6,6)
    blade(x-4,y-15,5,0,2)
  }
  blade(207,159,-15,243,3,1)
  blade(202,243,-8,177,2,1)
  blade(217,270,-6,120,2,1)
  blade(153,185,113,4,2)
  for(const [d,w] of [
    ['M53 110Q110 158 154 170Q465 287 1161 35',3.2],
    ['M33 100Q121 163 178 171Q495 302 1161 55',2.5],
    ['M48 170Q117 207 184 210Q471 255 820 74',2],
    ['M44 252Q177 245 242 215Q612 207 1153 84',2.7],
    ['M49 184Q168 211 245 174Q462 109 545 39',2.2],
    ['M46 272Q153 251 186 211Q261 169 304 405',2.5],
    ['M248 176Q433 165 623 46',1.7],
    ['M50 225Q166 225 246 176Q251 340 226 434',2],
  ]) line(d,w)
  // Three swifts circle beyond the handle.
  for(const [x,y,r] of [[983,247,-.23],[1041,216,.078],[1016,266,.13]]) {
    move(x,y,()=>shape('M-25 -9Q-9 -9 2 2Q10 -8 25 -7Q14 -4 3 10Q-7 -4 -25 -9Z'),r)
  }
  b.restore()
  // Sill and jambs.
  shape('M39 38L90 43L102 759L1099 762L1107 50L1154 41L1163 914L43 921Z')
  shape('M46 724L103 784L1108 780L1154 712L1159 922L47 919Z')
  for(let i=0;i<100;i++) {
    let x=rnd()>.5 ? between(50,99) : between(1108,1150)
    let y=between(42,766)
    blade(x,y,between(-2,3),between(7,175),between(.5,2.8),between(-2,3))
  }
  blade(89,127,8,611,5,0)
  blade(1116,93,-6,637,4,2)
  blade(44,791,486,-10,10,-6)
  blade(64,802,358,-9,3,4)
  blade(924,785,208,2,6,2)
  blade(1047,771,45,1,4,0)
  for(let i=0;i<178;i++) {
    const x=between(24,1153)
    blade(x,between(792,925),between(9,218),between(-4,1),between(.6,3),between(-3,5))
  }
  blade(62,858,1068,6,12,6)
  blade(35,850,1110,6,5,5)
  blade(52,865,890,2,3,2)
  blade(102,902,398,0,3,6)
  blade(331,907,285,-1,2,1)
  oval(184,829,35,8,true)
  oval(189,828,33,6)
  blade(158,830,65,-3,4,3)
  // Reserve the kettle on the indigo block, then print the line just outside the red.
  line(body,21,true)
  shape(body,true)
  shape(lid,true)
  // Bail, sockets and wooden grip.
  shape('M516 535C490 398 542 226 706 199C893 168 1009 335 976 529L947 526C964 360 861 204 708 232C567 257 534 393 551 537Z')
  shape('M546 292C597 191 730 149 837 193Q869 207 879 227L847 270C756 218 648 246 596 325Q570 334 546 292Z')
  shape('M570 279C630 199 733 174 814 203Q658 182 570 279Z',true)
  blade(552,298,28,18,3,3)
  blade(565,291,24,22,6,2)
  blade(581,299,14,15,3,2)
  blade(592,294,126,-65,4,-29)
  blade(758,222,87,20,4,-5)
  blade(641,248,115,-21,2,-17)
  blade(867,220,-32,34,5,1)
  blade(861,216,-24,27,2,1)
  blade(899,294,55,147,6,-21)
  blade(558,318,-27,129,4,8)
  blade(527,425,6,71,3,2)
  blade(955,437,1,66,3,4)
  // The key white hairline on the right follows the whole belly into its foot.
  line(body,12)
  shape('M576 791C636 822 895 824 959 780L949 810C852 843 635 843 579 817Z')
  blade(586,805,301,11,5,15)
  shape('M971 518C1045 599 1033 722 958 762Q981 744 996 697Q987 720 966 727Q991 682 987 632Q973 542 922 513Z')
  // Pull the blue shadow in from the edge so that clean paper remains.
  inside(body, () => shape('M930 506C983 535 1014 600 1016 655C1015 715 977 765 912 778L1015 813L1064 697L1041 563Z',true))
  line('M933 484C974 503 1020 546 1040 631C1055 705 1014 766 947 786Q923 795 880 799',12)
  shape('M947 533C996 586 1011 687 966 725C991 675 975 593 947 533Z')
  for(let i=0;i<19;i++) {
    blade(909+i*4,552+i*5,between(15,24),between(14,29),between(1.1,3.4),-3,false)
  }
  shape('M538 719C633 782 887 789 976 715C926 786 762 812 608 769Q553 748 538 719Z')
  blade(573,744,211,44,3,26)
  blade(728,777,198,-31,5,15)
  for(let i=0;i<18;i++) {
    blade(846+i*6,764-i*2,between(11,26),between(-22,-8),between(1.7,5),0,false)
  }
  // Spout opening and undercut.
  shape('M255 426Q276 390 341 413Q358 418 331 432Q276 448 255 426Z')
  blade(268,424,57,-9,6,-6)
  shape('M316 495C366 583 404 632 466 638L467 677C397 664 352 594 316 495Z')
  blade(346,557,113,108,4,44)
  blade(399,609,53,29,2,6)
  blade(476,581,-10,99,11,8,false)
  blade(487,566,-2,113,6,18,false)
  // Lid and knob.
  line(lid,9)
  shape('M560 482C635 519 872 514 937 480L926 498C846 547 610 523 560 497Z')
  blade(588,499,235,19,3,20)
  shape('M571 471Q663 442 907 461Q828 466 738 464Q651 462 571 478Z')
  blade(618,472,181,-3,3,-7,false)
  oval(741,403,44,17)
  shape('M720 407L763 406L777 433Q743 444 706 430Z')
  blade(706,402,46,-8,6,-6)
  blade(730,418,18,1,3,1)
  for(const [x,y,r] of [[535,525,.22],[955,521,-.23]]) move(x,y,()=>{
    shape('M-22 -39Q-1 -49 19 -40L25 0C29 29 -19 36 -24 4Z')
    oval(1,1,14,14,true)
    oval(3,4,10,10)
    blade(-6,-3,5,-6,4)
    blade(-12,-35,2,17,3)
  },r)
  // Texture is synthesized at print size, with the fibre shared between impressions.
  const n1 = red.getImageData(0,0,width,height).data
  const n2 = blue.getImageData(0,0,width,height).data
  const total = width * height
  const paper = new Uint8ClampedArray(total)
  const strength = new Uint8ClampedArray(total)
  const supply = Float32Array.from({length: 257*257}, () => rnd()-.5)
  function noise(x,y) {
    const xx = Math.floor(x), yy = Math.floor(y)
    const u = x - xx, v = y - yy
    const a = (xx&255) + (yy&255)*257
    return (supply[a]*(1-u)+supply[a+1]*u)*(1-v) + (supply[a+257]*(1-u)+supply[a+258]*u)*v
  }
  const warm = new Uint8ClampedArray(total), cool = new Uint8ClampedArray(total)
  for(let y=0, i=0;y<height;y++) {
    for(let x=0;x<width;x++,i++) {
      const fine = noise(x/2.1,y/2.1), cloud = noise(x/42,y/57)
      const fibre = noise(x/13,y/2.7)
      const speck = rnd()
      paper[i] = 244 + 9*cloud + 13*fine + 10*fibre + 14*(rnd()-.5)
      strength[i] = 251 + 27*cloud + 24*fine + 15*fibre + 24*(rnd()-.5)
        - (speck>.992 ? between(35,146) : 0) - (fine>.33 && fibre>.1 ? between(23,109) : 0)
      const dx = Math.round(2.3*noise(x/3,y/3) + 2.5*cloud + (rnd()-.5)*1.7)
      const dy = Math.round(2.3*fine + 3*noise(x/23,y/15) + (rnd()-.5)*1.8)
      const j=(i+dx+dy*width)*4+3
      warm[i] = n1[j]
      cool[i] = n2[j]
    }
  }
  function print(hasRed,hasBlue) {
    const ctx=newBlock()
    const raster=ctx.createImageData(width,height)
    const a=raster.data
    for(let i=0,j=0;i<total;i++,j+=4) {
      const t = paper[i], s = strength[i]
      const r = hasRed ? warm[i]*s/65025 : 0, d = hasBlue ? cool[i]*s/65025 : 0
      a[j]   = (t+5)*(1-.055*r)*(1-.924*d)
      a[j+1] = (t-6)*(1-.69*r)*(1-.826*d)
      a[j+2] = (t-25)*(1-.84*r)*(1-.696*d)
      a[j+3] = 255
    }
    ctx.putImageData(raster,0,0)
    return ctx.canvas.toDataURL('image/webp',quality).split(',')[1]
  }
  if(next)return {pair:print(true,true)}
  return { pair: print(true,true), red: print(true,false), blue: print(false,true) }
}

// Reprint in a private folder. The reading site works offline without a renderer.
const out = await mkdtemp(join(await outputFolder('work'), 'press-'))
console.log(out)
await withBrowser('chromium', async browser => {
  const page = await browser.newPage({offline:true})
  const first = await page.evaluate(inkStudy)
  const later = await page.evaluate(inkStudy, {next:true})
  for (const [name, data] of Object.entries({...first, even:later.pair})) {
    const file = name + '.webp'
    const bytes = Buffer.from(data, 'base64')
    await writeFile(join(out, file), bytes, {flag:'wx'})
    const shipped = await readFile(new URL('dusk/' + file, import.meta.url))
    const same = bytes.equals(shipped)
    console.log(file, bytes.length, same ? 'byte match' : 'differs')
    if (!same) process.exitCode = 1
  }
})
