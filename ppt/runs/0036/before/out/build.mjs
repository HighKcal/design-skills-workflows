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
const ink='#061923',flash='#FFDE34',ivory='#FFF6D5';
const fmt=(n,c=ivory,alignment='center')=>style(n,c,{alignment,verticalAlignment:'middle',wrap:'none'});
const T=(s,name,copy,area,...args)=>text(s,name,copy,box(...area),fmt(...args));
const spread=layout('바다',{});
const field=layout('관찰',{Title:[box(16,20,1248,136),fmt(54,flash)]});
function film(s,key,id,cx,cy,w){
  const [x,y,,,alt]=poses[id],h=w*114/296;
  photo(s,plate,key,alt,box(cx-w/2,cy-h/2,w,h),[x,y,296]);
}
const pair=(s,cx,id,key,loc)=>{
  film(s,key+' 꼬리',id,cx,321,408);
  T(s,key+' 촬영지',loc,[cx-204,418,408,80],32);
  T(s,key+' 촬영일',poses[id][2],[cx-204,500,408,84],42,flash);
};
const dates='사진 8번은 2017년 11월 13일 남아공 남서인도양, 사진 10번은 2018년 8월 17일 브라질 남대서양에서 촬영했다. 두 사진 모두 IBJ-6128이다. 촬영일 차이는 277일이다.';
{
  const s=spread(ink,{});
  photo(s,sea,'알래스카 앞바다','알래스카 앞바다에서 수많은 바닷새 사이로 혹등고래의 꼬리가 솟아 있다.',box(0,0,1280,720),[356,290,2496]);
  T(s,'제목 앞','날개',[6,275,432,245],146,flash);
  T(s,'제목 뒤','사이',[842,275,432,245],146,flash);
  notes(s,[
    '[0:00~0:17] “알래스카 앞바다예요. 새들 사이에 꼬리가 보이나요?”',
    '[5초 손을 내리고 기다린다.] [두 낱말 사이 수면을 짚는다.] “여기, 혹등고래예요!” [손을 거두고 넘긴다.]'
  ],sky);
}
{
  const s=spread(ink,{});
  film(s,'남아공 첫 사진',3,640,360,1280);
  T(s,'다른 관찰','새로운 관찰, 남아공 앞바다',[15,1,1250,110],37,ivory);
  T(s,'기억할 것','이 꼬리의 무늬를 기억해요',[10,608,1260,110],45,flash);
  notes(s,[
    '[0:17~0:33] “알래스카 사진은 여기까지예요. 이제 남아공에서 찍은 꼬리를 잘 봐요.”',
    '[양쪽 끝을 짚는다.] [4초 기다린다.] “기억했나요?” [사진에서 손을 떼고 넘긴다.]'
  ],[...paper,'사진 3번은 2011년 11월 12일 남아공 남대서양에서 촬영했다. 첫 장의 고래와 같은 개체인지 이 자료로 알 수 없다.']);
}
{
  const s=field(ink,{Title:'방금 본 고래는 어느 쪽일까요?'});
  for(const [key,id,cx] of [['하나',13,312],['둘',10,968]]){
    film(s,'보기 '+key,id,cx,337,624);
    T(s,'손가락 '+key,key,[cx-294,475,588,173],88);
  }
  notes(s,[
    '[0:33~0:49] [양쪽 보기를 차례로 짚는다.] “왼쪽이면 손가락 하나, 오른쪽이면 둘을 들어요.”',
    '[7초 손을 내리고 반응을 기다린다.] “골랐나요?” [관객이 손을 든 채로 넘긴다.]'
  ],[...paper,'왼쪽은 사진 13번, 오른쪽은 사진 10번이다. 촬영 각도와 빛이 다르다.']);
}
{
  const s=spread(ink,{});
  film(s,'처음 본 무늬',3,844,177,872);
  film(s,'다시 찾은 무늬',10,844,543,872);
  T(s,'앞의 사진','처음 본 꼬리',[8,118,392,114],45);
  T(s,'단서','양쪽에 모인 검은 점',[8,307,392,106],32,flash);
  T(s,'정답','둘!',[8,434,392,205],112,flash);
  notes(s,[
    '[0:49~1:12] [아래를 가리킨다.] “정답은 둘! 양쪽 밝은 곳에 검은 점들이 모여 있죠?”',
    '[3초 위아래 사진 왼쪽의 점 무리를 번갈아 짚으며 기다린다.] “한 점만으로는 몰라요. 컴퓨터가 고른 후보를 숙련된 관찰자가 다시 확인했어요.” [오른쪽 점들도 짚고 넘긴다.]'
  ],[...paper,'위는 사진 3번, 아래는 10번이다. 두 사진은 같은 개체 IBJ-6128이다. 13번도 가운데가 검지만 양쪽 점이 드물다. 논문 3쪽 Data analysis에서 자동으로 찾은 후보를 사람이 재확인한 과정을 설명한다. 점 하나로 개체를 확정할 수 없다.']);
}
{
  const s=spread(ink,{});
  T(s,'한 마리','세 번 찍힌 한 마리',[18,7,1244,124],62,flash);
  T(s,'개체 번호','IBJ-6128',[18,133,1244,83],39);
  pair(s,204,3,'처음','첫 번째 남아공 사진');
  pair(s,640,8,'다음','두 번째 남아공 사진');
  pair(s,1076,10,'다시','브라질 사진');
  notes(s,[
    '[1:12~1:28] [맨 위 개체 번호를 짚는다.] “이 고래의 번호예요. 두 사진 사이에 한 장이 더 있어요.”',
    '[가운데를 짚는다.] “남아공에서 또 찍혔죠.” [3초 기다린다.] [가운데와 오른쪽을 짚고 넘긴다.]'
  ],[...paper,'왼쪽 사진 3번도 IBJ-6128이다. 2011년 11월 12일 남아공 남대서양에서 촬영했다.',dates]);
}
{
  const s=spread(ink,{});
  pair(s,204,8,'두 번째','두 번째 남아공 사진');
  pair(s,1076,10,'세 번째','브라질 사진');
  T(s,'기간 뜻','두 촬영일의 차이',[414,157,452,82],36);
  T(s,'기간','277일',[414,241,452,186],125,flash);
  notes(s,[
    '[1:28~1:44] [왼쪽 날짜를 짚는다.] “남아공에서 두 번째로 찍은 날부터” [오른쪽 날짜를 짚는다.] “브라질에서 찍은 날까지, 이백칠십칠 일이에요.”',
    '[2초 두 날짜 사이의 숫자를 짚고 기다린다.] [손을 내리며 넘긴다.]'
  ],[...paper,dates,'출발과 도착을 목격한 날짜가 아니다.']);
}
{
  const s=spread(ink,{});
  for(const [id,x,p,side] of [[8,0,0,'왼쪽'],[10,872,148,'오른쪽']]){
    const [, ,date,place]=poses[id];
    photo(s,plate,place+' 꼬리 일부',date+' '+place+' 사진에서 꼬리의 '+side+' 반을 확대한 모습.',box(x,167,408,408*114/148),[poses[id][0]+p,poses[id][1],148]);
    T(s,'촬영일 '+id,date,[x,500,408,84],42,flash);
  }
  T(s,'제목 위','날개',[418,156,444,165],112,flash);
  T(s,'제목 아래','사이',[418,322,444,165],112,flash);
  T(s,'사진 밖의 시간','어느 길로 며칠을 헤엄쳤는지는 몰라요',[20,592,1240,101],38);
  notes(s,[
    '[1:44~2:00] [두 날짜를 차례로 짚는다.] “그사이 어느 길로, 며칠을 헤엄쳤을까요?”',
    '[3초 가운데를 비워 두고 기다린다.] “이 두 장으론 알 수 없죠.” [제목을 짚는다.] “날개 사이.” [손을 내리고 화면을 남긴 채 끝낸다.]'
  ],[...paper,dates,'왼쪽은 8번 사진의 왼쪽 반, 오른쪽은 10번 사진의 오른쪽 반을 따로 잘라 확대했다. 이 사진들로 경로나 실제 이동 시간을 알 수 없다.']);
}
await D.save(7,{shareMedia:true});
