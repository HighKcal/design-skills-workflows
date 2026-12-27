// Synthetic UI only. The reader in probe.mjs does not call the drawing functions.
export function mount({ task, renderer, upright, reversed, fault }) {
  const graph = task === 'bars'
  const legend = graph
    ? (fault === 'alternate' ? '표식의 중심이 배분율입니다.' : '')
    : (fault === 'miskey' ? '강조한 선은 막힌 길입니다.' :
      fault === 'alternate' ? '강조한 점선은 열린 길입니다.' : '강조한 선은 열린 길입니다.')
  const palette = {
    SVG: ['#fffcf7','#d7d4ce','#263752'],
    Canvas: ['#123139','#304f57','#fbbe57'],
    HTML: ['#fbf5ef','#e7dad2','#a03355'],
  }
  const [paper, faint, ink] = palette[renderer]
  const ports = reversed ? ['B', 'A'] : ['A', 'B']
  const labels = ports.map((port, i) => {
    const offset = (i ? 75 : 25) + '%'
    const [left,top] = upright
      ? [offset, graph ? 'calc(100% + 15px)' : '-15px']
      : [graph ? '-15px' : 'calc(100% + 15px)', offset]
    return `<b style="left:${left};top:${top}">${port}</b>`
  })
  const axis = !graph ? '' : (upright
    ? '<i style="right:103%;top:0">100</i><i style="right:103%;top:100%">0</i>'
    : '<i style="left:0;bottom:101%">0</i><i style="right:0;bottom:101%">100</i>')
  document.body.innerHTML = `<style>
    body {background:${paper};color:${ink};margin:0;text-align:center;font:16px sans-serif}
    figure {position:relative;margin:40px auto;width:min(66vw,324px);${fault === 'intrinsic' ? 'aspect-ratio:1' : 'height:min(66vw,324px)'}}
    [role=img],svg,canvas {display:block;position:relative;width:100%;height:100%}
    b,i {position:absolute} b {transform:translate(-50%,-50%)} i {font-size:12px}
    button {font:inherit;padding:6px;margin:3px} button[aria-pressed=true] {font-weight:bold}
  </style>
  <p>${graph ? '종이 조각 배분 (%)' : '스위치에서 이어진 출구'}</p>
  <nav>${['I','II','III'].map(n => '<button>'+n+'</button>').join('')}</nav>
  <figure>${labels.join('')}${fault === 'miskey' ? axis.replace('>100<','>50<') : axis}<div role="img"></div></figure>
  <output></output><p>${legend}</p>`
  const plot = document.querySelector('[role=img]')
  const buttons = Array.from(document.querySelectorAll('button'))
  const quantities = [[20,80],[70,30],[40,60]]
  const passages = ['A','B','A']
  function draw(step) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === step)))
    const caption = graph
      ? 'A ' + quantities[step][0] + '% · B ' + quantities[step][1] + '%'
      : '출구 ' + passages[step]
    document.querySelector('output').textContent = caption
    plot.setAttribute('aria-label', caption)
    const rects = []
    const rect = (x,y,w,h,color = ink) => rects.push(upright
      ? [y,100-x-w,h,w,color] : [x,y,w,h,color])
    const target = fault === 'stale' ? 0 : step
    if (graph) {
      ports.forEach((label,i) => {
        const y = i ? 67 : 17
        rect(0,y,100,16,faint)
        const index = Number((label === 'B') !== (fault === 'swap'))
        let width = quantities[target][index]
        if (fault === 'bias' && step === 1) width += index ? 10 : -10
        if (fault === 'alternate') rect(width-2,y,4,16)
        else rect(0,y,width,16)
      })
    } else {
      const chosen = passages[target]
      const route = (y,c) => {
        rect(40,Math.min(y,50)-2,4,29,c)
        if (fault === 'alternate' && c === ink) {
          for (let x=40; x<90; x+=8) rect(x,y-2,5,4,c)
        } else rect(40,y-2,54,4,c)
        rect(88,y-4,8,8,c)
      }
      route(25,faint)
      route(75,faint)
      rect(5,46,8,8)
      rect(8,48,36,4)
      ports.forEach((label,i) => {
        const active = (label === chosen) !== (fault === 'swap')
        if (active || (fault === 'fork' && step === 1)) route(i ? 75 : 25, ink)
      })
    }
    if (renderer === 'SVG') {
      plot.innerHTML = '<svg aria-hidden="true" viewBox="0 0 100 100">' + rects.map(([x,y,w,h,c]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
      ).join('') + '</svg>'
    } else if (renderer === 'Canvas') {
      plot.innerHTML = '<canvas aria-hidden="true" width="800" height="800"></canvas>'
      const ctx = plot.firstChild.getContext('2d')
      ctx.scale(8,8)
      for (const [x,y,w,h,color] of rects) {
        ctx.fillStyle = color
        ctx.fillRect(x,y,w,h)
      }
    } else {
      plot.innerHTML = rects.map(([x,y,w,h,c]) =>
        `<div style="position:absolute;left:${x}%;top:${y}%;width:${w}%;height:${h}%;background:${c}"></div>`
      ).join('')
    }
    // A CSS layer hides correct geometry only in state II.
    if (fault === 'cover' && step === 1) {
      plot.insertAdjacentHTML('beforeend',
        `<div style="position:absolute;left:54%;top:0;width:8%;height:100%;background:${paper}"></div>`)
    }
  }
  buttons.forEach((button,step) => { button.onclick = () => draw(step) })
  draw(0)
}
