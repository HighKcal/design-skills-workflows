// One observation at a time. Each alternate colour has its own address.
const turn=(id,word,tint,suffix)=>({word,tint,suffix,change:{[id]:tint}})
const usual=(id,word)=>({word,tint:Goldfish.panes.find(piece=>piece.id===id).color,suffix:'',change:{}})
const stories=[
  {
    key:'eye', targets:['crown'], title:'호박빛 눈', prompt:'머리 색',
    choices:[usual('crown','청록'),turn('crown','주홍','#ed6322','vermilion')],
    box:[158,237,183],
    notes:['검은 눈동자와 호박색 테를 청록 유리가 둘러싼다.','눈동자 둘레의 호박색 테와 작은 반짝임은 그대로다.'],
    caption:'검은 눈동자에 작은 빛이 맺혔다. 머리의 유리만 주홍으로 바꿔 보자. 따로 박아 넣은 둥근 눈은 호박빛 그대로다.'
  },
  {
    key:'breast', targets:['breast'], title:'배의 작은 세모', prompt:'세모 색',
    choices:[usual('breast','연노랑'),turn('breast','산호','#ec6745','coral')],
    box:[312,377,254],
    notes:['아래로 좁아지는 노란 세모 양옆에 푸른 유리가 있다.','산호색 끝에서 아래로도 짙은 납선 한 줄이 뻗는다.'],
    caption:'세모의 뾰족한 끝을 따라가면 납선 네 줄이 한 점에 모인다.'
  },
  {
    key:'ribbon', targets:['ribbon'], title:'윗꼬리의 물빛', prompt:'가운데 띠 색',
    choices:[usual('ribbon','물빛'),turn('ribbon','다홍','#dc3e35','red')],
    box:[566,298,264],
    notes:['윗꼬리의 푸른 띠 세 장이 오른쪽으로 휜다.','가운데 띠가 붉어지고 오른쪽 벽에 다홍빛이 번진다.'],
    caption:'윗꼬리는 세 갈래 결을 따라 휜다. 한가운데 띠를 다홍으로 바꾸면 꼬리 너머 벽에도 붉은 무늬가 떠오른다.'
  },
  {
    key:'light', targets:['silk','pool'], title:'고리 아래의 금빛', prompt:'파랗게 바꿀 곳',
    choices:[
      {word:'원래 모습',suffix:'',change:{}},
      turn('silk','아래꼬리','#035bce','tail'),turn('pool','물결','#035bce','wave')
    ],
    box:[369,561,520],
    notes:[
      '오른쪽 아래꼬리와 고리 안 물결, 고리 아래 벽이 모두 금빛이다.',
      '꼬리 끝에 작은 푸른빛이 맺힌다. 고리 아래는 여전히 금빛이다.',
      '물결과 고리 아래 넓은 빛이 함께 파랗게 바뀐다. 아래꼬리는 그대로다.'
    ],
    caption:'아래꼬리와 물결을 파랗게 칠해 보자. 언제 고리 아래 금빛도 함께 바뀔까?'
  }
]

const $=selector=>document.querySelector(selector)
const links=Array.from(document.querySelectorAll('nav a'))
const inputs=Array.from(document.querySelectorAll('.colors input'))
const crop=$('#closeup')
const route=(entry,index=0)=>{
  const suffix=entry.choices[index].suffix
  return '#'+entry.key+(suffix?'-'+suffix:'')
}
const indexOfScene=s=>s.choices.findIndex((_,i)=>route(s,i)===location.hash)
const which=()=>stories.find(s=>indexOfScene(s)!==-1)||stories[0]

let painted
function read() {
  const entry=which()
  const {title,prompt,choices,box,caption}=entry
  const n=stories.indexOf(entry), index=Math.max(0,indexOfScene(entry))
  const selected=choices[index]
  document.title=title+' · 금빛 소매 · 빛갈피'
  links.forEach((link,i)=>{
    if(n===i)link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  })
  if($('#part').dataset.key!==entry.key){
    const number=document.createElement('i')
    number.textContent=n+1
    $('#part').replaceChildren(number,' '+title)
    $('#part').dataset.key=entry.key
    $('#caption').textContent=caption
  }
  $('#change').textContent=prompt
  const previous=document.activeElement
  const comparison=entry.key==='light'
  $('.return').hidden=!comparison
  $('fieldset').classList.toggle('comparison',comparison)
  inputs.forEach((input,i)=>{
    input.checked=i===index
    input.disabled=!choices[i]
    input.parentElement.hidden=input.disabled
    input.style.setProperty('--tint',choices[i]?.tint||'transparent')
    input.nextElementSibling.textContent=choices[i]?.word||''
  })
  // Back can restore the previous checked state but leave keyboard focus on
  // the other radio. Only move focus if it is already inside this group.
  if(inputs.includes(previous) && !previous.checked)inputs[index].focus({preventScroll:true})
  const description=title+' 확대. '+prompt+' · '+selected.word+'. '+entry.notes[index]
  crop.setAttribute('aria-label',description)
  // A radio change sets the address immediately. The following hashchange
  // still reconciles the controls, but can reuse the very same drawing.
  if(painted===selected)return
  glasswork.paint(selected.change)
  fitGlass()
  const k=source.width/700, [x,y,w]=box, h=w*crop.height/crop.width
  const ctx=crop.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,(x-w/2)*k,(y-h/2)*k,w*k,h*k,0,0,crop.width,crop.height)
  painted=selected
}

for(const input of inputs)input.addEventListener('change',()=>{
  if(!input.checked)return
  location.hash=route(which(),Number(input.value))
  read()
})

// The numbers and the four names share real links. The small painted
// pieces can also be selected without moving the larger targets.
function hit(event) {
  const r=full.getBoundingClientRect()
  const x=(event.clientX-r.left)/r.width, y=(event.clientY-r.top)/r.height
  if(Math.hypot(x*700-135,y*700-238)<20)return stories[0]
  if(y*700>625 && x*700>183 && x*700<452)return stories[3]
  const id=glasswork.piece(x,y)
  return stories.find(s=>s.targets.includes(id))
}
full.addEventListener('pointermove',event=>{
  full.style.cursor=hit(event)?'pointer':''
})
full.addEventListener('click',event=>{
  const entry=hit(event)
  if(entry && entry!==which())location.hash=route(entry)
})
window.addEventListener('hashchange',read)
window.addEventListener('pageshow',read)
read()

// A colour switch is a demonstration on the current plate. Repeating a
// number or its name keeps the colour until a different scene is opened.
links.forEach((link,i)=>link.addEventListener('click',event=>{
  if(!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey &&
    stories[i]===which())event.preventDefault()
}))

// A deliberate scroll is a chance to read the rest of the page. Only keep
// a keyboard position in view while it is still being used for navigation.
let atKeys=false, pending=0
function follow() {
  if(!atKeys)return
  const current=document.activeElement
  if(!current.matches('a,input'))return
  const radio=inputs.includes(current)
  const rect=(radio?current.parentElement:current).getBoundingClientRect()
  const high=rect.bottom+8
  let low=rect.top-8
  if(radio){
    for(const item of [$('#change'),crop,$('#part')]){
      const top=item.getBoundingClientRect().top-8
      if(high-top<=innerHeight)low=Math.min(low,top)
    }
  }
  if(high-low>innerHeight)return
  if(low<0)window.scrollBy(0,Math.floor(low))
  else if(high>innerHeight)window.scrollBy(0,Math.ceil(high-innerHeight))
}
function schedule() {
  cancelAnimationFrame(pending)
  if(atKeys)pending=requestAnimationFrame(follow)
}
addEventListener('keydown',event=>{
  atKeys=!(event.metaKey||event.ctrlKey||event.altKey) && (
    event.key==='Tab'||(inputs.includes(event.target)&&(/^(Arrow| )/).test(event.key))||
    (event.key==='Enter'&&event.target.matches('a')))
  schedule()
})
for(const type of ['wheel','touchmove','pointerdown'])addEventListener(type,()=>{
  atKeys=false
},{passive:true})
addEventListener('resize',schedule)
addEventListener('hashchange',schedule)
