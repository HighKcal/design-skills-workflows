import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [dest,brief]=process.argv.slice(2);
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const D=await photographicDeck('Yeon Sung',dest);
const {text,notes,photo,layout,style}=D;
const image=async(name,w,h,hash)=>{
  const blob=await fs.readFile(path.join(brief,name));
  assert.equal(createHash('sha256').update(blob).digest('hex'),hash);
  return {blob,w,h};
};
const sea=await image('birds.jpg',3008,2000,'00546e03a7cc7f325860792a8d387919f293ebba2b98d836fe658fae5ff96bb5');
const plate=await image('f1-000.jpg',2008,2040,'5e700566b743351b8de28ead356141ac0a79c6bbe72463b44696edb542af15b2');
const sky=[
  'Dr. Phillip Clapham, NMFS/AKFSC/NMML, NOAA Photo Library. Anim1019. https://www.flickr.com/photos/noaaphotolib/5019904553/',
  'CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ · 알래스카 어널래스카섬 앞바다의 사진 일부를 잘랐다. 남아공과 브라질의 연구에서 쓰인 관찰 사진에 포함되지 않는다.'
];
const paper=[
  'Ramos et al., Scientific Reports 13, 4621 (2023), Fig. 1, Table 1. https://doi.org/10.1038/s41598-023-31358-5',
  '© The Author(s) 2023. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · 사진 부분을 잘라 재배열하고 한글로 표기했다.',
  '논문 감사의 글에 사진 이용과 관련해 David Hurwitz와 Rodrigo A. Martinez Catalan을 명시했다.'
];
const poses={
  3:[920,1468,'2011. 11. 12.','남아공','가운데가 검고 밝은 양쪽에 작은 검은 점이 무리 지어 있다.'],
  8:[1223,1467,'2017. 11. 13.','남아공','양쪽에 반점이 있고 전체가 짙은 푸른빛으로 보인다.'],
  10:[1530,1469,'2018. 8. 17.','브라질','밝은 양쪽에 작은 검은 점이 무리 지어 있고 가운데가 검다.'],
  13:[1673,1132,'2021. 9. 7.','남아공','가운데가 검고 밝은 양쪽에는 점이 드물다.']
};

const dark='#07151D',sun='#FFDD36',milk='#FFFAE6',ice='#B9DEEC';
const fmt=(n,c=milk,alignment='center')=>style(n,c,{alignment,verticalAlignment:'middle',wrap:'none'});
const T=(s,name,copy,area,...args)=>text(s,name,copy,box(...area),fmt(...args));
const spread=layout('바다',{});
function film(s,key,id,cx,cy,w){
  const [x,y,,,alt]=poses[id],h=w*114/296;
  photo(s,plate,key,alt,box(cx-w/2,cy-h/2,w,h),[x,y,296]);
}
const field=layout('물음과 발견',{Title:[box(24,27,1232,169),fmt(57,sun)]});
function pair(s,key){
  for(const [id,cx,where] of [[8,216,'남아공 두 번째'],[10,1064,'브라질']]){
    film(s,key+' '+where,id,cx,425,432);
    T(s,key+' 촬영지 '+id,where,[cx-210,250,420,88],37,milk);
    T(s,key+' 촬영일 '+id,poses[id][2],[cx-210,516,420,88],36,milk);
  }
}
{
  const s=spread(dark,{});
  photo(s,sea,'알래스카에서 찾기','알래스카 앞바다를 메운 바닷새들 사이로 혹등고래의 꼬리 하나가 솟았다.',box(0,0,1280,720),[80,155,2860]);
  T(s,'제목 앞','날개',[38,52,448,219],144,sun);
  T(s,'제목 뒤','사이',[794,52,448,219],144,sun);
  notes(s,[
    '[0:00~0:16] “알래스카 앞바다예요. 날개들 사이에 숨은 꼬리를 찾았나요?”',
    '[5초 기다린다.] [수평선 바로 아래 가운데를 짚는다.] “저기, 혹등고래예요!” [손을 내리고 넘긴다.]'
  ],sky);
}
{
  const s=spread(dark,{});
  film(s,'남아공 첫 관찰',3,640,360,1280);
  T(s,'장면 전환','남아공에서 새로 시작해요',[28,0,1224,108],40,milk);
  T(s,'관찰할 곳','이 꼬리의 무늬를 기억해요',[28,609,1224,107],48,sun);
  notes(s,[
    '[0:16~0:33] “알래스카 사진은 여기까지. 이제 남아공에서 새 관찰을 시작해요.”',
    '[왼쪽과 오른쪽 끝을 차례로 짚는다.] “이 꼬리의 양쪽 무늬를 기억해요.” [4초 기다린다.] [손을 거두고 넘긴다.]'
  ],[...paper,'그림 1의 사진 3. IBJ-6128을 2011년 11월 12일 남아공 남대서양에서 촬영했다. 알래스카 장면과 개체를 연결할 근거는 없다.']);
}
{
  const s=field(dark,{Title:'어느 쪽이 방금 본 고래일까요?'});
  for(const [key,id,cx] of [['하나',13,315],['둘',10,965]]){
    film(s,'보기 '+key,id,cx,353,630);
    T(s,'손가락 '+key,key,[cx-200,492,400,172],83,milk);
  }
  notes(s,[
    '[0:33~0:50] “방금 본 고래는 어느 쪽일까요?” [왼쪽과 오른쪽을 같은 박자로 짚는다.] “왼쪽은 손가락 하나, 오른쪽은 둘!”',
    '[7초 기다린다.] “골랐나요?” [손가락을 든 채로 다음 장을 보도록 넘긴다.]'
  ],[...paper,'왼쪽은 사진 13, 2021년 9월 7일 남아공 남대서양의 IBJ-4443. 오른쪽은 사진 10, 2018년 8월 17일 브라질 남대서양의 IBJ-6128. 관객이 고르기 전에는 번호와 촬영지를 읽지 않는다.']);
}
{
  const s=spread(dark,{});
  film(s,'기억한 무늬',3,846,184,868);
  film(s,'두 번째 보기의 무늬',10,846,536,868);
  T(s,'기준','기억한 꼬리',[3,121,406,122],45,milk);
  T(s,'발견할 곳','양쪽에 모인',[3,262,406,85],45,milk);
  T(s,'대조할 무늬','검은 점들',[3,347,406,87],51,milk);
  T(s,'정답','둘!',[3,454,406,203],120,sun);
  notes(s,[
    '[0:50~1:12] “정답은 둘! 두 보기 모두 가운데는 검었죠?” [위아래 꼬리의 왼쪽 밝은 부분부터, 이어서 오른쪽을 나란히 짚는다.] “이 두 꼬리는 양쪽에 모인 점들까지 닮았어요.”',
    '[3초 기다린다.] “컴퓨터가 찾은 후보를 숙련된 관찰자가 다시 확인했어요.” [손을 거두고 넘긴다.]'
  ],[...paper,'위는 사진 3, 아래는 사진 10. 표 1의 식별 번호는 모두 IBJ-6128이다. 논문 3쪽 Data analysis에 후보 자동 검색과 숙련된 관찰자의 확인이 설명돼 있다. 각도와 빛이 다르며 점 하나만으로 개체를 판정하지 않는다.']);
}
{
  const s=spread(dark,{});
  film(s,'첫 남아공 기록',3,640,150,432);
  T(s,'첫 촬영지','남아공 첫 번째',[430,0,420,66],33,milk);
  T(s,'첫 촬영일',poses[3][2],[430,237,420,71],33,milk);
  pair(s,'세 기록');
  T(s,'개체 수','한 마리',[435,327,410,132],67,sun);
  T(s,'개체 번호','IBJ-6128',[435,458,410,94],39,sun);
  notes(s,[
    '[1:12~1:29] [위 사진부터 왼쪽 아래, 오른쪽 아래 순으로 짚는다.] “남아공에서 두 번, 브라질에서 한 번 찍혔어요.”',
    '[가운데 번호를 짚는다.] “사진은 세 장, 고래는 한 마리예요. 이 번호가 고래의 이름표죠.” [3초 기다린다.] [왼쪽 아래 사진에 손을 두고 넘긴다.]'
  ],[...paper,'사진 3, 8, 10은 모두 IBJ-6128이다. 위는 2011년 11월 12일 남아공 남대서양, 왼쪽 아래는 2017년 11월 13일 남아공 남서인도양, 오른쪽 아래는 2018년 8월 17일 브라질 남대서양이다.']);
}
{
  const s=field(dark,{Title:'두 촬영일 사이'});
  pair(s,'날짜 비교');
  T(s,'촬영일 차이','277일',[435,307,410,218],132,sun);
  T(s,'사진의 한계','얼마나 오래 헤엄쳤는지는 알 수 없어요.',[36,616,1208,87],35,ice);
  notes(s,[
    '[1:29~1:45] [왼쪽의 2017년과 오른쪽의 2018년을 차례로 짚는다.] “이천십칠 년 남아공 사진과 이듬해 브라질 사진. 찍은 날은 이백칠십칠 일 차이예요.”',
    '[가운데 숫자를 짚는다.] “헤엄친 시간은 몰라요.” [2초 기다린다.] [손을 내리고 넘긴다.]'
  ],[...paper,'사진 8과 10의 촬영일인 2017년 11월 13일과 2018년 8월 17일의 차는 277일이다. 이 차이로 실제 이동에 걸린 시간은 계산할 수 없다.']);
}
{
  const s=spread(dark,{});
  for(const [id,dx,off,part] of [[8,0,3,'왼쪽'],[10,976,217,'오른쪽']]){
    const [x,y]=poses[id];
    photo(s,plate,'꼬리의 '+part+' 끝',poses[id][3]+'에서 찍은 사진의 '+part+' 꼬리 끝을 확대했다. 밝은 부분에 검은 점이 모여 있다.',box(dx,141,304,437),[x+off,y,79]);
    T(s,'촬영지와 해 '+part,id===8?'2017년 남아공':'2018년 브라질',[dx,580,304,78],26,ice);
  }
  T(s,'제목','날개 사이',[307,150,666,224],119,sun);
  T(s,'물음','그사이, 어느 길로 갔을까요?',[306,389,668,79],36,milk);
  T(s,'답','두 사진만으론 알 수 없어요.',[306,470,668,74],32,ice);
  notes(s,[
    '[1:45~2:00] [왼쪽과 오른쪽 꼬리 끝 사이를 가리킨다.] “그사이 어디를 지났을까요?” [3초 기다린다.] “사진엔 그 길이 없어요.”',
    '[관객을 바라본다.] “두 날개 사이엔 또 어떤 바다가 있었을까요?” [마지막 화면을 남기고 마친다.]'
  ],[...paper,'사진 8에서 왼쪽 끝, 사진 10에서 오른쪽 끝을 각각 잘라 확대했다. 모두 IBJ-6128이다. 표 1의 두 촬영 기록만으로는 그사이의 이동 경로와 실제 이동 시간을 알 수 없다.']);
}
await D.save(7,{shareMedia:true});
