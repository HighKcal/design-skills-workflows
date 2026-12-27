'use strict'
const cases=[
  {
    key:'cinema', name:'파랑극장', scope:'기획전 상영표', run:'0001',
    purpose:'작품을 둘러보거나 빈 시간에 맞는 회차를 찾아 내 일정을 만듭니다.',
    versions:['네 편의 포스터를 함께 보고 고르기','작품을 한 편씩 넘기며 상영 시각 찾기'],
    outcome:'기존 방식 유지',
    comparison:'후보는 휴대폰 첫 화면에서 작품과 회차를 이어 보게 합니다. 기준은 네 편의 이미지를 나란히 비교할 수 있고, 종료 시각이 보여 하루 일정을 계획하기 좋습니다.',
    evidence:'정상 환경에서는 양쪽 모두 일정을 보관했습니다. 저장 공간 부족을 모사했을 때 후보는 저장되지 않은 일정에 저장된다는 안내를 남겼습니다.'
  },
  {
    key:'print', name:'두겹인쇄소', scope:'명함 견적', run:'0001',
    purpose:'종이와 잉크를 고르고, 두 견적을 비교한 뒤 보관한 조건을 다시 불러옵니다.',
    versions:['보관과 불러오기를 가격 옆에 배치','종이와 잉크 견본에서 산출 내역까지'],
    outcome:'기존 방식 유지',
    comparison:'후보의 맞춤표와 종이 단면은 인쇄소의 성격을 잘 보여 줍니다. 기준은 휴대폰에서 보관과 불러오기, 차액이 같은 곳에 남아 가격을 반복해서 비교하기 쉽습니다.',
    evidence:'종이 두 종류, 잉크 세 종류, 인쇄면 두 종류와 수량 46개를 조합했습니다. 두 구현 모두 세 브라우저 엔진에서 552개 가격이 맞았습니다.'
  }
]
const $=id=>document.getElementById(id)
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const narrow=matchMedia('(max-width:760px)')
let selection
let device=narrow.matches?'mobile':'desktop'
let edition=1
const names=['기준','후보']
function makeLink(text,path){
  const a=document.createElement('a')
  a.textContent=text
  a.insertAdjacentHTML('beforeend',icon('arrow'))
  a.href=path
  a.target='_blank'
  a.rel='noopener'
  return a
}
function sizeFrame(){
  const board=$('stage')
  if(!board.clientWidth || !selection) return
  const [w,h]=device==='mobile'?[390,844]:[1440,900]
  const scale=device==='mobile'?Math.min(board.clientWidth/w,narrow.matches?1:680/h):board.clientWidth/w
  const box=$('viewport')
  box.style.width=w*scale+'px'
  box.style.height=h*scale+'px'
  const frame=box.querySelector('iframe')
  if(!frame)return
  frame.width=w
  frame.height=h
  frame.style.transform='scale('+scale+')'
  $('size').textContent=w+' × '+h
  $('device-note').textContent=narrow.matches?w+' × '+h:'원본을 이 창의 크기에 맞춰 표시합니다.'
}
function show(){
  const item=selection
  const folder='../runs/'+item.run+'/'
  const file=folder+(edition?'after':'before')+'/out/'+item.key+'/index.html'
  document.title=item.name+' · 웹 디자인 연구실'
  $('series').innerHTML='<span>'+item.run+'</span>'+item.scope
  $('name').textContent=item.name
  $('purpose').textContent=item.purpose
  $('open').href=file
  $('open').setAttribute('aria-label','직접 사용하기 · '+item.name+' '+names[edition]+' · 새 창')
  $('stage').dataset.mode=device
  for(const b of $('cases').children) b.setAttribute('aria-pressed',b.dataset.id===item.key)
  for(const b of $('editions').children) b.setAttribute('aria-pressed',Number(b.value)===edition)
  for(const b of $('devices').children) b.setAttribute('aria-pressed',b.id===device)
  const box=$('viewport')
  if(box.firstChild?.getAttribute('src')!==file) {
    const frame=document.createElement('iframe')
    frame.tabIndex=-1
    frame.title=item.name+' '+names[edition]+' 미리보기'
    frame.setAttribute('scrolling','no')
    frame.src=file
    box.replaceChildren(frame)
  }
  sizeFrame()
  $('caption').textContent=names[edition]+' · '+item.versions[edition]
  $('decision').textContent=item.outcome
  $('comparison').textContent=item.comparison
  $('evidence').textContent=item.evidence
  $('sources').replaceChildren(
    makeLink('원래 요청',folder+'frozen/brief/'+(item.brief||item.key)+'.md'),
    makeLink('검토 원문',folder+'review.md'),
    makeLink('판정 근거',folder+'results.md')
  )
}
for (const [i,item] of cases.entries()){
  const b=document.createElement('button')
  b.dataset.id=item.key
  b.innerHTML='<span class="number" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>'+
    '<span class="text"><strong>'+item.name+'</strong><small>'+item.scope+'</small></span>'+icon('forward')
  b.onclick=()=>{selection=item;show()}
  $('cases').append(b)
}
for(const [i,name] of names.entries()){
  const b=document.createElement('button')
  b.value=i
  b.textContent=name+' 구현'
  b.onclick=()=>{edition=i;show()}
  $('editions').append(b)
}
for(const b of $('devices').children) b.onclick=()=>{device=b.id;show()}
$('release').innerHTML='<strong>제작 스킬</strong><p>첫 비교에서는 스킬을 채택하지 않았습니다. 실험에 사용한 지침은 판정과 함께 보세요.</p>'
$('release').append(makeLink('실험 지침 읽기','../runs/0001/frozen/draft/web-craft/SKILL.md'))
const method=document.querySelector('dialog')
$('about').onclick=()=>{method.showModal();method.scrollTop=0;$('method-title').focus({preventScroll:true})}
$('dismiss').onclick=()=>method.close()
selection=cases[0]
show()
new ResizeObserver(sizeFrame).observe($('stage'))
