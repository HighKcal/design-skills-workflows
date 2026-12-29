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
const field=layout('관찰',{Title:[box(24,20,1232,162),fmt(58,sun)]});
const birds=(s,key,region)=>photo(s,sea,key,'알래스카 앞바다. 수많은 바닷새 사이로 혹등고래의 꼬리가 보인다.',box(0,0,1280,720),region);
// Keep each whole photograph of the underside of a fluke. None is mirrored.
function film(s,key,id,cx,cy,w){
  const [x,y,,,alt]=poses[id],h=w*114/296;
  photo(s,plate,key,alt,box(cx-w/2,cy-h/2,w,h),[x,y,296]);
}
const log=(s,key,id,cx,cy,tone=dark)=>{
  T(s,key+' 곳',poses[id][3],[cx-194,cy,388,69],33,tone);
  T(s,key+' 날',poses[id][2],[cx-194,cy+66,388,58],27,tone);
};
{
  const s=spread(dark,{});
  birds(s,'날개 사이',[356,290,2496]);
  const pos=[[22,42,227,232],[201,180,250,222],[830,180,233,222],[1016,30,238,232]];
  [...'날개사이'].forEach((a,i)=>T(s,'제목 '+(i+1),a,pos[i],135,sun));
  notes(s,[
    '[0:00~0:17] “알래스카 앞바다입니다. 날개처럼 보이는 꼬리를 찾아보세요.”',
    '[4초 손을 내리고 기다린다.] [한가운데를 짚는다.] “혹등고래가 잠수합니다.” [넘긴다.]'
  ],sky);
}
{
  const s=spread(dark,{});
  film(s,'첫 만남',3,640,357,494);
  T(s,'첫해','2011년',[32,256,341,198],67,sun);
  T(s,'첫 바다','남아공',[907,256,341,198],67,sun);
  T(s,'질문','이 꼬리를 기억할 수 있을까요?',[25,550,1230,99],36,milk);
  notes(s,[
    '[0:17~0:34] “이제 남아공에서 찍은 혹등고래를 볼게요. 꼬리 아랫면의 무늬를 기억해 두세요.”',
    '[4초 두 끝을 가리킨다.] [사진을 가리키던 손을 거두고 넘긴다.]'
  ],[...paper,'사진 3번. 남아공 서쪽 남대서양에서 2011년 11월 12일에 촬영했다.']);
}
{
  const s=field(dark,{Title:'어느 쪽이 아까 본 고래일까요?'});
  for(const [key,id,cx] of [['하나',13,335],['둘',10,945]]){
    film(s,'후보 '+key,id,cx,352,502);
    T(s,'후보 이름 '+key,key,[cx-152,477,304,146],69,milk);
  }
  notes(s,[
    '[0:34~0:50] “왼쪽이면 손가락 하나, 오른쪽이면 둘을 들어 주세요.”',
    '[7초 양쪽 답을 살핀다.] “골랐나요?” [넘긴다.]'
  ],[...paper,'왼쪽은 13번, 오른쪽은 10번. 답을 먼저 읽지 않는다.']);
}
{
  const s=field(dark,{Title:'양쪽에 검은 점이 모여 있어요'});
  for(const [key,id,cx] of [['처음',3,335],['둘',10,945]]){
    film(s,'다시 만난 '+key,id,cx,352,502);
    T(s,'대조 이름 '+key,key,[cx-152,477,304,146],69,id===10?sun:milk);
  }
  notes(s,[
    '[0:50~1:11] “두 손가락을 드셨나요? 양쪽 밝은 곳에 작은 검은 점들이 모여 있죠.”',
    '[3초 두 사진 왼쪽 끝의 반점을 차례로 짚는다.] “기계가 짝을 찾고 훈련받은 사람이 확인했어요.” [넘긴다.]'
  ],[...paper,'3번과 10번 모두 IBJ-6128. 연구 방법 3쪽 Data analysis. 화면에서 본 인상만으로 개체를 확정할 수 없다.']);
}
{
  const s=spread(sun,{});
  T(s,'횟수','세 장에 한 마리',[45,32,1190,155],78,dark);
  for(const [k,id] of [3,8,10].entries()){
    const cx=226+k*414;
    film(s,'기록 '+(k+1),id,cx,306,382);
    log(s,'기록 '+(k+1),id,cx,400);
  }
  T(s,'개체 번호','IBJ-6128',[380,582,520,95],36,dark);
  notes(s,[
    '[1:11~1:28] “두 사진 사이에 한 장이 더 있어요.”',
    '[가운데를 짚는다.] “남아공에서 두 번, 브라질에서 한 번 찍힌 고래입니다.” [세 사진을 짚고 넘긴다.]'
  ],[...paper,'왼쪽부터 3번, 8번, 10번. 모두 IBJ-6128. 8번은 남아공 동쪽 인도양에서 찍었다.']);
}
{
  const s=spread(dark,{});
  for(const [id,cx] of [[8,232],[10,1048]]){
    film(s,'촬영 '+id,id,cx,308,373);
    log(s,'다시 '+id,id,cx,410,milk);
  }
  T(s,'사이','277일',[426,215,428,186],113,sun);
  notes(s,[
    '[1:28~1:45] [양쪽 촬영일을 짚는다.] “남아공에서 두 번째로 찍고 브라질에서 다시 찍기까지 이백칠십칠 일이 흘렀어요.”',
    '[3초 기다렸다가 넘긴다.]'
  ],[...paper,'8번과 10번의 촬영일 차. 2017년 11월 13일부터 2018년 8월 17일까지 277일이다.']);
}
{
  const s=spread(dark,{});
  birds(s,'다시 알래스카',[507,482,2184]);
  T(s,'끝말 왼쪽','그',[38,199,372,273],167,sun,'right');
  T(s,'끝말 오른쪽','사이',[855,199,408,273],167,sun,'left');
  notes(s,[
    '[1:45~2:00] “그사이 어느 길로, 며칠을 헤엄쳤을까요?”',
    '[3초 기다린다.] “사진만으로는 알 수 없어요.” [첫 장의 꼬리를 짚고 끝낸다.]'
  ],[...sky,...paper,'이 화면은 첫 장과 같은 알래스카 사진. 표 1은 세 번 관찰한 장소와 시기를 제시한다.']);
}
await D.save(7,{shareMedia:true});
