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
  },
  {
    key:'journal',name:'사잇길',scope:'건축 기록 미리보기',run:'0002',
    purpose:'목록에서 다른 건물의 도면과 소개를 살펴보고, 원래 읽던 글로 돌아옵니다.',
    original:'목록의 제목을 누르면 곧바로 본문으로 이동',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['한 편씩 도면을 보고 목록에서 다시 고르기','미리보기에서 이전·다음 기록으로 이동'],
        comparison:'후보에서는 창을 닫지 않고 이웃한 두 건물의 차이를 살필 수 있습니다. 기준은 좁은 화면에서 긴 제목이 덜 꺾이고, 소개와 건물 정보가 분리돼 읽힙니다.',
        evidence:'320 × 640에서 큰 글자를 켜고 037번을 미리 보면 후보의 소개가 동네·용도·준공 연도와 겹칩니다. 기본 글자와 나머지 다섯 기록에서는 재현되지 않았습니다.'
      },
      {
        versions:['그림을 먼저 보고 건물 정보를 나란히 비교','본문과 같은 순서로 제목과 소개를 먼저 읽기'],
        comparison:'두 구현 모두 미리보기에서 다른 글로 넘어갈 수 있습니다. 후보는 본문의 제목과 그림 배치를 이어갑니다. 그림을 먼저 크게 보는 방식은 기준이 더 좋다는 의견도 있었습니다.',
        evidence:'390px 큰 글자에서 기준의 이전·다음 버튼은 글 길이에 따라 움직였습니다. 두 엔진에서 같은 자리를 다시 누르면 창이 닫혔습니다. 이 비교에서 나아진 점만으로 두 차례의 제작을 통과하지는 못했습니다.'
      }
    ]
  },
  {
    key:'stock',name:'Boltroom',scope:'의상실 원단 목록',run:'0002',
    purpose:'검색한 원단 중 쓸 수 있는 롤을 담고, 선반을 찾아다니며 한 롤씩 뺍니다.',
    original:'수량과 선반을 확인하고 잔량으로 정렬',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['선반 제목 아래 원단 모으기','남은 추가 수량과 각 롤의 위치 확인'],
        comparison:'후보는 여러 번 검색해도 현재 결과에서 몇 롤을 더 담을 수 있는지 알려 줍니다. 기준은 원래 표 색을 활용한 선반 제목이 잘 보이고 좁은 화면에 더 많은 행이 들어옵니다.',
        evidence:'두 구현 모두 서로 다른 2롤을 담아 합계가 44.1m로 같은 경우에도 번호와 위치를 정확히 표시했습니다. 기준에서는 하단 도구가 일부 롤 번호를 가리기도 했습니다.'
      },
      {
        versions:['작은 화면에서도 글자로 추가와 삭제 표시','현재 검색 범위를 알리고 선반 위치를 잔량과 정렬'],
        comparison:'후보는 일괄 추가할 범위와 수량을 함께 보여 주고 행 높이를 유지합니다. 기준은 같은 선반을 묶어 보여 줘서 여러 색의 원단을 한곳에서 고르기 좋았습니다.',
        evidence:'전체 17롤을 담은 뒤 후보는 이미 담긴 버튼 17개가 키보드 순서에 남습니다. 기준은 비우고 돌아와도 접근성 안내에 이전 합계가 남았습니다. 화면 낭독기의 실제 발화는 확인하지 않았습니다.'
      }
    ]
  },
  {
    key:'theatre',name:'토요일의 서랍',scope:'그림자극 기사',run:'0003',
    purpose:'조명을 옮겨 거인 역을 뽑고, 처음보다 가장 많이 자란 인형을 찾아봅니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['왕관과 움직이는 옆모습으로 거인 찾기','처음 키와 자란 길이를 점선과 빗금으로 비교'],
        comparison:'80cm에서 거인 역은 두 인형이 나눠 맡고, 가장 많이 자란 인형은 따로 있습니다. 후보의 빗금은 성장량을 나란히 읽기 좋습니다. 기준에서는 조명과 인형의 자리도 선택에 맞춰 움직입니다.',
        evidence:'시각 완성도는 검토자 네 명이 모두 후보를 골랐고, 개인적으로는 네 명 모두 기준을 선호했습니다. 가장 큰 인형과 많이 자란 인형을 구별하기 쉬운 쪽은 두 표씩으로 갈렸습니다.'
      },
      {
        versions:['불빛을 움직이고 무대 아래에서 키 확인','그림자 옆 괄호로 처음과 지금 비교'],
        comparison:'기준의 조명 버튼은 휴대폰 첫 화면에 모두 보입니다. 후보는 각 인형 옆에 지금의 키와 성장량을 함께 적어 숫자를 찾기 좋습니다.',
        evidence:'Chromium에서 후보의 50cm를 선택하고 다른 페이지에서 뒤로 돌아오면 선택은 남아도 거인은 처음의 토끼로 바뀌었습니다. 다른 거리를 거쳐 50cm를 고르면 병아리로 돌아옵니다.'
      }
    ]
  },
  {
    key:'fair',name:'Little Fold',scope:'행사 시각 편성',run:'0003',
    purpose:'시연 시간과 함께 볼 행사를 바꾸고, 덜 겹치는 시각과 직접 고른 시각을 비교합니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['네 시각의 겹침을 표의 마지막 줄에서 비교','추천을 함께 보고 파란 열로 내 선택 추적'],
        comparison:'30분을 고르면 두 시각의 합계가 같습니다. 후보는 표 위에 두 추천 시각을 함께 적고 막대에도 표시합니다. 기준은 접힌 종이 모양의 숫자와 복사 후 단추의 색 변화가 돋보입니다.',
        evidence:'네 명 모두 명료성에서 후보를 골랐습니다. 두 안 모두 Chromium에서 다른 페이지로 갔다가 뒤로 돌아오면 선택한 조건과 복사 내용이 어긋날 수 있습니다.'
      },
      {
        versions:['선택한 시각에서 합계까지 파란 선으로 잇기','무늬가 다른 막대로 행사별 시간 읽기'],
        comparison:'후보의 줄과 점무늬는 어떤 행사가 빠졌는지 보여 줍니다. 내 선택을 따라가려면 시각과 합계를 한 테두리로 감싼 기준이 더 쉬웠습니다. 두 판단에서 네 명이 각각 같은 쪽을 골랐습니다.',
        evidence:'40분과 11시를 고르면 두 행사에 25분과 20분씩 겹칩니다. 두 안 모두 Chromium에서 뒤로 돌아온 다음에는 복사 전에 다른 조건을 한 번 거쳐 다시 선택해야 할 수 있습니다.'
      }
    ]
  }
]
const $=id=>document.getElementById(id)
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const narrow=matchMedia('(max-width:760px)')
let selection
let device=narrow.matches?'mobile':'desktop'
let edition=1
const names=['기준','후보','원제품']
let round=1
let start=''
const repeated=item=>Boolean(item.rounds)
function updateCase(item){
  selection=item
  if(!item.original&&edition===2)edition=1
  $('options').hidden=!repeated(item)
  $('start').hidden=item.key!=='journal'
  $('editions').querySelector('[value="2"]').hidden=!item.original
  $('release').replaceChildren()
  const label=document.createElement('strong')
  label.textContent='제작 스킬'
  const status=document.createElement('p')
  status.textContent='이번 비교에서 채택하지 않은 연구용 지침입니다.'
  $('release').append(label,status,makeLink('실험 지침 읽기','../runs/'+item.run+'/frozen/draft/web-craft/SKILL.md'))
  show()
}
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
// A fragment can focus an inert file iframe and move the parent on load.
// Keep the latest gallery control, including a Tab made while the preview was loading.
let previewEvents
function preserveControls(frame){
  const events=new AbortController()
  previewEvents=events
  let control=document.activeElement
  let top=scrollY
  let keepTop=true
  const remember=event=>{
    if(event.target===frame)return
    if(event.type==='focusin'){
      control=event.target
      top=scrollY
    }else keepTop=false
  }
  for(const type of ['focusin','pointerdown','keydown','wheel','touchmove']){
    document.addEventListener(type,remember,{capture:true,passive:true,signal:events.signal})
  }
  frame.style.visibility='hidden'
  frame.addEventListener('load',()=>requestAnimationFrame(()=>{
    if(events.signal.aborted||!frame.isConnected)return
    events.abort()
    if(document.activeElement===frame||document.activeElement===document.body){
      if(control!==document.body&&control.isConnected)control.focus({preventScroll:true})
      if(keepTop)window.scrollTo(0,top)
    }
    frame.style.visibility='visible'
  }),{once:true})
}
function show(){
  const item=selection
  const folder='../runs/'+item.run+'/'
  const trial=repeated(item)?item.rounds[round-1]:item
  const key=item.key+(repeated(item)?round:'')
  const path=edition===2?'frozen/brief/'+item.key:(edition?'after':'before')+'/out/'+key
  const file=folder+path+'/index.html'+(item.key==='journal'?start:'')
  const subject=item.name+(repeated(item)&&edition!==2?' '+round+'차':'')+' '+names[edition]
  document.title=item.name+' · 웹 디자인 연구실'
  $('series').innerHTML='<span>'+item.run+'</span>'+item.scope
  $('name').textContent=item.name
  $('purpose').textContent=item.purpose
  $('open').href=file
  $('open').setAttribute('aria-label','직접 사용하기 · '+subject+' · 새 창')
  $('stage').dataset.mode=device
  for(const b of $('cases').children) b.setAttribute('aria-pressed',b.dataset.id===item.key)
  for(const b of $('editions').children) b.setAttribute('aria-pressed',Number(b.value)===edition)
  for(const b of $('devices').children) b.setAttribute('aria-pressed',b.id===device)
  const box=$('viewport')
  const anchor=file.includes('#')
  if(box.firstChild?.getAttribute('src')!==file || (anchor && box.firstChild.dataset.device!==device)) {
    previewEvents?.abort()
    const frame=document.createElement('iframe')
    frame.tabIndex=-1
    // WebKit can restore the previous unnamed document despite a new iframe.src.
    frame.name=['preview',key,edition,item.key==='journal'&&start?'list':'main',device].join('-')
    frame.title=subject+' 미리보기'
    frame.setAttribute('scrolling','no')
    frame.dataset.device=device
    if(anchor)preserveControls(frame)
    frame.src=file
    box.replaceChildren(frame)
  }
  sizeFrame()
  $('caption').textContent=names[edition]+' · '+(edition===2?item.original:trial.versions[edition])
  $('decision').textContent=item.outcome
  $('comparison').textContent=trial.comparison
  $('evidence').textContent=trial.evidence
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
  b.onclick=()=>updateCase(item)
  $('cases').append(b)
}
for(const [i,name] of names.entries()){
  const b=document.createElement('button')
  b.value=i
  b.textContent=i===2?name:name+' 구현'
  b.onclick=()=>{edition=i;show()}
  if(i===2)$('editions').prepend(b)
  else $('editions').append(b)
}
for(const b of $('devices').children) b.onclick=()=>{device=b.id;show()}
$('round').onchange=e=>{round=Number(e.target.value);show()}
$('start').onchange=e=>{start=e.target.value;show()}
const method=document.querySelector('dialog')
$('about').onclick=()=>{method.showModal();method.scrollTop=0;$('method-title').focus({preventScroll:true})}
$('dismiss').onclick=()=>method.close()
// Only known cases and options affect the preview, including links opened from disk.
function restoreEntry(){
  const params=new URLSearchParams(location.search)
  const saved=history.state?.gallery
  const item=cases.find(c=>c.key===(saved?.key??params.get('case')))??cases[0]
  const initialRound=repeated(item)&&params.get('round')==='2'?2:1
  round=(saved?.round??initialRound)===2?2:1
  const version=saved?.edition??['before','after','original'].indexOf(params.get('edition'))
  edition=(version===0||(item.original&&version===2))?version:1
  start=saved?.start==='#index-037'?saved.start:''
  if(['mobile','desktop'].includes(saved?.device))device=saved.device
  alignOptions()
  updateCase(item)
}
function alignOptions(){
  $('round').value=String(round)
  $('start').value=start
}
function rememberEntry(){
  // Keep this tab's selection together without writing storage or adding a Back step.
  const gallery={key:selection.key,round,edition,start,device}
  try{history.replaceState({gallery},'')}
  catch(error){if(error.name!=='SecurityError')throw error}
}
for(const id of ['cases','editions','devices'])$(id).addEventListener('click',event=>{
  if(event.target.closest('button'))rememberEntry()
})
$('options').addEventListener('change',rememberEntry)
restoreEntry()
// Browsers can restore a select separately after the page's scripts have run.
window.addEventListener('pageshow',()=>requestAnimationFrame(alignOptions))
// A new #findings entry has no state yet. Back and Forward can also revisit
// an entry with a different comparison without reloading the outer document.
window.addEventListener('hashchange',()=>{
  if(history.state?.gallery)restoreEntry()
  else rememberEntry()
  requestAnimationFrame(alignOptions)
})
// The frame sets the stage height. Never resize it from inside the same delivery.
narrow.addEventListener('change',sizeFrame)
let measuredWidth=$('stage').clientWidth
let pendingFrame
new ResizeObserver(()=>{
  const width=$('stage').clientWidth
  if(measuredWidth===width)return
  measuredWidth=width
  cancelAnimationFrame(pendingFrame)
  pendingFrame=requestAnimationFrame(sizeFrame)
}).observe($('stage'))
