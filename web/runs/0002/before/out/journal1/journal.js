const $ = selector => document.querySelector(selector)
const currentId = () => location.hash.match(/^#(?:read|index|article)-(\d{3})$/)?.[1]
const idLink = id => '#read-' + id

function readerSettings(){
  for (const key of ['large','wide']) {
    const toggle = document.getElementById(key)
    function apply(on) {
      document.body.classList.toggle(key,on)
      toggle.setAttribute('aria-pressed',String(on))
    }
    try { apply(localStorage.getItem('journal.'+key)==='on') } catch {}
    toggle.addEventListener('click',()=>{
      const on = !document.body.classList.contains(key)
      apply(on)
      try { localStorage.setItem('journal.'+key,on?'on':'off') } catch {}
    })
  }
}

function elevation(item, prefix=''){
  const range = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
  const windowPane = (x,y,w,h) => `<g transform="translate(${x} ${y})">
    <rect width="${w}" height="${h}" fill="#47362c"/>
    <rect x="4" y="4" width="${w-8}" height="${h-8}" stroke="#ead7bb" stroke-width="1.3" fill="url(#${prefix}shade)"/>
    <path d="M${w/2} 4v${h-8} M4 ${h*.32}h${w-8}" stroke="#ead7bb" stroke-width="2"/>
    <path d="M-3 ${h+1}h${w+6}v4h-${w+6}Z" fill="#dbb68f"/>
  </g>`
  const workshop = `<path d="M104 350V162l206-88 218 88v188Z" fill="url(#${prefix}bricks)"/>
    <path d="M80 166l230-103 240 103v11L310 78 80 177Z" fill="#9b4027"/>
    ${windowPane(250,119,115,38)}
    ${range(7,i=>windowPane(124+55*i,186,46,117))}
    <path d="M213 350V188h187v162H213" fill="#d1a274"/>
    ${range(12,i=>`<path d="M${218+15*i} 189v160" stroke-width=".9"/>`)}
    ${windowPane(226,202,71,54)}${windowPane(318,202,71,54)}
    <path d="M308 188v161M198 178h216v12H198Z" fill="#613c28"/>`
  const courtyard = range(3,i=>`<g transform="translate(${95+i*151} ${i===1?0:35})">
    <path d="M0 ${i===1?351:316}V114h143v${i===1?237:202}Z" fill="#b96348"/>
    <rect x="-3" y="108" width="149" height="8" fill="#6c422f"/>
    <rect x="18" y="79" width="60" height="29" fill="url(#${prefix}bricks)"/>
    ${windowPane(16,133,47,66)}${windowPane(78,133,47,66)}
    ${windowPane(26,234,86,60)}
    <path d="M-3 ${i===1?351:316}v-62h150v62Z" fill="url(#${prefix}bricks)"/>
    </g>`)
  const market = `<path d="M95 350V190h434v160Z" fill="url(#${prefix}bricks)"/>
    <path d="M74 193L312 92l240 101Z" fill="#b96348"/>
    <path d="M201 168l111-55 108 55Z" fill="url(#${prefix}shade)"/>
    ${range(4,i=>windowPane(116+i*104,225,84,121))}
    ${range(14,i=>`<path d="M${104+i*30} 209h30l10 50h-33Z" fill="${i%2?'#e6d3b8':'#a94731'}"/>`)}
    <path d="M74 190h480v9H74Z" fill="#693622"/>`
  const columns = range(5,i=>`<path d="M${124+i*96} 207v143h9V207" fill="#503228"/>`)
  const veranda = `<path d="M125 156l84-78h225l84 78v178H125Z" fill="url(#${prefix}bricks)"/>
    <path d="M106 163l98-91h233l100 91Z" fill="url(#${prefix}roof)"/>
    <path d="M169 105V65h32v11Z" fill="url(#${prefix}bricks)"/><path d="M164 65h41v-7h-41Z" fill="#a74930"/>
    <rect x="133" y="203" width="378" height="122" fill="#be7352"/>
    ${windowPane(151,222,55,76)}${windowPane(248,220,55,101)}
    ${windowPane(343,222,60,76)}${windowPane(442,222,56,76)}
    <path d="M113 326h417v24H113Z" fill="#c28b66"/>
    <path d="M116 331h406M119 340h404M135 345h381" stroke-width="1"/>
    <path d="M99 159h441l30 49H66Z" fill="url(#${prefix}roof)"/>
    <path d="M61 206h513v8H61Z" fill="#553426"/>${columns}
    <path d="M222 350v-8h113v8M231 342v-8h95v8" fill="#f0ddbf"/>
    <path d="M393 324v-18h37v18M393 312h37" fill="#b45b3d"/>
    <path d="M408 304q-19-5-19-21q14 3 19 21q-3-21 13-29q5 16-13 29q13-17 23-14q-4 12-23 14" fill="#51432d"/>`
  const shed = range(3,i=>`<g transform="translate(${88+154*i} 0)">
    <path d="M0 353V184l144-80v80h10v169Z" fill="url(#${prefix}bricks)"/>
    <path d="M-7 182l154-88v10L-7 193Z" fill="#7c4028"/>
    <path d="M52 181l81-46v46Z" fill="url(#${prefix}shade)"/>
    ${windowPane(24,210,105,102)}
    <path d="M0 199h154M0 324h154"/></g>`)
  const steps = `<path d="M103 351V121h414v230Z" fill="url(#${prefix}bricks)"/>
    <rect x="94" y="111" width="432" height="10" fill="#a5492e"/>
    ${range(6,i=>windowPane(128+i*64,142,43,66))}
    ${range(6,i=>windowPane(128+i*64,239,43,82))}
    <path d="M90 351${'v-12h22'.repeat(11)}h196v132Z" fill="#e3bc93"/>
    <path d="M85 321l240-132h204M85 321v31M325 189v30M529 189v30" fill="none"/>`
  return `<svg viewBox="0 0 640 440" role="img" aria-label="${item.title} 건물 입면을 그린 도면">
    <defs>
      <pattern id="${prefix}grid" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M0 16V0h16" stroke="#b59983" stroke-width=".65" fill="none" opacity=".5"/>
      </pattern>
      <pattern id="${prefix}bricks" width="24" height="14" patternUnits="userSpaceOnUse">
        <rect width="24" height="14" fill="#f1ddc0"/>
        <path d="M0 0h24M0 7h24M6 0v7M18 7v7" stroke="#875944" stroke-width=".55"/>
      </pattern>
      <pattern id="${prefix}roof" width="9" height="7" patternUnits="userSpaceOnUse">
        <rect width="9" height="7" fill="#ac4b34"/>
        <path d="M0 1h9M1 1v6" stroke="#67372b" stroke-width=".8"/>
      </pattern>
      <pattern id="${prefix}shade" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="#47362c"/>
        <path d="M0 6L6 0" stroke="#ecd7b5" stroke-width=".6"/>
      </pattern>
    </defs>
    <rect width="640" height="440" fill="url(#${prefix}grid)"/>
    <circle cx="474" cy="122" r="67" fill="#d66541"/>
    <g stroke="#4d3327" stroke-width="1.55" stroke-linejoin="round">
      <path d="M50 351H590 M52 355H561 M28 364H233 M271 364H604"/>
      <path d="M103 66V388M532 66V388M41 207H603" opacity=".7" stroke-width=".7" stroke-dasharray="4 6"/>
      ${{veranda,shed,steps,workshop,courtyard,market}[item.shape]}
      <path d="M103 383h429M98 389l11-11m418 11 11-11M48 400h80" stroke-width="1.2"/>
      <path d="M50 399h20v-4H50Zm40 0h20v-4H90Z" fill="#4d3327"/>
      <circle cx="562" cy="294" r="6" fill="#332623"/>
      <path d="M556 304q8-6 13 1l3 22h-3l-1 23h-5l-1-20-3 20h-5l2-23h-4Z" fill="#332623"/>
    </g>
  </svg>`
}

let active
function setTitle(node,item){
  node.textContent=''
  let offset=0
  for (const pos of item.breaks || []) {
    node.append(item.title.slice(offset,pos),document.createElement('wbr'))
    offset=pos
  }
  node.append(item.title.slice(offset))
}

function openRecord(item, navigate){
  active=item
  const archive=$('.index')
  archive.id='index-'+item.id
  $('.jump').href='#'+archive.id
  $('article').id='article-'+item.id
  $('.skip').href='#article-'+item.id
  $('.issue').textContent = '기록 '+item.id+'　/　'+item.type
  setTitle($('h1'),item)
  document.title = item.title+' · 사잇길'
  $('.intro').textContent = item.intro
  $('.credits').textContent = '글과 그림　'+item.author+'　 ·　'+item.place
  $('#drawing').innerHTML=elevation(item)
  $('figcaption').textContent = item.year+'년 준공　·　'+item.place+' '+item.type+' 입면도'
  const copy=$('#copy')
  copy.replaceChildren()
  for(const [heading,body] of item.text){
    const h=document.createElement('h2'), p=document.createElement('p')
    h.textContent=heading
    p.textContent=body
    copy.append(h,p)
  }
  for(const link of document.querySelectorAll('.index a')) {
    if (link.hash===idLink(item.id)) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  if(navigate){
    window.scrollTo(0,0)
    $('article').focus({preventScroll:true})
  }
}

const preview = $('#preview')
const closeButton = $('#preview-close')
const readLink = $('#preview-read')
let lastHash = location.hash
let closing = false

function plainClick(event) {
  return !event.defaultPrevented && event.button===0 &&
    !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
}

function rememberReturn(to, button) {
  const readerReturn = {from:location.hash, to}
  if (button) {
    readerReturn.buttonId = button.id
    readerReturn.top = button.getBoundingClientRect().top
  }
  history.replaceState({...history.state, readerReturn},'')
}

function focusRow(control) {
  control.focus({preventScroll:true})
  control.scrollIntoView({block:'nearest'})
}

function restorePreviewButton(previous) {
  // Fragment restoration may move both focus and scroll after popstate.
  requestAnimationFrame(()=>{
    if (preview.open || previous.from!==location.hash) return
    const button = document.getElementById(previous.buttonId)
    window.scrollBy(0, button.getBoundingClientRect().top - previous.top)
    focusRow(button)
  })
}

function showPreview(item) {
  $('#preview-id').textContent = item.id
  setTitle($('#preview-title'), item)
  $('#preview-intro').textContent = item.intro
  $('#preview-place').textContent = item.place
  $('#preview-type').textContent = item.type
  $('#preview-year').textContent = item.year+'년'
  $('#preview-drawing').innerHTML = elevation(item, 'preview-')
  readLink.href = idLink(item.id)
  const root = document.documentElement
  const gutter = window.innerWidth - root.clientWidth
  if (gutter) root.style.setProperty('--preview-gutter',gutter+'px')
  preview.showModal()
  preview.scrollTop = 0
}

function hidePreview() {
  preview.close()
  document.documentElement.style.removeProperty('--preview-gutter')
}

function previewButton(item) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'preview-button'
  button.id = 'preview-button-'+item.id
  button.setAttribute('aria-label', '미리보기 · 기록 '+item.id+' '+item.title)
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-controls',preview.id)
  button.innerHTML = `<svg viewBox="0 0 22 20" aria-hidden="true">
    <path d="M1 10Q11-4 21 10Q11 24 1 10Z"/><circle cx="11" cy="10" r="3"/>
  </svg>미리보기`
  button.addEventListener('click',()=>{
    // Keep the reader's URL and scroll position underneath the dialog.
    rememberReturn(idLink(item.id), button)
    history.pushState({preview:item.id},'')
    showPreview(item)
  })
  return button
}

function dismissPreview(event) {
  event.preventDefault()
  if (closing) return
  closing = true
  history.back()
}

closeButton.addEventListener('click',dismissPreview)
preview.addEventListener('cancel',dismissPreview)
preview.addEventListener('click',event=>{
  if (event.target!==preview) return
  const box = preview.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dismissPreview(event)
})
preview.addEventListener('keydown',event=>{
  if (event.key!=='Tab') return
  if (event.shiftKey ? event.target===closeButton : event.target===readLink) {
    event.preventDefault()
    const target = event.shiftKey ? readLink : closeButton
    target.focus()
  }
})

readLink.addEventListener('click',event=>{
  if (!plainClick(event)) return
  event.preventDefault()
  if (closing) return
  const item = collection.find(item=>item.id===history.state.preview)
  // Replace the dialog entry so Back leads directly to the original list.
  history.replaceState({previewRead:item.id},'',readLink.hash)
  lastHash = location.hash
  hidePreview()
  openRecord(item,true)
})

for(const item of collection){
  const row=document.createElement('li'),link=document.createElement('a')
  link.href=idLink(item.id)
  link.innerHTML=`<span>${item.id}</span><strong>${item.title}</strong><span>${item.place}　·　${item.type}</span>`
  setTitle(link.querySelector('strong'),item)
  row.append(link,previewButton(item))
  $('.index ol').append(row)
}
readerSettings()
openRecord(collection.find(item=>item.id===currentId())||collection[0],false)

const initialPreview = collection.find(item=>item.id===history.state?.preview)
if (initialPreview) showPreview(initialPreview)

// Overlay transitions and reading the current record can keep the same hash.
// Ordinary fragment navigation remains with the existing hashchange handler.
window.addEventListener('popstate',event=>{
  const sameHash = lastHash===location.hash
  lastHash = location.hash
  const state = event.state
  const previous = state?.readerReturn
  if (preview.open) {
    closing = false
    hidePreview()
    if (sameHash && previous?.buttonId) restorePreviewButton(previous)
  } else if (state?.preview) {
    showPreview(collection.find(item=>item.id===state.preview))
  } else if (sameHash && previous?.buttonId && previous.to===location.hash) {
    restorePreviewButton(previous)
  } else if (sameHash && state?.previewRead===active.id) {
    openRecord(active,true)
  }
})

// A link to an already open article will not issue another hashchange.
// Record which link led out of this history entry, including after a plain scroll.
$('.index').addEventListener('click',event=>{
  const link=event.target.closest('a')
  if (!link || !link.hash.startsWith('#read-') || !plainClick(event)) return
  if (link.hash===location.hash) {
    event.preventDefault()
    window.scrollTo(0,0)
    $('article').focus({preventScroll:true})
    return
  }
  rememberReturn(link.hash)
})

window.addEventListener('hashchange',event=>{
  lastHash = location.hash
  const chosen=collection.find(item=>item.id===currentId()) || collection[0]
  const previous=history.state?.readerReturn
  const returning=previous && previous.from===location.hash && previous.to===new URL(event.oldURL).hash
  const link=returning && Array.from(document.querySelectorAll('.index a')).find(a=>a.hash===previous.to)
  if (/^#read-/.test(location.hash)) openRecord(chosen,!link)
  else if (chosen!==active) openRecord(chosen,false)
  if (link) {
    if (previous.buttonId) restorePreviewButton(previous)
    else focusRow(link)
    return
  }
  const target=document.getElementById(location.hash.slice(1))
  if (target) target.scrollIntoView()
})
