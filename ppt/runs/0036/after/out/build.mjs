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
const spread=layout('바다',{});
const birds=(s,key,region)=>photo(s,sea,key,'알래스카 앞바다. 수많은 바닷새 사이로 혹등고래의 꼬리가 보인다.',box(0,0,1280,720),region);
// Keep each whole photograph of the underside of a fluke. None is mirrored.
function film(s,key,id,cx,cy,w){
  const [x,y,,,alt]=poses[id],h=w*114/296;
  photo(s,plate,key,alt,box(cx-w/2,cy-h/2,w,h),[x,y,296]);
}
const observation=layout('두 꼬리',{
  Title:[box(35,18,1210,165),fmt(55,sun)],
  Left:[box(35,486,557,162),fmt(65,milk),'body'],
  Right:[box(688,486,557,162),fmt(65,milk),'body']
});
const title=(s,offset=0,ink=sun)=>{
  const pos=ink===sun
    ? [[22,42,227,232],[201,180,250,222],[830,180,233,222],[1016,30,238,232]]
    : [[6,42,196,232],[101,180,200,222],[977,180,200,222],[1078,30,196,232]];
  [...'날개사이'].forEach((a,i)=>{
    const [x,y,w,h]=pos[i];
    T(s,'제목 '+(i+1),a,[x,y+offset,w,h],ink===sun?135:119,ink);
  });
};
const height=1280*114/296;
const band=box(0,(720-height)/2,1280,height);
{
  const s=spread(dark,{});
  birds(s,'날개 사이',[356,290,2496]);
  title(s);
  notes(s,[
    '[0:00~0:16] [손을 내린다.] “알래스카 앞바다예요. 이 많은 날개 사이에서 꼬리 하나를 찾아볼까요?”',
    '[5초 기다린다.] [가운데 수면 위를 짚는다.] “저기, 혹등고래예요!” [손을 거두고 넘긴다.]'
  ],sky);
}
{
  const s=spread(dark,{});
  film(s,'남아공에서 처음 본 꼬리',3,640,360,1280);
  T(s,'새 관찰','새로운 관찰은 남아공에서',[36,4,1208,100],44,sun);
  T(s,'기억할 것','이 꼬리의 무늬를 기억해 두세요',[36,606,1208,102],38,milk);
  notes(s,[
    '[0:16~0:33] “알래스카 사진은 여기까지예요. 이제 남아공에서 찍은 꼬리로 새 놀이를 해 봐요.”',
    '[꼬리 아랫면 전체를 짚는다.] “이 무늬를 기억하세요.” [4초 기다린다.] [손을 거두고 넘긴다.]'
  ],[...paper,'그림 1의 3번. 2011년 11월 12일 남아공 남대서양에서 촬영했다. 알래스카 사진과 이 기록이 같은 개체인지 알 수 없다.']);
}
{
  const s=observation(dark,{Title:'방금 본 고래는 어느 쪽일까요?',Left:'하나',Right:'둘'});
  film(s,'왼쪽 보기',13,314,337,628);
  film(s,'오른쪽 보기',10,966,337,628);
  notes(s,[
    '[0:33~0:49] “방금 본 고래는 어느 쪽일까요?” [두 쪽을 차례로 짚는다.] “왼쪽이면 손가락 하나, 오른쪽이면 둘!”',
    '[7초 기다린다.] [관객이 고른 손가락 수를 살핀 뒤 넘긴다.]'
  ],[...paper,'왼쪽은 13번으로 2021년 9월 7일 남아공에서 촬영한 IBJ-4443이다. 오른쪽은 10번으로 2018년 8월 17일 브라질에서 촬영한 IBJ-6128이다.']);
}
{
  const s=observation(dark,{Title:'양쪽에 모인 검은 점을 찾아봐요',Left:'처음 본 꼬리',Right:'정답은 둘!'});
  film(s,'처음 본 무늬',3,314,337,628);
  film(s,'두 손가락으로 고른 무늬',10,966,337,628);
  notes(s,[
    '[0:49~1:11] [두 손가락을 든 뒤 오른쪽을 짚는다.] “정답은 둘! 가운데는 둘 다 검었죠. 하나에는 드물던 점들이 여기엔 양쪽에 모여 있죠?”',
    '[왼쪽 사진과 오른쪽 사진의 왼편 반점을 차례로 짚고, 오른편 무리도 짚는다.] [3초 기다린다.]',
    '“컴퓨터가 고른 짝을 숙련된 관찰자가 다시 확인했어요.” [넘긴다.]'
  ],[...paper,'그림 1의 3번과 10번은 모두 IBJ-6128이다. 13번은 밝은 곳의 점이 드물다. 빛과 각도가 달라 점 하나로 단정할 수 없다. 후보 자동 검색과 사람의 재확인은 논문 3쪽 Data analysis에 나온다.']);
}
const places={3:'남아공 첫 번째',8:'남아공 두 번째',10:'브라질'};
{
  const s=spread(sun,{});
  T(s,'만남','한 마리, 세 번의 만남',[40,20,1200,160],75,dark);
  for (const [k,id] of [3,8,10].entries()) {
    const cx=218+k*422;
    film(s,'관찰 기록 '+(k+1),id,cx,288,400);
    T(s,'나라 '+id,places[id],[cx-202,385,404,82],34,dark);
    T(s,'날짜 '+id,poses[id][2],[cx-202,465,404,73],31,dark);
  }
  T(s,'고래 번호','개체 번호  IBJ-6128',[130,555,1020,120],44,dark);
  notes(s,[
    '[1:11~1:28] [양 끝 사진을 짚은 뒤 가운데로 옮긴다.] “두 사진 사이에 한 장이 더 있어요. 남아공에서 두 번째로 찍은 사진이에요.”',
    '[아래 번호를 짚는다.] “세 장 모두 같은 고래라서 번호도 하나예요.” [2초 기다린다.] [가운데와 오른쪽 사진을 짚고 넘긴다.]'
  ],[...paper,'표 1과 그림 1의 3번, 8번, 10번은 모두 IBJ-6128이다. 이 세 기록에서 남아공의 두 촬영지는 차례로 남대서양과 남서인도양이다. 브라질은 남대서양이다.']);
}
{
  const s=spread(dark,{});
  T(s,'무엇을 셌을까요','두 촬영일 사이',[35,147,619,114],54,milk);
  T(s,'두 날의 간격','277일',[20,262,650,318],190,sun);
  for(const [id,cy] of [[8,153],[10,476]]){
    film(s,'촬영 '+id,id,958,cy,524);
    T(s,'나라 '+id,places[id],[696,cy+105,260,73],30,milk,'left');
    T(s,'날짜 '+id,poses[id][2],[964,cy+105,256,73],31,sun,'right');
  }
  notes(s,[
    '[1:28~1:45] [위쪽 남아공 날짜를 먼저 짚는다.] “남아공에서 두 번째로 찍은 날부터,” [아래 브라질 날짜를 짚는다.] “브라질에서 찍은 날까지.”',
    '[왼쪽 숫자를 짚는다.] “두 촬영일 사이가 이백칠십칠 일이에요.” [2초 기다린다.] [손을 내리고 넘긴다.]'
  ],[...paper,'표 1의 8번과 10번. 2017년 11월 13일부터 2018년 8월 17일까지의 날짜 차가 277일이다. 2011년 사진은 이 계산에 포함되지 않는다.']);
}
{
  const s=spread(dark,{});
  photo(s,sea,'두 날개','첫 사진에서 하늘만 보인다. 두 마리 바닷새가 나란히 꼬리처럼 날개를 편다.',band,[1000,291,484]);
  title(s,92,dark);
  T(s,'질문','그사이, 어느 길로 며칠이나 헤엄쳤을까?',[29,607,1222,105],38,sun);
  notes(s,[
    '[1:45~2:00] [가운데 두 새 사이를 짚는다.] “그사이, 어느 길로 며칠이나 헤엄쳤을까요?”',
    '[4초 기다린다.] “그 길도, 헤엄친 시간도 사진만으론 몰라요.” [손을 내리고 이 장면에서 끝낸다.]'
  ],[...sky,...paper,'첫 알래스카 사진의 하늘 부분만 넓게 잘랐다. 새는 제목을 떠올리는 장면이다. 질문은 표 1의 8번과 10번 사이에 관한 것이다. 이 두 기록으로는 이동 경로와 실제 소요 시간을 알 수 없다.']);
}
await D.save(7,{shareMedia:true});
