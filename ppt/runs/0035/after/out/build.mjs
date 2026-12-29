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
const dark='#071517',sun='#FFDE28',milk='#FFF8D5';
const fmt=(n,c=milk,alignment='center')=>style(n,c,{alignment,verticalAlignment:'middle',wrap:'none'});
const T=(s,name,copy,area,...args)=>text(s,name,copy,box(...area),fmt(...args));
const spread=layout('날개와 바다',{});
const field=layout('손가락으로 고르기',{
  Title:[box(27,524,594,104),fmt(54,milk)],
  Subtitle:[box(659,524,594,104),fmt(54,milk)]
});
const record=layout('촬영 기록',{});
const wide=(s,key,caption,region)=>photo(s,sea,key,caption,box(0,0,1280,720),region);
function title(s,color) {
  const bounds=[[26,58,209,242],[188,198,234,250],[862,198,234,250],[1045,58,209,242]];
  [...'날개사이'].forEach((a,i)=>T(s,'제목 '+(i+1),a,bounds[i],140,color));
}
function film(s,key,id,cx,cy,w){
  const [x,y,,,alt]=poses[id],h=w*114/296;
  photo(s,plate,key,alt,box(cx-w/2,cy-h/2,w,h),[x,y,296]);
}
function pair(s,key) {
  for(const [label,id,cx] of [['하나',13,314],['둘',10,966]]){
    film(s,key+' '+label,id,cx,384,628);
  }
}
function capture(s,key,i,tone,date){
  const cx=226+i*414,id=[3,8,10][i],label=['첫 번째','두 번째','세 번째'][i];
  T(s,key+' 차례 '+i,label,[cx-191,130,382,91],40,tone);
  film(s,key+' 사진 '+i,id,cx,306,382);
  T(s,key+' 나라 '+i,poses[id][3],[cx-191,390,382,68],31,tone);
  T(s,key+' 날짜 '+i,poses[id][2],[cx-191,454,382,76],33,date);
}
{
  const s=spread(dark,{});
  wide(s,'날개 사이','알래스카 앞바다. 새들 사이로 혹등고래의 꼬리가 보인다.',[356,290,2496]);
  title(s,sun);
  notes(s,[
    '[0:00~0:17] “알래스카 앞바다예요. 날개들 사이에 숨은 꼬리, 보이나요?”',
    '[6초 손을 내리고 기다린다.] [화면 가운데 물 위의 검은 꼬리를 짚는다.] “여기, 혹등고래예요!” [손을 내리며 넘긴다.]'
  ],sky);
}
{
  const s=spread(dark,{});
  film(s,'남아공에서 처음 본 꼬리',3,640,360,1280);
  T(s,'새 관찰','2011년 남아공, 새로운 관찰',[23,6,1234,96],37,milk);
  T(s,'기억할 것','이 무늬를 기억할 수 있나요?',[23,610,1234,97],43,sun);
  notes(s,[
    '[0:17~0:33] “알래스카 고래와 같은지는 몰라요. 남아공에서 새로 시작해요. 이 무늬를 기억하세요.”',
    '[꼬리 아랫면 양쪽을 손으로 넓게 짚는다.] [4초 기다린다.] [손을 내리고 넘긴다.]'
  ],[...paper,'그림 1의 3번. 2011년 11월 12일 남아공 남대서양에서 촬영했다. 첫 장면의 혹등고래가 이 개체인지 알 수 없다.']);
}
{
  const s=field(dark,{Title:'하나',Subtitle:'둘'});
  pair(s,'보기');
  T(s,'질문','어느 쪽이 방금 본 고래일까요?',[12,45,1256,159],62,sun);
  notes(s,[
    '[0:33~0:49] [왼쪽과 오른쪽을 차례로 가리킨다.] “왼쪽이면 손가락 하나, 오른쪽이면 둘을 들어 주세요.”',
    '[7초 양쪽 답을 기다린다.] “골랐나요?” [손이 올라오면 넘긴다.]'
  ],[...paper,'왼쪽은 13번, 2021년 9월 7일 남아공 남대서양에서 촬영한 IBJ-4443. 오른쪽은 10번, 2018년 8월 17일 브라질 남대서양에서 촬영한 IBJ-6128.']);
}
{
  const s=field(dark,{Title:'하나'});
  pair(s,'대조');
  film(s,'비교할 남아공의 꼬리',3,640,131,584);
  T(s,'기억 왼쪽','처음 본',[0,60,348,130],52,milk);
  T(s,'기억 오른쪽','꼬리',[932,60,348,130],52,milk);
  T(s,'정답','둘!',[659,524,594,104],54,sun);
  T(s,'하나의 단서','점이 드물어요',[8,620,612,83],32,milk);
  T(s,'둘의 단서','양쪽에 검은 점이 모였어요',[659,620,612,83],32,sun);
  notes(s,[
    '[0:49~1:13] “정답은 둘! 가운데는 둘 다 검죠. 양쪽 밝은 곳에 모인 점을 보세요.”',
    '[위와 오른쪽 아래 사진의 왼쪽 점 무리, 이어서 오른쪽 점 무리를 짚는다.] [3초 기다린다.] [왼쪽 아래 사진을 짚는다.] “하나는 점이 드물죠?”',
    '“점 하나로는 몰라요. 컴퓨터가 후보를 찾고 숙련된 관찰자가 짝을 확인했어요.” [위와 오른쪽 아래를 함께 짚고 넘긴다.]'
  ],[...paper,'위 3번과 오른쪽 아래 10번은 IBJ-6128, 왼쪽 아래 13번은 IBJ-4443이다. 촬영 각도와 빛이 다르다. 점 하나로 개체를 확정하지 않는다. 후보를 자동으로 찾은 뒤 사람이 확인한 방법은 논문 3쪽 Data analysis에 있다.']);
}
{
  const s=record(sun,{});
  T(s,'기록의 주인','한 마리, 세 번의 기록',[0,2,1280,126],58,dark);
  for(const i of [0,1,2]) capture(s,'기록',i,dark,dark);
  T(s,'개체 번호','이 고래의 번호는 IBJ-6128',[0,559,1280,107],39,dark);
  notes(s,[
    '[1:13~1:28] [양 끝에서 가운데 사진으로 손을 모은다.] “사이에 한 장 더 있네요. 남아공 두 번, 브라질 한 번.”',
    '[아래 번호를 짚는다.] “셋 다 이 번호의 한 마리예요. 뒤의 두 장을 보세요.” [2초 두 번째와 세 번째를 짚으며 기다린다.] [그대로 넘긴다.]'
  ],[...paper,'표 1과 그림 1의 3번, 8번, 10번은 모두 IBJ-6128. 왼쪽부터 2011년 11월 12일 남아공 남대서양, 2017년 11월 13일 남아공 남서인도양, 2018년 8월 17일 브라질 남대서양에서 촬영한 기록이다.']);
}
{
  const s=record(dark,{});
  for(const i of [1,2]) capture(s,'날짜 비교',i,milk,sun);
  T(s,'두 날짜','두 촬영일 사이',[26,184,400,84],35,milk);
  T(s,'간격','277일',[18,262,416,200],122,sun);
  T(s,'알 수 없는 것','어느 길로 며칠을 헤엄쳤는지는 사진에 없어요.',[0,565,1280,98],36,milk);
  notes(s,[
    '[1:28~1:46] [가운데 남아공 날짜부터 오른쪽 브라질 날짜까지 짚는다.] “두 번째 남아공 사진과 브라질 사진, 두 촬영일 사이가 이백칠십칠 일이에요.”',
    '[2초 두 날짜를 보며 기다린다.] “어느 길로 며칠을 헤엄쳤는지는 몰라요.” [손을 내려 여백을 보이다 넘긴다.]'
  ],[...paper,'IBJ-6128의 8번 촬영일 2017년 11월 13일과 10번 촬영일 2018년 8월 17일의 차이가 277일이다. 3번은 이 계산에 쓰지 않았다. 두 관측으로 실제 이동 경로나 이동 시간을 정할 수 없다.']);
}
{
  const s=spread(dark,{});
  wide(s,'첫 사진 속 하늘','첫 장면의 하늘에서 두 새가 나란히 날개를 편다. 이 장면에는 꼬리가 없다.',[921,262,664]);
  title(s,dark);
  notes(s,[
    '[1:46~2:00] [가운데 두 새를 짚는다.] “처음 그 새들이에요. 날개 사이엔 꼬리가 있었죠. 두 사진 사이엔?”',
    '[3초 기다린다.] [가운데 빈 곳에서 손을 뗀다.] “고래만 아는 길.” [마지막 화면을 남기고 끝낸다.]'
  ],[...sky,'첫 사진의 하늘만 잘라 확대했다. 남아공과 브라질 두 촬영 사이의 경로를 그린 장면이 아니다.']);
}
await D.save(7,{shareMedia:true});
