import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';

const [dest,edition='room']=process.argv.slice(2);
assert(['room','letter','three'].includes(edition));
const d=await photographicDeck('Diphylleia',dest);
const {layout,text,style,notes,photo,save}=d;
const sea='#113AA2',milk='#FFF6E7',ink='#092975',night='#0A2156';
const face=(pt,c,alignment='left')=>style(pt,c,{alignment,wrap:'none',verticalAlignment:'middle'});
const t=(s,k,v,r,size,c=ink,align='left')=>text(s,k,v,box(...r),face(size,c,align));
const empty=layout('비 오면 만나',{});
const titlePage=layout('여름 기획전',{
  Title:[box(54,108,655,194),face(115,ink),'title'],
  '제목 아래':[box(54,286,641,194),face(115,ink),'body'],
  Subtitle:[box(63,564,734,76),face(29,ink),'subTitle']
});
const line=(s,k,v,x,y,w,h,pt,c=milk)=>t(s,k,v,[x,y,w,h],pt,c);
const root='examples/rain/';
const raw=[['dry',1254,1254],['spray',1254,1254],['wet',1254,1254],['draw',1672,941],['street',1672,941]];
const item=Object.fromEntries(await Promise.all(raw.map(async([k,w,h])=>
 [k,{blob:await fs.readFile(root+k+'.png'),contentType:'image/png',w,h}])));
const desc={
 draw:'파란 잉크로 그린 시험 계획. 스포이트 밑 견본에 주홍 한 마리와 푸른 물고기 윤곽 두 개가 있다.',
 dry:'미색 천의 한쪽 가장자리에 주홍 물고기 한 마리가 있다.',
 spray:'같은 자리가 젖어 파란 물고기가 일부 보인다.',
 wet:'짙푸른 물고기 떼가 주홍 물고기 옆으로 둥글게 흐른다.',
 street:'검은 우산 사이에서 물고기 무늬가 가득한 우산과 주홍 부츠가 보인다.'
};
const src=['가상의 우산과 거리 장면을 위해 제작한 AI 이미지. 원단의 실제 성능은 시험 전이다.'];
const call=(s,...cues)=>notes(s,cues,src);
let id=0;
function pic(s,k,r,part){
 return photo(s,item[k],k+' '+ ++id,desc[k],box(...r),part||[0,0,1254]);
}
function full(s,k,part){return pic(s,k,[0,0,1280,720],part);}

const edge=[349,640,879];
function near(k){
 const s=k==='dry'?titlePage(sea,{
  Title:'비 오면','제목 아래':'만나',Subtitle:'여름 기획전   /   견본 제작 전 시안'
 }):empty(sea);
 // The same cloth fills the page. Live type sits on the blank fabric only on page one.
 full(s,k,edge);
 if(k==='dry'){
  call(s,'오늘은 원단을 만들기 전, 구상한 디자인을 들고 왔습니다.','주홍 물고기가 한 마리 보이죠? [물고기를 짚는다.] 이 한 마리가 기다리던 날이에요.');
 }else if(k==='spray'){
  call(s,'[두 박자 쉬고 물방울 옆을 가리킨다.] 빗방울이 닿자 친구들이 찾아와요.');
 }else{
  call(s,'[주홍 한 마리를 다시 찾을 때까지 화면을 유지한다.]');
 }
}
function open(){
 const s=empty(sea);
 pic(s,'wet',[570,32,656,656]);
 line(s,'수면','우산 위에',58,124,544,159,82);
 line(s,'무리','정어리 떼',58,275,544,159,82);
 line(s,'원리','파란 무늬는 젖은 자리에만',63,484,569,76,29);
 line(s,'원리 뒤','나타나도록 구상했어요',63,547,569,76,29);
 call(s,'[우산 가장자리를 한 바퀴 짚는다.] 정어리 떼가 우산 꼭지를 한 바퀴 돌다 주홍 물고기와 만납니다.');
}
function draw(){
 const s=empty(milk);
 full(s,'draw',[0,.25,1672]);
 line(s,'단계','첫 견본 제작 제안',61,60,552,77,29,ink);
 line(s,'제안','원단 한 장에',55,163,677,119,59,ink);
 line(s,'제안 뒤','찍어 볼까요?',55,267,677,119,59,ink);
 line(s,'발색','가랑비에도 보일까요?',61,455,597,74,30,ink);
 line(s,'건조','마르면 다시 숨을까요?',61,520,598,74,30,ink);
 call(s,'지금까지 보신 장면은 디자인 시안입니다. 오늘은 원단 견본 한 장을 만들지 정해 주세요.',
 '조금만 젖어도 푸른 무늬가 보이는지, 말리면 주홍 한 마리만 남는지 살핍니다. 그 결과를 보고 우산을 만들어 볼지 결정해요.');
}
function street(){
 const s=empty(night);
 full(s,'street',[0,10,1638]);
 line(s,'비 오면','비 오면',42,141,655,194,83);
 line(s,'만나','만나',42,319,641,194,83);
 call(s,'[주홍 물고기 아래로 보이는 같은 색 장화까지 시선이 갈 때까지 기다린다.] 비 오면 만나.');
}
function letter(zoom){
 const s=empty(sea);
 line(s,'제목','비 오면 만나',50,9,650,128,62);
 t(s,'부제','정어리 우산   /   견본 제작 전 시안',[615,36,606,86],22,milk,'right');
 pic(s,'dry',[38,164,390,390]);
 pic(s,'wet',[851,164,390,390]);
 if(zoom){
   photo(s,item.spray,'spray '+(++id),desc.spray,box(516,153,248,248),[676,716,384],'ellipse');
   t(s,'장소','젖은 자리부터',[416,403,448,66],25,milk,'center');
   t(s,'질문','무늬가 보일까요?',[402,458,476,66],25,milk,'center');
 }else pic(s,'spray',[456,164,367,367]);
 t(s,'제안','원단 견본 한 장을 제안합니다',[101,541,1078,94],33,milk,'center');
 t(s,'조건','가랑비에도 파란 무늬가 보일지, 마르면 다시 주홍 한 마리만 남을지 확인합니다',
    [56,628,1168,61],22,milk,'center');
 call(s,'한 종류의 우산을 구상하며 그린 시안입니다. 왼쪽은 마른 모습, 오른쪽은 충분히 젖은 모습을 상상했습니다.');
}
if(edition==='room'){
 for(const k of ['dry','spray','wet'])near(k);
 open();draw();street();
 await save(6);
}else{
 letter(edition==='letter');
 await save(1,{coverRole:'none'});
}
