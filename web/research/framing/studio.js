'use strict'
const el=id=>document.getElementById(id)
const shapes=[[9,16],[4,5],[1,1],[16,9],[3,1],null]
const label=shape=>shape?shape.join(':'):'원본'
const file=item=>'photos/'+item.id+'.jpg'
const pad=n=>String(n).padStart(2,'0')
const frame=el('window')
const strip=el('strip')
const canvas=el('canvas')
const range=el('position')
const photo=el('photo')
const positions=photographs.map(()=>shapes.map(()=>50))
const subjects=photographs.map(()=>0)
let index=0, subject=0, shapeIndex=1, position=50
let cropped=false, marked=false, plan, placement, alternative, transfer=0

function option(name,i,text,run){
  const label=document.createElement('label')
  const control=document.createElement('input')
  control.type='radio'
  control.name=name
  control.value=i
  control.addEventListener('change',run)
  label.append(control,text)
  return label
}
function press(b,on){b.setAttribute('aria-pressed',String(on))}
function choose(id,n){
  el(id).querySelectorAll('input').forEach((radio,i)=>{radio.checked=i===n})
}
function put(box,rect,bounds){
  const [x,y,right,bottom]=rect
  const [left,top,w,h]=bounds
  box.style.left=(x-left)/w*100+'%'
  box.style.top=(y-top)/h*100+'%'
  box.style.width=(right-x)/w*100+'%'
  box.style.height=(bottom-y)/h*100+'%'
}
function makeShape(shape,i){
  const b=option('ratio',i,label(shape),()=>{shapeIndex=i; position=positions[index][i]; paint()})
  const icon=document.createElement('span')
  icon.className='ratio-icon'
  icon.setAttribute('aria-hidden','true')
  const [w,h]=shape||[1.5,1]
  const k=Math.min(26/w,21/h)
  icon.style.width=w*k+'px'
  icon.style.height=h*k+'px'
  if(!shape)icon.classList.add('natural')
  b.prepend(icon)
  el('ratios').append(b)
}
function selectPhoto(n){
  index=(n+photographs.length)%photographs.length
  const item=photographs[index]
  subject=subjects[index]
  position=positions[index][shapeIndex]
  photo.alt='원본 사진. '+item.alt
  photo.src=file(item)
  el('title').textContent=item.title
  document.title=item.title+' · 사진 한 칸'
  el('count').textContent=pad(index+1)+' / '+pad(photographs.length)
  el('byline').textContent=item.credit
  el('dimensions').textContent=item.size.join(' × ')
  el('subjects').replaceChildren(...item.views.map(([text],i)=>
    option('subject',i,text,()=>{subject=i;paint()})))
  paint()
  available()
}
function available(){
  const size=photographs[index].size
  const loaded=photo.complete&&photo.naturalWidth===size[0]&&photo.naturalHeight===size[1]
  const error=photo.complete&&!loaded
  canvas.hidden=!loaded
  el('unavailable').hidden=!error
  el('loading').hidden=photo.complete
  el('stage').setAttribute('aria-busy',String(!photo.complete))
  el('advice').hidden=!loaded
  el('recipe').hidden=!loaded
}
function paint(){
  positions[index][shapeIndex]=position
  subjects[index]=subject
  const item=photographs[index]
  const [w,h]=item.size
  const box=shapes[shapeIndex]||item.size
  const keep=item.views[subject][1]
  plan=coverPlan(item.size,box,keep,[position,position])
  const xy=[plan.axis==='x'?position:50,plan.axis==='y'?position:50]
  const [l,t,r,b]=plan.visible
  const visible=cropped?[l,t,r-l,b-t]:[0,0,w,h]
  const ratio=visible[2]/visible[3]
  canvas.style.aspectRatio=ratio
  canvas.style.width=Math.min(100,ratio/1.5*100)+'%'
  photo.style.objectPosition=xy.join('% ')+'%'
  frame.hidden=cropped||!plan.axis
  el('region').hidden=!marked
  put(frame,plan.visible,[0,0,w,h])
  put(el('region'),keep,visible)
  canvas.dataset.axis=cropped?'':plan.axis??''
  press(el('crop'),cropped)
  press(el('guide'),!cropped)
  press(el('mark'),marked)
  choose('strip',index)
  choose('subjects',subject)
  choose('ratios',shapeIndex)
  const vertical=plan.axis==='y'
  range.disabled=!plan.axis
  el('center').disabled=!plan.axis
  range.value=position
  el('axis').textContent=plan.axis?(vertical?'세로 위치':'가로 위치'):'틀 위치'
  el('low').textContent=plan.axis?(vertical?'위':'왼쪽'):''
  el('high').textContent=plan.axis?(vertical?'아래':'오른쪽'):''
  el('percent').textContent=plan.axis?position+'%':'원본 전체'
  range.setAttribute('aria-valuetext',plan.axis?position+'%':'원본 전체')
  el('snippet').value=[
    'aspect-ratio: '+box.join(' / ')+';',
    'object-fit: cover;',
    'object-position: '+photo.style.objectPosition+';'
  ].join('\n')
  transfer++
  el('feedback').textContent=''
  advise(item,box,keep)
}
function advise(item,box,keep){
  const d=plan.axis==='y'?1:0
  const advice=el('advice'), action=el('fit')
  let heading,note
  action.hidden=!plan.axis
  action.setAttribute('aria-disabled','false')
  if(!plan.possible){
    const candidates=shapes.map((shape,i)=>{
      const ratio=shape||item.size
      const distance=Math.abs(Math.log((ratio[0]*box[1])/(ratio[1]*box[0])))
      const option=coverPlan(item.size,ratio,keep)
      return {i,distance,option}
    }).filter(entry=>entry.option.possible)
    const best=candidates.sort((a,b)=>a.distance-b.distance)[0]
    alternative=best.i
    placement=Math.round(best.option.midpoint[best.option.axis==='y'?1:0])
    advice.dataset.kind='resize'
    heading='여백까지 담으려면 비율을 바꿔 보세요'
    const extent=keep[d+2]-keep[d], available=Math.floor(plan.visible[d+2]-plan.visible[d]+1e-8)
    note='점선 영역의 '+(d?'세로':'가로')+' 길이는 '+extent+'px입니다. 이 틀에는 원본의 '+available+'px까지 들어갑니다.'
    const text=label(shapes[alternative])
    action.textContent=text+(shapes[alternative]?'로 맞추기':' 비율로 보기')
  }else{
    placement=Math.round(plan.midpoint[d])
    alternative=shapeIndex
    const lo=Math.ceil(plan.ranges[d][0]-1e-9), hi=Math.floor(plan.ranges[d][1]+1e-9)
    const rangeText=lo===hi?lo+'%':lo+'~'+hi+'%'
    const axis=d?'세로':'가로'
    const side=position<placement?(d?'아래쪽':'오른쪽'):(d?'위쪽':'왼쪽')
    advice.dataset.kind=plan.inside?'kept':'move'
    heading=plan.inside?'여백까지 모두 들어와요':'여백을 포함한 영역이 잘려요'
    if(!plan.axis)note='원본 전체가 보입니다. 다른 화면 비율을 골라 비교해 보세요.'
    else if(plan.inside)note=axis+' 위치 '+rangeText+'에서 점선 영역이 틀 안에 들어옵니다.'
    else note='틀을 '+side+'으로 옮겨 보세요. '+axis+' 위치 '+rangeText+'에서 모두 들어옵니다.'
    action.textContent=position===placement?'위치 맞춤 완료':placement+'%에 맞추기'
    action.setAttribute('aria-disabled',String(position===placement))
  }
  el('inspect').textContent=marked&&!cropped?'점선 숨기기':'원본에서 점선 보기'
  el('state').textContent=heading
  el('explanation').textContent=note
}

photographs.forEach((item,i)=>{
  const b=option('photograph',i,'',()=>selectPhoto(i))
  b.querySelector('input').setAttribute('aria-label',pad(i+1)+' '+item.title)
  const img=document.createElement('img')
  img.src=file(item)
  img.alt=''
  img.style.objectPosition=['42% 50%','26% 30%','50% 28%','50% 60%','47% 38%','49% 46%'][i]
  const num=document.createElement('span')
  num.textContent=pad(i+1)
  b.append(img,num)
  strip.append(b)
  const li=document.createElement('li')
  const link=document.createElement('a')
  link.target='_blank'
  link.rel='noopener'
  link.href=item.source
  link.textContent=item.title+' ↗'
  const author=document.createElement('span')
  author.textContent=item.credit
  li.append(link,author)
  el('sources').append(li)
})
shapes.forEach(makeShape)
photo.onload=photo.onerror=available
el('prev').onclick=()=>selectPhoto(index-1)
el('forward').onclick=()=>selectPhoto(index+1)
el('mark').onclick=()=>{marked=!marked; paint()}
el('inspect').onclick=()=>{
  marked=cropped||!marked
  cropped=false
  paint()
  const r=canvas.getBoundingClientRect()
  if(r.top<0||r.bottom>innerHeight)canvas.scrollIntoView({block:'center'})
}
el('guide').onclick=()=>{cropped=false;paint()}
el('crop').onclick=()=>{cropped=true;paint()}
el('center').onclick=()=>{position=50;paint()}
range.oninput=()=>{position=range.valueAsNumber;paint()}
el('fit').onclick=()=>{
  if(el('fit').getAttribute('aria-disabled')==='true')return
  shapeIndex=alternative
  position=placement
  paint()
  if(el('fit').hidden)el('ratios').children[shapeIndex].querySelector('input').focus()
}
let drag
function pointerValue(event){
  const r=canvas.getBoundingClientRect()
  return plan.axis==='x'?(event.clientX-r.x)/r.width:(event.clientY-r.y)/r.height
}
function move(event){
  if(!drag||event.pointerId!==drag.pointer)return
  if(drag.touch&&!drag.engaged){
    const dx=Math.abs(event.clientX-drag.x), dy=Math.abs(event.clientY-drag.y)
    if(dx<8||dx<=dy)return
    drag.engaged=true
  }
  const next=drag.initial+(pointerValue(event)-drag.from)*100/drag.travel
  position=Math.max(0,Math.min(100,Math.round(next)))
  paint()
}
canvas.addEventListener('pointerdown',event=>{
  if(cropped||!plan.axis||!event.isPrimary||event.button!==0)return
  // Let a vertical swipe scroll the document, including from the shaded edges.
  // The horizontal slider also works on a vertically cropped photograph.
  const touch=event.pointerType==='touch'
  if(touch&&plan.axis==='y')return
  const d=plan.axis==='x'?0:1
  const full=photographs[index].size[d]
  const fraction=(plan.visible[d+2]-plan.visible[d])/full
  const point=pointerValue(event)
  const center=(plan.visible[d]+plan.visible[d+2])/(2*full)
  drag={pointer:event.pointerId,touch,x:event.clientX,y:event.clientY,
    from:Math.abs(point-center)>fraction/2?center:point,
    travel:1-fraction,initial:position}
  canvas.setPointerCapture(event.pointerId)
  move(event)
})
canvas.addEventListener('pointermove',move)
canvas.addEventListener('pointercancel',event=>{
  if(drag?.pointer!==event.pointerId)return
  if(drag.touch&&drag.engaged){position=drag.initial;paint()}
  drag=null
})
canvas.addEventListener('lostpointercapture',event=>{
  if(drag?.pointer===event.pointerId)drag=null
})

el('copy-button').onclick=async()=>{
  const token=++transfer
  const area=el('snippet')
  try{
    await navigator.clipboard.writeText(area.value)
    if(token===transfer)el('feedback').textContent='현재 구도의 CSS를 복사했습니다.'
  }catch{
    if(token!==transfer)return
    area.focus()
    area.select()
    el('feedback').textContent='선택한 코드를 직접 복사하세요.'
  }
}
function details(button,dialog,title){
  el(button).onclick=()=>{
    el(dialog).showModal()
    el(dialog).scrollTop=0
    el(title).focus({preventScroll:true})
  }
  el(dialog).querySelector('.dismiss').onclick=()=>el(dialog).close()
}
details('about','credits','credit-title')
details('method','how','how-title')
selectPhoto(0)
window.addEventListener('pageshow',()=>requestAnimationFrame(paint))

// WebKit can drop :focus-visible after an arrow changes the native radio selection.
const html=document.documentElement
document.addEventListener('keydown',event=>{
  if(!(event.ctrlKey||event.metaKey||event.altKey))html.dataset.keyboard=''
},true)
document.addEventListener('pointerdown',()=>delete html.dataset.keyboard,true)
function revealFocus(target){
  if(!target?.closest('main,header,footer'))return
  requestAnimationFrame(()=>{
    if(document.activeElement!==target||(!html.hasAttribute('data-keyboard')&&!target.matches(':focus-visible')))return
    const figure=document.querySelector('figure')
    const pinned=target.closest('#strip,.settings,footer')&&getComputedStyle(figure).position==='sticky'
    const top=pinned?figure.getBoundingClientRect().bottom:0
    const r=target.getBoundingClientRect()
    if(r.top<top+8)window.scrollBy(0,r.top-top-8)
    else if(r.bottom>innerHeight-8)window.scrollBy(0,r.bottom-innerHeight+8)
  })
}
document.addEventListener('focusin',event=>revealFocus(event.target))
// A tall desktop preview must still let its last row scroll into view.
const desk=document.querySelector('.desk')
function fitDesk(){
  desk.style.setProperty('--desk-height',Math.ceil(desk.getBoundingClientRect().height)+'px')
}
new ResizeObserver(fitDesk).observe(desk)
window.addEventListener('resize',()=>{
  fitDesk()
  if(html.hasAttribute('data-keyboard'))revealFocus(document.activeElement)
})
