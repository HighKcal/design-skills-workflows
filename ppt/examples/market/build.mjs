import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';

// Run from ppt/. Extract the seven originals beside dest as shown in studio.md.
const [dest,mode='show',...extra]=process.argv.slice(2);
assert(dest && ['show','word','booth','street','pair','study','type','stamp'].includes(mode) && !extra.length);
const portrait=['booth','street','pair'].includes(mode);
const old=['study','type'].includes(mode);
const word=mode==='type'||mode==='word';
const D=await photographicDeck('Bagel Fat One',dest,{portrait});
const {text,notes,style,photo,layout}=D;
const registry={
  bin:'61caaa3b6a6212b5a5a53701f63d619c3c57aa808b52a46e84346c32926e453d',
  fruit:'f859766c034c7d0cd1ccc7c13e3e56bd1095f44995f84bcd56f748c478fe23bb',
  pulp:'d4e3a30cf6bee9fb0b2153272955d5b0146015974d085f6d2763dd038260cd08',
  hook:'75b8e8736eb25b372de8680656888c26b0d4518eda6bb07ec829f2d534267c69',
  open:'804975c161ee313cd2a1c866ec2e67c9759e32e455fedf7d4b2a085c6a5e9aac',
  clasp:'f352d02671206b26be1f9569681a6926b7df847ed1be5a3ad4592e64db3118a8',
  shop:'4c3bfea9fc7ae1d8e9580cae31e7b85a30cefa295fc8ee82f29bf59079b5b310'
};
const p={};
for(const [name,hash] of Object.entries(registry)){
  const blob=await fs.readFile(path.join(path.dirname(dest),name+'.png'));
  assert.equal(createHash('sha256').update(blob).digest('hex'),hash,name);
  p[name]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
const ink='#00422F',paper='#FFF2D5',sky='#B7E2FF',pale='#FFE2EA';
const ask=layout(portrait?'시장에 걸 한 장':'한 알',{});

let j=0;
function T(s,v,x,y,w,h,pt,c=ink,alignment='center'){
 return text(s,v+' '+(++j),v,box(x,y,w,h),style(pt,c,{alignment,verticalAlignment:'middle',wrap:'none'}));
}
function P(s,n,x,y,w,alt){
 const a=p[n];
 return photo(s,a,n+' '+(++j),alt,box(x,y,w,w*a.h/a.w),[0,0,a.w]);
}
function M(s,n,b,c,alt){
 return photo(s,p[n],n+' '+(++j),alt,box(...b),c);
}

const scripts=[
  "[0:00~0:09] “토마토예요. 뭔가 좀 이상하죠?” [4초 대답을 기다린다.] [오른쪽 은빛 손잡이를 짚고 넘긴다.]",
  "[0:09~0:15] [왼쪽 이빨을 따라간다.] “껍질 한가운데 지퍼가 달렸어요.” [손잡이에서 넘긴다.]",
  "[0:15~0:21] “토마토가 열리면, 속은 초록빛.” [주름을 짚고 손을 펼치며 넘긴다.]",
  "[0:21~0:27] “접어 뒀던 장바구니가 나와요.” [손잡이를 들어 올리는 시늉을 하고 넘긴다.]",
  "[0:27~0:38] [오른쪽을 짚는다.] “그런데 이 빈 주머니, 어디에 두실래요?” [4초 반응을 기다린다.] [왼쪽 은빛 고리를 짚고 넘긴다.]",
  "[0:38~0:45] [금속과 천이 만나는 곳을 짚는다.] “초록 꼭지를 가방 고리에 걸어요. 찰칵!” [넘긴다.]",
  "[0:45~0:51] “이번엔 가방에 토마토가 열렸죠?” [작은 열매를 짚고 넘긴다.]",
  "[0:51~1:00] “갈 땐 한 알, 올 땐 한가득. 접이식 장바구니, 토마토트.” [제품 이름을 가리키고 사진을 남긴다.]"
];
if(!old){
 scripts[1]='[0:09~0:15] [지퍼를 짚는다.] “껍질 한가운데 지퍼가 달렸어요.” [당기는 시늉을 하며 넘긴다.]';
 scripts[4]='[0:27~0:38] [열린 주머니를 짚는다.] “속이 비었죠. 지퍼를 닫고 어디에 둘까요?” [4초 반응을 기다린다.] [쇠고리를 짚고 넘긴다.]';
 scripts[5]='[0:38~0:45] [쇠고리에서 아래로 손을 내린다.] “초록 꼭지의 끈을 고리에 걸면, 찰칵!” [넘긴다.]';
 scripts[7]='[0:51~1:00] “갈 땐 한 알, 올 땐 한가득. 접이식 장바구니, 토마토트.” [마지막 음절까지 이름을 짚고 사진을 남긴다.]';
}
function say(s,n,detail){
 notes(s,n?[scripts[n-1]]:['세로 포스터. 손님이 서서 읽는다.'],['토마토트는 시장에서 쓸 물건을 상상해 만든 가상의 제품이다. 사진은 OpenAI ImageGen으로 생성한 콘셉트 이미지다. 실제 제작품이나 성능을 검증한 기록은 없다.',detail]);
}

// The name descends along the bag handle, or sits in two lines over cloth.
if(mode==='booth'){
 const s=ask(pale,{});
 M(s,'clasp',[0,0,684,1280],[602,119,614],'초록 천 가방의 손잡이에 은색 고리로 빨간 주머니를 걸었다.');
 for(const [k,w] of Array.from('토마토트').entries()) T(s,w,126,80+k*272,213,265,135,paper);
 T(s,'한 알로',459,798,242,89,40);
 T(s,'접히는',459,876,242,89,40);
 T(s,'장바구니',447,954,266,89,40);
 say(s,0,'가방의 손잡이까지 확대했다. 주머니의 빛깔은 실제 토마토와 닮게 했다.');
}else if(mode==='street'){
 const s=ask(sky,{});
 M(s,'shop',[0,0,720,1280],[1014,0,529],'대파를 담은 가방 옆으로 토마토 주머니가 매달려 있다.');
 T(s,'토마',11,730,416,203,132,'#FFFFFF');
 T(s,'토트',11,916,416,203,132,'#FFFFFF');
 T(s,'접이식 장바구니',17,1113,402,63,33,'#FFFFFF');
 say(s,0,'시장 풍경에서 손과 가방을 잘라 확대했다. 글자는 원단에 인쇄하는 문구가 아니다.');
}else if(mode==='pair'){
 const s=ask(paper,{});
 T(s,'갈 땐 한 알',22,41,656,100,62);
 P(s,'fruit',219,166,282,'초록색 꼭지에 천으로 된 끈이 있는 토마토 주머니.');
 T(s,'올 땐 한가득',22,487,656,96,62);
 P(s,'clasp',186,611,348,'토마토 주머니를 손잡이 옆 고리에 달아 펼친 초록 장바구니.');
 T(s,'토마토트',12,1001,696,183,135);
 T(s,'접이식 장바구니',12,1181,696,60,34);
 say(s,0,'접은 주머니와 펼친 장바구니. 접힌 모양을 쉽게 보도록 서로 다른 배율을 썼다.');
}else{
  if(word){
   const s=ask(pale,{});
   P(s,'fruit',365,59,550,'초록 글자 토와 토 사이에 지퍼가 달린 토마토가 있고, 그 위에 마가 적혀 있다.');
   T(s,'토',0,137,370,438,247);
   T(s,'마',447,160,377,395,206,paper);
   T(s,'토',911,137,369,438,247);
   say(s,1,'닫은 주머니 위에 한 글자를 얹었다. 글자는 인쇄 사양을 의미하지 않는다.');
  }else{
   const s=ask(paper,{});
   M(s,'bin',[0,0,1280,720],[0,0,1672],'토마토 더미 오른편에 꼭지가 천 고리이고 옆에 은빛 지퍼가 달린 한 알이 숨어 있다.');
   T(s,'토마토',14,206,641,320,155,paper);
   say(s,1,'진열 장면은 주머니 이미지를 바탕으로 제작했다. 토마토의 크기와 개수는 장바구니의 용량을 나타내지 않는다.');
  }
  {
   const s=ask(paper,{});
   M(s,'fruit',[0,0,840,720],[625,510,626],'빨간 천 주머니를 가로지르는 지퍼와 은색 손잡이를 확대했다.');
   T(s,'지퍼?',845,257,424,221,108,ink);
   say(s,2,'닫힌 주머니의 지퍼와 손잡이 부분을 잘라 확대했다.');
  }
  {
   const s=ask(paper,{});
   const picture=P(s,'pulp',610,39,619,'열린 토마토 모양 주머니 안에 초록색 천이 여러 겹 접혀 있다.');
   if(!old) picture.position.merge({horizontalFlip:true});
   T(s,'토마토가',21,155,580,209,106,ink);
   T(s,'열리면',27,341,555,209,120,ink);
   say(s,3,'주머니를 연 모습을 별도 이미지로 만들었다. 같은 가방을 접은 상태로 연출했다.'+(old?'':' 지퍼 손잡이가 왼쪽에 오도록 사진 개체를 좌우로 뒤집었다.'));
  }
  {
   const s=ask(paper,{});
   P(s,'hook',622,31,618,'접힌 천을 펴자 손잡이 옆에 은빛 고리가 달린 초록색 장바구니가 된다.');
   T(s,'장바구니가',21,166,592,187,90,ink);
   T(s,'나와요',30,333,578,201,109,ink);
   say(s,4,'장바구니를 펼쳐 보였다. 손잡이에 걸린 은색 고리를 남겼다.');
  }
  {
   const s=ask(pale,{});
   M(s,'hook',[0,0,876,720],[535,150,681],'장바구니 손잡이 옆의 은빛 고리가 비어 있다.');
   if(old) P(s,'fruit',785,257,371,'천으로 된 초록색 꼭지가 달린 토마토 모양 주머니.');
   else P(s,'open',778,235,381,'은빛 지퍼를 열어 둔 주머니에 빨간 안감만 보인다.').position.merge({horizontalFlip:true});
   T(s,'빈 주머니는?',608,33,647,170,81,ink);
   say(s,5,old?'가방의 위쪽 일부와 닫힌 주머니를 나란히 두었다. 주머니를 탈착하는 위치를 묻는다.':
     '비어 있는 빨간 주머니를 새로 만들었다. 열려 있는 3장과 같은 쪽에 손잡이가 오도록 사진을 좌우로 뒤집었다.');
  }
  {
   const s=ask(pale,{});
   M(s,'clasp',[0,0,876,720],[535,150,681],'손잡이 옆 은빛 고리에 작은 주머니의 초록색 꼭지를 걸었다.');
   T(s,'찰칵!',897,214,366,229,102,ink);
   say(s,6,'은빛 고리와 꼭지가 물린 부분을 확대했다. 앞 장의 은빛 고리와 거의 같은 자리에 온다.');
  }
  {
   const s=ask(paper,{});
   P(s,'clasp',610,24,628,'장바구니 바깥에 토마토 모양 주머니가 매달려 있다.');
   T(s,'가방에',96,93,400,165,88,ink);
   T(s,'토마토가',28,241,545,200,103,ink);
   T(s,'열려요',68,425,459,170,100,ink);
   say(s,7,'결합한 부분이 바깥에서 보이도록 제품 전체를 보여 준다.');
  }
  {
   const s=ask(sky,{});
   M(s,'shop',[0,0,1280,720],[0,0,1672],'가게 차양 위 파란 하늘을 배경으로 대파가 든 가방을 들었다. 바깥에 빨간 토마토가 걸려 있다.');
   if(mode!=='stamp'){
     T(s,'토마토트',12,old?163:133,626,251,124,'#FFFFFF');
     T(s,'접이식 장바구니',45,old?371:339,559,89,42,'#FFFFFF');
   }else{
     T(s,'토마',90,39,463,221,146,'#FFFFFF');
     T(s,'토트',90,219,463,221,146,'#FFFFFF');
     T(s,'접이식 장바구니',85,426,473,87,39,'#FFFFFF');
   }
   say(s,8,'가상의 사용 장면을 보였다. 내용물과 가방 너비를 보고 치수나 무게 한도를 추정할 수 없다.');
  }
}
await D.save(portrait?1:8,{coverRole:portrait?'none':'cover',shareMedia:true});
