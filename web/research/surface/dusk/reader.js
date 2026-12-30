const viewer = document.querySelector('dialog')
const stage = viewer.querySelector('.detail-view')
const proof = document.querySelector('.proof')
const inks = [...document.querySelectorAll('[name=ink]')]
const passes = [...viewer.querySelectorAll('[name=pass]')]
const views = [...viewer.querySelectorAll('.modes button')]
const chosen = group => group.find(input => input.checked)
const label = input => input.parentElement.textContent.trim()
const landmarks = { sun: [367, 241], gap: [1028, 646] }
const names = { pair: '첫 장 겹인쇄', red: '주홍판', blue: '남색판', even: '모서리를 맞춘 장' }

for (const img of proof.querySelectorAll('img')) {
  const copy = img.cloneNode()
  copy.hidden = true
  stage.append(copy)
}

// Keep the print frame in place during loading. A failed plate must not
// leave the previous impression under its new name.
for (const root of [proof, stage]) {
  const note = document.createElement('span')
  note.className = 'notice'
  note.hidden = true
  root.append(note)
  for (const img of root.querySelectorAll('img')) {
    const update = () => {
      if (img.hidden) return
      if (root === proof) read()
      else if (viewer.open) pass()
    }
    img.addEventListener('load', update)
    img.addEventListener('error', update)
    img.draggable = false
  }
}

function expose(root, key) {
  for (const img of root.querySelectorAll('img')) img.hidden = img.dataset.ink !== key
  const image = root.querySelector('img:not([hidden])')
  const ready = image.complete && image.naturalWidth > 0
  const note = root.querySelector('.notice')
  note.hidden = ready
  const message = ready ? '' : names[key] +
    (image.complete ? ' 그림을 열 수 없습니다.' : ' 그림을 불러오는 중입니다.')
  note.textContent = message
  return (message ? message + ' ' : '') + image.alt
}

function read() {
  const ink = chosen(inks)
  const description = expose(proof, ink.value)
  proof.setAttribute('aria-label', '창가의 저녁 ' + label(ink) + ' 확대')
  document.getElementById('description').textContent = description
}

// The reader keeps one plate. A closer comparison can use another.
let topic = 'gap'
let point = landmarks.gap
let image, drag, bookmark
const clip = (x, lo, hi) => Math.max(lo, Math.min(x, hi))

function place() {
  if (!viewer.open) return
  const {width, height} = stage.getBoundingClientRect()
  // Full print fits inside. A detail always fills the stage, including short landscape windows.
  const fit = Math.min(width/1200, height/960)
  const wide = topic === 'wide'
  const k = wide ? fit : Math.max(width/880, height/960, Math.min(width,height)/330, 2.35*fit)
  const w = k*1200, h = k*960
  const x = wide ? (width-w)/2 : clip(width/2 - point[0]*k, width-w, 0)
  const y = wide ? (height-h)/2 : clip(height/2 - point[1]*k, height-h, 0)
  if (drag && (width !== drag.image.width || height !== drag.image.height)) drag.moved = true
  image = {x,y,k,width,height,point}
  for (const [key,n] of Object.entries({x,y,w,h})) stage.style.setProperty('--'+key, n+'px')
}

function frame(name, spot) {
  topic = name
  if (spot || landmarks[name]) point = spot || landmarks[name]
  stage.dataset.view = topic
  stage.setAttribute('aria-label', name === 'wide' ? '판화에서 한 곳 확대' : '판화 전체 보기')
  for (const button of views)
    button.setAttribute('aria-pressed', String(button.dataset.view === topic))
  place()
}

function pass() {
  const key = chosen(passes).value
  const description = expose(stage, key)
  viewer.querySelector('h2 span').textContent = names[key]
  document.getElementById('framing').textContent = description + ' 확대하면 드래그나 방향키로 볼 곳을 옮길 수 있다.'
}

function openPrint(from, key, name, spot) {
  // A page scroll offset no longer identifies this line after a turn.
  const r = from.getBoundingClientRect()
  const fraction = spot ? spot[1]/960 : .5
  bookmark = {from, fraction, level: (r.y + r.height*fraction)/innerHeight}
  passes.find(i => i.value === key).checked = true
  pass()
  viewer.showModal()
  frame(name,spot)
}

function locate(img,event) {
  const r = img.getBoundingClientRect()
  const x = (event.clientX-r.x)/r.width, y = (event.clientY-r.y)/r.height
  if (x<0 || x>1 || y<0 || y>1) return null
  return [1200*x,960*y]
}

for (const input of inks) input.addEventListener('change',read)
for (const input of passes) input.addEventListener('change',pass)
for (const button of views) button.addEventListener('click',()=>frame(button.dataset.view))
proof.addEventListener('click',event=>{
  const spot = event.detail ? locate(proof,event) : null
  openPrint(proof,chosen(inks).value,spot ? 'place' : 'gap',spot)
})
document.querySelector('.magnify').addEventListener('click',event=>{
  openPrint(event.currentTarget,chosen(inks).value,'gap')
})
document.querySelector('.detail').addEventListener('click',event=>{
  openPrint(event.currentTarget,'pair','gap')
})
viewer.querySelector('.exit').addEventListener('click',()=>viewer.close())
viewer.addEventListener('close',()=>{
  drag = null
  if (!bookmark || viewer.open) return
  const {from, fraction, level} = bookmark
  bookmark = null
  from.focus({preventScroll:true})
  const r = from.getBoundingClientRect()
  const pad = from === proof ? 6 : Math.min(innerHeight/2, r.height/2 + 7)
  const aim = clip(level*innerHeight, pad, innerHeight-pad)
  scrollBy(0, r.y + r.height*fraction - aim)
})

// Pan from the origin of the visible image, even when it was clamped to an edge.
function pan(from,dx,dy) {
  const {x,y,width,height,k} = from
  const newX = clip(x+dx, width-k*1200, 0)
  const newY = clip(y+dy, height-k*960, 0)
  if (newX === x && newY === y && from === image) return
  frame('place', [
    newX === x ? from.point[0] : (width/2-newX)/k,
    newY === y ? from.point[1] : (height/2-newY)/k
  ])
}
stage.addEventListener('pointerdown',event=>{
  if (!event.isPrimary || event.button !== 0) return
  drag = {id:event.pointerId, image, x:event.clientX, y:event.clientY, moved:false}
  stage.setPointerCapture(event.pointerId)
})
stage.addEventListener('pointermove',event=>{
  if (event.pointerId!==drag?.id || !event.buttons ||
      image.width!==drag.image.width || image.height!==drag.image.height) return
  const dx = event.clientX-drag.x, dy = event.clientY-drag.y
  if (Math.hypot(dx,dy) < 4 && !drag.moved) return
  drag.moved = true
  if (topic !== 'wide') pan(drag.image,dx,dy)
})
stage.addEventListener('pointercancel',()=>{ drag = null })
stage.addEventListener('click',event=>{
  if (drag?.moved && event.detail) return
  if (topic !== 'wide') return frame('wide')
  const spot = event.detail ? locate(stage.querySelector('img:not([hidden])'),event) : point
  if (spot) frame('place',spot)
})
stage.addEventListener('keydown',event=>{
  const dir = { ArrowLeft:[1,0], ArrowRight:[-1,0], ArrowDown:[0,-1], ArrowUp:[0,1] }[event.key]
  if (!dir || event.metaKey || event.ctrlKey || event.altKey || topic==='wide') return
  event.preventDefault()
  pan(image,dir[0]*image.width*.28,dir[1]*image.height*.28)
})
new ResizeObserver(place).observe(stage)
window.addEventListener('pageshow',()=>{ read(); if (viewer.open) pass() })
read()

// A native input can receive focus while part of its printed label is offscreen.
// Follow keyboard travel. Let a pointer or a reading gesture take over immediately.
let tracked, pending
function releaseLine() {
  cancelAnimationFrame(pending)
  tracked = null
}
function revealLine() {
  if (!tracked || tracked !== document.activeElement || viewer.open) return
  const visible = tracked.matches('[name=ink]') ? tracked.nextElementSibling : tracked
  const {top,bottom,height} = visible.getBoundingClientRect()
  if (height+14 > innerHeight) {
    if (top > 7 || bottom < innerHeight-7) scrollBy(0, (top+bottom-innerHeight)/2)
  } else if (top < 7) scrollBy(0, Math.floor(top-7))
  else if (bottom > innerHeight-7) scrollBy(0, Math.ceil(bottom+7-innerHeight))
}
addEventListener('keydown', event => {
  releaseLine()
  if (viewer.open || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key !== 'Tab' && !(event.key.startsWith('Arrow') && inks.includes(event.target))) return
  pending = requestAnimationFrame(() => {
    const current = document.activeElement
    if (!current?.matches('a, button, [name=ink]')) return
    tracked = current
    revealLine()
  })
})
for (const action of ['wheel','touchstart','pointerdown','pagehide','blur'])
  addEventListener(action, releaseLine, {passive:true})
addEventListener('resize', revealLine)
