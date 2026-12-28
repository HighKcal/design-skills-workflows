import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { box, photographicDeck } from './photographs.mjs';

const [folder,kind='turn',...extra]=process.argv.slice(2);
assert(folder && !extra.length && ['turn','posters','shop','door'].includes(kind));
const family='Noto Serif CJK KR';
const deck=await photographicDeck(family,folder);
const {presentation,layout,style,photo,notes,save,text}=deck;
const source='examples/turnlamp/';
const frames={};
for (const key of ['open','closed','orbit','fingers','arc']){
 const f={w:key==='arc'?1122:1672,h:key==='arc'?1402:941,blob:await fs.readFile(source+key+'.png'),contentType:'image/png'};
 assert.deepEqual([f.blob.readUInt32BE(16),f.blob.readUInt32BE(20)],[f.w,f.h]);
 frames[key]=f;
}
const gold='#FFD38E',paper='#FFF0CC',red='#DA3C1C',ink='#06251C';
const plain=layout('긴 밤',{});
const art=layout('조명',{});
const cover=layout('넘김',{});
const tx=(s,name,str,r,pt,c=paper,bold=false,alignment='left')=>
 text(s,name,str,box(...r),style(pt,c,{alignment,bold,wrap:'none',verticalAlignment:'middle'}));
const center=(s,name,str,r,pt,c=paper,bold=true)=>tx(s,name,str,r,pt,c,bold,'center');
const all=[0,0,1280,720];
let serial=0;
function still(s,key,desc,r=all,src=[0,0,1672]){
 return photo(s,frames[key],key+' '+(++serial),desc,box(...r),src);
}
function room(s,down){
 still(s,down?'open':'closed',down?'펼친 책의 아래쪽으로 빨간 책갈피 끈이 늘어져 있다. 공 모양 조명의 아래쪽에서 책상으로 빛이 떨어진다.':'같은 독서 공간에 책과 빨간 끈이 보인다. 책이 닫히고 등 위쪽에서 벽으로 빛이 번진다.');
}
const stamp=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
let elapsed=0;
const src='가상의 조명 ‘넘김’ 콘셉트. AI로 생성한 장면으로 빛의 방향을 설명한다. 시제품을 촬영하거나 실제 밝기를 측정한 자료가 아니다.';
function cue(s,sec,...lines){
 const time='['+stamp(elapsed)+'~'+stamp(elapsed+sec)+'] ';
 notes(s,[time+lines[0],...lines.slice(1)],[src]);
 elapsed+=sec;
}

// Match the two axles and the diameter across three independently replaceable pictures.
const lacquer='#A9310E';
function arcPoster(s,width=1280,x=0,y=0,band=false){
 const scale=width/1280,w=1280/3;
 const at=([l,t,a,h])=>[x+l*scale,y+t*scale,a*scale,h*scale];
 const pts=n=>Math.round(n*scale*2)/2;
 const dia=band?311:337, pivot=band?245:277;
 const unit=dia/436;
 const middleScale=dia/565;
 for(let i=0;i<3;i++){
  const r=at([w*i,0,w,band?482:i===1?475:720]);
  if(i===1){
   still(s,'arc','양쪽 받침을 그대로 두고 손이 둥근 갓을 뒤로 기울인다. 밝은 부분이 앞을 향한다.',
    r,[559-w/(2*middleScale),533-pivot/middleScale,w/middleScale]);
  }else{
   still(s,'orbit',i===0?'왼쪽은 책상을 비추는 등.':'오른쪽은 벽을 비추는 등.',
    r,[(i===0?415:1254)-w/(2*unit),365-pivot/unit,w/unit]);
  }
 }
 if(band){
  tx(s,'Title','넘김',at([41,484,517,222]),pts(132),paper,true);
  tx(s,'동작','등 하나를 반 바퀴',at([725,497,505,86]),pts(35),paper,true,'right');
  tx(s,'방향','책에서 벽으로',at([535,555,702,148]),pts(62),paper,true,'right');
 }else{
  center(s,'제품명','넘김',at([w,483,w,118]),pts(70),paper);
  center(s,'동작','등 하나를 반 바퀴',at([w,601,w,50]),pts(25),gold);
  center(s,'방향','책에서 벽으로',at([w,649,w,50]),pts(25),paper);
 }
}
function finalCard(band=false){
 const s=art(lacquer);
 arcPoster(s,1280,0,0,band);
 notes(s,['서점 부스 포스터. 화면을 한 장에 고정한다.'],[src,'정면에서 손이 보이는 두 번째 비교용 안이다.']);
}
function frontProposal(){
 const s=proposal(lacquer);
 arcPoster(s,839,0,124);
 tx(s,'Title','입구용 수정안',[881,109,395,88],37,gold,true);
 tx(s,'그대로','손동작은 살리고',[881,244,395,62],27,paper,true);
 tx(s,'교체','축 높이를 맞춥니다.',[881,305,395,62],27,paper,true);
 tx(s,'새 장면','가운데 등도 정면에서',[881,425,395,59],20.5,paper);
 tx(s,'방향 일치','본 모습으로 바꿨습니다.',[881,479,395,59],20.5,paper);
 tx(s,'선택 구분','첫 비교 뒤에 만든 안입니다.',[881,552,395,59],19.5,gold,true);
 notes(s,[],[src,'첫 여섯 번의 검토 뒤 원근과 축의 차이를 줄이려고 새로 만든 안이다. 첫 검토의 선택 횟수를 새 포스터에 적용하지 않는다.']);
}

function start(){
 const s=cover(ink);
 room(s,true);
 tx(s,'Title','넘김',[72,91,714,303],165,paper,true);
 tx(s,'이름 설명','책 읽는 밤을 위한 조명',[93,57,690,69],22,gold);
 cue(s,9,'“마지막 장을 다 읽고 나면, 그다음엔 뭘 넘길까요?”','[2초 책 아래 빨간 끈을 보여 준다.]');
}
function action(){
 const s=art(ink);
 still(s,'fingers','손끝으로 둥근 등을 돌린다. 고정된 축을 중심으로 빛나는 반구가 옆으로 기운다.');
 tx(s,'Title','반 바퀴',[76,242,436,192],65,paper,true);
 cue(s,8,'“책을 덮고, 손끝으로 등을 반 바퀴 돌립니다.”','[2초 손으로 돌리는 시늉을 한다.]');
}
function side(down){
 const s=plain(down?ink:paper);
 const color=down?paper:ink;
 still(s,'orbit',down?'빨간 반구가 위에 오고 빛은 책상을 향한다.':'빨간 반구가 아래에 오고 빛은 벽에 번진다.',
  [640,0,640,720],[down?0:836,0,836]);
 const y=down?308:3;
 center(s,'Title',down?'책':'벽',[77,y,300,344],194,color);
 tx(s,'방향',down?'에서':'으로',[351,y+203,236,111],52,down?gold:red,true);
 cue(s,8,down?'“읽는 동안에는 줄마다 빛이 내려앉습니다.”':'“받침은 그대로, 빛은 벽을 타고 올라갑니다.”','[2초 불빛이 닿은 곳을 보인다.]');
}
function end(){
 const s=art(ink);
 room(s,false);
 tx(s,'Title','빛을 넘기다',[77,165,730,163],76,paper,true);
 tx(s,'조명 이름','넘김',[82,321,352,84],32,gold);
 cue(s,9,'“마지막 장을 넘기고, 이번엔 빛을 넘깁니다.”','[3초 그대로 끝낸다.]');
}
// Same editable poster at kiosk scale and in the bookstore proposal.
function poster(s,mode,width=1280,x=0,y=0){
 const film=mode==='film',ribbon=mode==='spine';
 const scale=width/1280;
 const at=([l,t,w,h])=>[x+l*scale,y+t*scale,w*scale,h*scale];
 const letter=(name,str,r,size,color)=>center(s,name,str,at(r),Math.round(size*scale*2)/2,color);
 const w=film?423:457;
 for(const i of [0,1]){
  const cropW=w*1672/1280;
  still(s,'orbit',i?'오른쪽은 등을 반 바퀴 돌려 같은 자리에서 벽을 비출 때다.':'왼쪽은 빛이 아래로 향해 책상을 밝힌다.',
    at([i*(1280-w),0,w,720]),[(i?1254:418)-cropW/2,0,cropW]);
 }
 if(film){
   still(s,'fingers','가운데에서 손이 축을 중심으로 등을 기울이고 있다.',at([423,0,434,372]),[549,0,1096]);
   letter('제목','넘김',[423,367,434,180],94,ink);
   letter('동작','등 하나를 반 바퀴',[423,540,434,59],25,'#9A210C');
   letter('방향','책에서 벽으로',[423,595,434,68],25,'#9A210C');
 }else{
   const title=ribbon?paper:ink;
   letter('첫 음절','넘',[457,105,366,245],145,title);
   letter('둘째 음절','김',[457,321,366,245],145,title);
   letter('동작','등 하나를 반 바퀴',[457,39,366,64],25,ribbon?gold:'#A22307');
   letter('방향','책에서 벽으로',[457,597,366,72],30,title);
 }
}
const ground=m=>m==='spine'?'#AA2A0C':paper;
function print(scheme){
 const s=art(ground(scheme));
 poster(s,scheme);
 notes(s,['이 한 장을 고정하고 글과 빛의 방향이 모두 보이도록 전시한다.'],[src]);
}

const context='동일한 AI 모델의 독립 관람 여섯 건. 포스터 세 장의 모든 순서를 한 번씩 썼다. 전시 후보를 고르는 내부 검토이며 실제 방문객 조사는 아직 실시하지 않았다.';
const proposal=layout('박람회 부스',{});
function intro(){
 const s=proposal(ink);
 still(s,'fingers','반쯤 기운 빛의 경계와 둥근 등을 돌리는 손가락.');
 tx(s,'의뢰','넘김 포스터 제안',[71,61,408,67],25,gold);
 tx(s,'Title','입구에는',[63,160,484,127],67,paper,true);
 tx(s,'한 단어','손을',[58,251,453,180],100,paper,true);
 tx(s,'제안','보여 주세요',[70,427,442,82],43,paper,true);
 tx(s,'이유','서점에 걸 포스터 세 장을',[72,533,510,63],20.5,paper);
 tx(s,'전시 목표','같은 AI로 여섯 번 비교했습니다.',[72,591,516,63],20.5,paper);
 notes(s,[],[src,'같은 모델의 첫 검토 여섯 건을 바탕으로 서점 부스에서 포스터 한 장으로 동작을 안내하려는 제안이다. 이해도 향상을 실측한 결과는 없다.']);
}
function finalQuestion(){
 const s=proposal(ink);
 room(s,false);
 tx(s,'순서','첫 손님이 오면',[75,76,713,69],25,gold);
 tx(s,'Title','“어떻게 쓰는 등 같아요?”',[51,155,909,122],46,paper,true);
 tx(s,'동작','설명하기 전에 손님이 직접 가리킨 곳을 봅니다.',[75,326,776,59],22,paper);
 tx(s,'조건','두 대로 보이면 눈앞에서 시연용 등을 돌려 드립니다.',[75,388,820,60],22,paper);
 notes(s,[],[src,'정식 설치 전 참여 의사가 있는 손님에게 설명 없이 물어볼 제안이다. 손님이 오해했을 때에는 시연용 조명이 준비된 경우에만 실물을 돌려 보인다.']);
}

function advance(mode){
 const s=proposal(ground(mode)),ribbon=mode==='spine',film=mode==='film';
 const fg=ribbon?paper:ink;
 const hi=ribbon?gold:'#A32709';
 const at=film?441:0;
 poster(s,mode,839,at,124);
 const x=film?44:887;
 const items=ribbon?['붉은 책등','두 사진이 펼친','책처럼 보입니다.','‘등 하나’란 말을 읽고야','두 사진이 같은 등임을','알았다는 답이 있었습니다.']:film?
 ['손','두 사진 사이에','동작을 넣었습니다.','전후가 이어져 보입니다.','확대 컷은 다른 제품처럼','보였다는 답도 있었습니다.']:
 ['종이 책등','밝은 바탕이','이름을 살립니다.','제목부터 읽고 나서야','빛이 향하는 곳을','봤다는 답도 있었습니다.'];
 tx(s,'Title',items[0],[x,109,381,88],39,hi,true);
 for(const [i,line] of items.slice(1).entries()){
  tx(s,'해설'+i,line,[x,i<2?244+61*i:424+55*(i-2),386,61],i<2?28:20.5,fg,i<2);
 }
 notes(s,[],[src,context,'포스터를 순서대로 보며 기록한 오독과 디자인에 대한 AI의 해석이다. 개별 반응을 요약했다.']);
}
async function choices(){
 const raw=(await fs.readFile(source+'choices.csv','utf8')).trim().split(/\r?\n/).slice(1);
 const reviews=raw.map(s=>s.split(','));
 const names=['붉은 책등','종이 책등','손'];
 assert.equal(reviews.length,6);
 assert.equal(new Set(reviews.map(r=>r.slice(0,3).join('/'))).size,6);
 for(const r of reviews){
  assert.equal(r.length,5);
  assert.deepEqual(new Set(r.slice(0,3)),new Set(names));
  assert(r.slice(3).every(v=>names.includes(v)));
 }
 const s=proposal(ink);
 const lang=(n,t,r,p,c,b=false)=>tx(s,n,t,r,p,c,b);
 const qty=c=>names.map(n=>reviews.filter(r=>r[c]===n).length);
 const [want,use]=[3,4].map(qty);
 assert(want[0]>Math.max(...want.slice(1)) && use[2]>Math.max(...use.slice(0,2)));
 lang('검토 범위','같은 AI가 고른 포스터',[61,29,1150,54],20,gold);
 lang('Title','다시 보고 싶은 장면과 입구에 걸 장면은 달랐습니다',[58,90,1210,94],37,paper,true);
 const cells=[['선택 횟수',...names],['다시 보고 싶다',...want.map(n=>n+'회')],['입구에 걸겠다',...use.map(n=>n+'회')]];
 const t=s.tables.add({rows:3,columns:4,values:cells,...box(58,211,1164,326),columnWidths:[335,277,277,275]});
 t.name='AI 독해 6건의 선택';
 t.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
 const off={style:'solid',width:0,fill:'none'};
 const thin={style:'solid',width:1.1,fill:'#9A9F89'};
 for(const [r,row] of cells.entries()){
  t.rows[r].height=r?126:74;
  for(const [c,str] of row.entries()){
   const cell=t.getCell(r,c);
   const picked=r===1&&c===1||r===2&&c===3;
   cell.fill=picked?(c===3?paper:'#AB2E10'):ink;
   cell.anchor='center';
   cell.margins={left:0,right:0,top:0,bottom:0};
   cell.borders={left:off,right:off,top:r?thin:off,bottom:thin};
   const color=picked&&c===3?ink:!r?gold:!c||picked?paper:'#B7C0B4';
   cell.text.style=style(picked?55:r&&c?34:c?24:26,color,{alignment:c?'center':'left',
    bold:picked||!r,wrap:'none',verticalAlignment:'middle'});
  }
 }
 lang('조건','같은 AI가 보는 순서를 바꿔 여섯 번 검토했습니다. 매번 질문마다 한 장을 골랐습니다.',[59,570,1181,60],19,paper);
 lang('한계','서점 손님에게는 아직 묻지 않았습니다.',[59,629,1164,56],19,gold,true);
 notes(s,[],[context,'choices.csv의 각 행은 독립 열람 한 건이다. 마지막 두 열은 각각 다시 보고 싶은 디자인과 입구에서 보여 줄 포스터다. 형식별 계수는 질문마다 6건이다.']);
}

if(kind==='turn'){
 start();
 side(true);
 action();
 side(false);
 end();
 assert.equal(elapsed,42);
 await save(5);
}else if(kind==='shop'){
 intro();
 advance('spine');
 advance('paper');
 advance('film');
 await choices();
 frontProposal();
 finalQuestion();
 await save(7,{tables:[5]});
}else if(kind==='posters'){
 print('spine');
 print('paper');
 print('film');
 finalCard();
 finalCard(true);
 await save(5);
}else{
 finalCard();
 await save(1);
}
