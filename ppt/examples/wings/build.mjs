import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [dest, version, props, ...extra]=process.argv.slice(2);
assert(dest && !extra.length);
assert((version==='board' && !props) || (['reach','letters','wings'].includes(version) && props));
const brief='research/series12/whales/brief';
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
const log=(s,key,id,cx,cy,tone=dark)=>{
  T(s,key+' 곳',poses[id][3],[cx-194,cy,388,69],33,tone);
  T(s,key+' 날',poses[id][2],[cx-194,cy+66,388,58],27,tone);
};

if(version==='board'){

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

  const shade='#061120';
  const frame=418;
  const height=frame*114/296;
  const sx=[0,431,862],by=298;
  const center=(s,n)=>{
    const [x,y,,,alt]=poses[3];
    photo(s,plate,n+' 관찰 기준',alt,box(sx[1],by,frame,height),[x,y,296]);
  };
  const seaLine=(s,n)=>{
    photo(s,sea,n+' 하늘','첫 장면에서 가져온 하늘. 좌우로 새가 날고 있다.',box(0,0,1280,by-13),[1510,5,1424]);
  };
  const option=(s,n,id,side)=>{
    const [x,y,,,alt]=poses[id];
    photo(s,plate,n+' 선택 '+side,alt,box(sx[side],by,frame,height),[x,y,296]);
  };
  const headline=(s,n,value,size)=>T(s,'하늘의 질문 '+n,value,[210,28,860,200],size,shade);
  const name=(s,i,value,size,tone)=>T(s,'사진 아래 '+i,value,[sx[i],466,frame,144],size,tone);
  const detail=(s,i,value)=>T(s,'사진 설명 '+i,value,[sx[i],608,frame,72],27,milk);
  {
   const s=spread(shade,{});
   seaLine(s,2);
   center(s,2);
   for (const i of [0,2]) photo(s,sea,'막 '+i,'첫 장면 속 알래스카 바다에 내린 새 떼와 햇빛',box(sx[i],by,frame,height),[i===0?28:1760,1235,963]);
   headline(s,2,'남아공의 고래',75);
   name(s,0,'이 무늬',76,sun);
   name(s,2,'기억해요',76,sun);
   name(s,1,'2011. 11. 12.',36,milk);
   notes(s,['[0:17~0:34] “새들 사이에 사진 한 장을 끼웠어요. 남아공에서 찍었어요. 꼬리 무늬를 보세요.”','[가운데 꼬리의 밝은 부분을 짚는다.] [4초 기다린다.] [손을 내리고 넘긴다.]'],[...sky,...paper,'사진 3번. 남아공 서쪽 남대서양에서 2011년 11월 12일에 촬영했다. 구름과 새는 알래스카의 첫 장면에서 발췌했다.']);
  }
  for(const n of [3,4]){
   const s=spread(shade,{});
   seaLine(s,n);
   center(s,n);
   option(s,n,13,0);option(s,n,10,2);
   headline(s,n,n===3?'같은 고래는?':'오른쪽이에요!',80);
   name(s,0,'하나',80,n===3?sun:milk);
   name(s,2,'둘',80,sun);
   name(s,1,'남아공 2011년',39,n===3?milk:sun);
   if(n===3){
    detail(s,0,'왼쪽');detail(s,2,'오른쪽');
    notes(s,['[0:34~0:50] “가운데 짝을 고르세요. 왼쪽은 손가락 하나, 오른쪽은 둘!”','[6초 기다린다.] “손은 그대로!” [넘긴다.]'],[...sky,...paper,'왼쪽은 13번, 가운데는 3번, 오른쪽은 10번.']);
   }else{
    detail(s,0,'점이 드문드문');detail(s,1,'점이 옹기종기');detail(s,2,'점이 옹기종기');
    notes(s,['[0:50~1:11] “손을 내려요. 왼쪽은 점이 드물죠? 가운데와 오른쪽은 어때요?”','[5초 세 꼬리의 왼쪽 밝은 부분을 차례로 짚는다.] “검은 점이 모였죠? 컴퓨터가 찾은 짝을 전문가가 확인했어요.” [넘긴다.]'],[...sky,...paper,'3번과 10번 모두 IBJ-6128. 13번은 IBJ-4443. 연구 방법 3쪽 Data analysis. 화면에서 본 인상만으로 개체를 확정할 수 없다.']);
   }
  }

  for(const n of [5,6]){
   const s=spread(n===5?sun:shade,{});
   if(n===5){
     T(s,'세 번째 사진','세 번 만난 한 마리',[46,19,1188,154],79,shade);
     T(s,'이름','IBJ-6128',[305,172,670,91],39,shade);
   }else{
     seaLine(s,n);
     headline(s,n,'사진을 찍은 날은',57);
   }
   for(const [j,id] of [3,8,10].entries()){
     if(n===6&&j===0)continue;
     const side=n===6&&id===8?0:j;
     option(s,n,id,side);
     name(s,side,poses[id][3],57,n===5?shade:milk);
     T(s,'날짜 '+id,poses[id][2],[sx[side],589,frame,108],36,n===5?shade:sun);
   }
   if(n===6){
     T(s,'간격','277일 차이',[431,279,418,187],63,sun);
     T(s,'행동','헤엄친 시간은요?',[430,465,420,145],34,milk);
   }
   if(n===5){
     notes(s,[
      '[1:11~1:28] “같은 고래를 또 찍었어요.” [가운데 사진을 짚는다.]',
      '“남아공에서 두 번, 브라질에서 한 번.” [위 번호를 짚는다.] “이게 이름표예요.” [4초 가운데와 오른쪽의 날짜를 차례로 짚는다.] [넘긴다.]'
    ],[...paper,'왼쪽부터 3번, 8번, 10번. IBJ-6128을 남아공 남대서양, 남아공 남서인도양, 브라질 남대서양에서 각각 촬영했다.']);
   }else{
     notes(s,[
      '[1:28~1:44] [왼쪽 2017년을 짚는다.] “남아공과 브라질.” [오른쪽 2018년으로 옮긴다.]',
      '“사진은 이백칠십칠 일 간격이에요. 출발한 날도 찍혀 있나요?” [4초 두 손을 펼치고 대답을 기다린다.] [넘긴다.]'
    ],[...paper,...sky,'왼쪽 8번, 오른쪽 10번. 하늘은 알래스카의 첫 장면에서 잘랐다. IBJ-6128의 2017년 11월 13일과 2018년 8월 17일 두 촬영일 차가 277일이다.']);
   }
  }

  {
    const s=spread(shade,{});
    seaLine(s,7);
    const letters=[[224,23],[405,92],[706,92],[887,23]];
    [...'날개사이'].forEach((a,i)=>T(s,'다시 제목 '+(i+1),a,[...letters[i],168,173],93,shade));
    for(const [j,id] of [[0,8],[2,10]]){
     option(s,7,id,j);
     name(s,j,poses[id][3],57,milk);
     T(s,'마지막 날짜 '+id,poses[id][2],[sx[j],589,frame,108],36,sun);
    }
    photo(s,sea,'첫 장면에서 솟은 두 새','첫 장면의 알래스카 하늘. 두 새가 날개를 펼치고 난다.',box(sx[1],by,frame,height),[1028,317,408]);
    T(s,'두 새의 출처','첫 장의 하늘',[431,469,418,133],34,milk);
    notes(s,[
      '[1:44~2:00] [처음 바다의 새가 다시 나타난 자리를 짚는다.] “그사이 어느 길로 며칠을 헤엄쳤을까요?”',
      '[4초 대답을 기다린다.] “이 두 장으론 알 수 없어요.” [가운데를 비워 두고 끝낸다.]'
    ],[...paper,...sky,'왼쪽 8번, 오른쪽 10번. 가운데에는 첫 알래스카 사진에서 자른 두 새가 있다. 이 장면은 관찰 기록과 무관하다. 표 1의 촬영일과 장소만으로 경로나 실제 이동 시간을 알 수 없다.']);
  }

}else{

  const prop=async(name,w,id)=>{
    const blob=await fs.readFile(path.join(props,name+'.png'));
    assert.equal(createHash('sha256').update(blob).digest('hex'),id);
    return {blob,w,h:846,contentType:'image/png'};
  };
  const side=await prop('left',1860,'b70dfe7d3944dd246debefb0b61d0137f068b630efa369e0ac6c777b558f2f0a');
  const top=await prop('above',1859,'d203374231d9c5a6af1481941a556ee6f79a6ed0a1c3865e4eec744177334cef');
  const indigo='#030B28';
  const device='인화지와 손은 OpenAI ImageGen으로 만든 공연 소품이다. 종이에 끼운 연구 사진은 논문 그림 1에서 잘라 원래 비율과 방향으로 배치했다.';
  // The untouched research image sits inside a blank card. Each layer remains a picture.
  function present(s,key,id,w){
    const k=w/884;
    photo(s,top,key+' 소품','화면 위에서 내려온 손이 가로로 긴 종이를 들고 있다.',
      box(640-929.5*k,0,1859*k,846*k),[0,0,1859]);
    if(id)film(s,key+' 사진',id,640,636*k,w);
  }
  function offer(s,key,id,cx,cy,w,right=false){
    const k=w/1050;
    const left=right?1280-cx:cx;
    const cut=1235.5-left/k;
    assert(cut>=0);
    const width=(1840-cut)*k;
    const p=photo(s,side,key+' 소품',(right?'오른':'왼')+'쪽에서 나온 손이 사진 한 장을 들고 있다.',
     box(right?1280-width:0,cy-231*k,width,666*k),[cut,180,1840-cut]);
    // Mirror only the paper and sleeve. The animal is added separately, facing the original way.
    if(right)p.position.merge({horizontalFlip:true});
    film(s,key+' 사진',id,cx,cy,w);
  }

  {
    const s=spread(dark,{});
    birds(s,'날개 사이',[356,290,2496]);
    const pos=[[22,42,227,232],[201,180,250,222],[830,180,233,222],[1016,30,238,232]];
    [...'날개사이'].forEach((a,i)=>T(s,'제목 '+(i+1),a,pos[i],135,sun));
    notes(s,[
      '[0:00~0:16] “알래스카예요. 새들의 날개 사이에서 고래 꼬리를 찾아보세요.”',
      '[5초 손을 내리고 기다린다.] [가운데를 짚는다.] “찾았나요?” [넘긴다.]'
    ],sky);
  }

  {
    const s=spread(indigo,{});
    present(s,'기억',3,416);
    T(s,'첫 문장','남아공',[44,181,237,210],55,sun);
    T(s,'두 번째','2011년',[994,181,260,210],51,sun);
    T(s,'도전','어떤 무늬가 보이나요?',[47,433,1186,148],67,milk);
    T(s,'출발','밝은 곳을 기억해요',[80,583,1120,85],37,sun);
    notes(s,[
      '[0:16~0:33] “이제 다른 사진첩을 볼까요? 남아공에서 찍은 혹등고래예요. 꼬리 무늬를 기억하세요.”',
      '[양쪽 밝은 부분을 짚는다.] [4초 기다린다.] [손을 거두고 넘긴다.]'
    ],[...paper,device,'사진 3번, 2011년 11월 12일 남아공 남대서양. 알래스카에서 본 고래와 같다는 자료는 없다.']);
  }

  for(const found of [false,true]){
    const s=spread(indigo,{}), key=found?'만남':'선택';
    if(found){
      present(s,'처음',3,342);
      T(s,'발견 왼쪽','점이',[15,100,346,186],63,sun);
      T(s,'발견 오른쪽','옹기종기',[918,100,355,186],57,sun);
    }else{
      T(s,'질문','같은 고래는 어느 쪽일까요?',[34,84,1212,171],68,sun);
    }
    for(const [id,cx,side] of [[13,366,false],[10,914,true]]){
      const word=side?'둘':'하나';
      offer(s,key+word,id,cx,421,373,side);
      T(s,key+' 보기 '+word,word,[cx-170,526,340,159],79,found&&side?sun:milk);
    }
    if(found){
      notes(s,[
        '[0:50~1:11] “둘이에요. 손을 내려요. 위와 오른쪽에 검은 점이 모여 있죠?”',
        '[5초 진행자가 위와 오른쪽의 밝은 부분을 짚고 왼쪽 사진의 같은 곳을 짚는다.] “왼쪽은 점이 드물죠. 컴퓨터가 찾은 짝은 전문가가 확인했어요.” [넘긴다.]'
      ],[...paper,device,'위 3번과 오른쪽 10번은 IBJ-6128, 왼쪽 13번은 IBJ-4443. 오른쪽 소품만 좌우로 반전했다.',
        '연구 방법 3쪽 Data analysis. 숙련된 관찰자가 확인했다. 반점 몇 개만 보고 확정할 수 없다.']);
    }else{
      notes(s,[
        '[0:33~0:50] “방금 본 꼬리를 골라요. 왼쪽이면 손가락 하나, 오른쪽이면 둘!”',
        '[6초 두 답을 살핀다.] “손은 그대로!” [넘긴다.]'
      ],[...paper,device,'왼쪽 13번, 오른쪽 10번. 오른쪽 소품만 좌우로 반전했다.']);
    }
  }

  {
    const s=spread(sun,{});
    T(s,'개체','세 번 만난 한 마리',[48,24,1184,156],73,indigo);
    for(const [i,id] of [3,8,10].entries()){
      const cx=232+i*408;
      film(s,'기록 '+id,id,cx,292,368);
      log(s,'기록 '+id,id,cx,397,indigo);
    }
    T(s,'번호','IBJ-6128',[285,563,710,115],43,indigo);
    notes(s,[
      '[1:11~1:28] “같은 고래를 또 찍었어요.” [가운데 사진을 짚는다.]',
      '“남아공에서 두 번, 브라질에서 한 번.” [아래 번호를 짚는다.] “이게 이름표예요.” [4초 가운데와 오른쪽의 날짜를 차례로 짚는다.] [넘긴다.]'
    ],[...paper,'왼쪽부터 3번, 8번, 10번. IBJ-6128을 남아공 남대서양, 남아공 남서인도양, 브라질 남대서양에서 각각 촬영했다.']);
  }

  for(const blank of [false,true]){
    const s=spread(indigo,{}),key=blank?'빈 인화지':'두 날';
    if(blank){
      present(s,key,0,359);
      if(version==='letters'){
        const positions=[[357,176],[461,209],[708,209],[812,176]];
        [...'날개사이'].forEach((a,i)=>T(s,'다시 돌아온 제목 '+i,a,[...positions[i],110,116],58,indigo));
      }else if(version==='wings'){
        const letters=[[17,44],[168,140],[950,140],[1100,44]];
        [...'날개사이'].forEach((a,i)=>T(s,'돌아온 제목 '+(i+1),a,[...letters[i],166,177],98,sun));
      }else{
        T(s,'그','그',[23,95,303,216],110,sun);
        T(s,'사이','사이',[951,95,311,216],110,sun);
      }
    }else{
      T(s,'사이','두 사진은 277일 간격',[47,45,1186,159],69,milk);
      T(s,'두 날짜','헤엄친 시간은요?',[55,194,1170,109],47,sun);
    }
    for(const [id,cx,right] of [[8,366,false],[10,914,true]]){
      offer(s,key+id,id,cx,442,373,right);
      log(s,key+id,id,cx,538,milk);
    }
    if(blank){
      notes(s,[
        '[1:44~2:00] [종이 한가운데에 손으로 큰 물음표를 그린다.] “그사이 어느 길로 며칠을 헤엄쳤을까요?”',
        '[4초 대답을 기다린다.] “이 두 장으론 알 수 없어요.” [가운데를 비워 두고 끝낸다.]'
      ],[...paper,device,'왼쪽 8번, 오른쪽 10번. 오른쪽 소품만 좌우로 반전했다. 위 인화지는 무대에서 던진 질문이다. 표 1의 촬영일과 장소만으로 경로나 실제 이동 시간을 알 수 없다.']);
    }else{
      notes(s,[
        '[1:28~1:44] [왼쪽 2017년을 짚는다.] “남아공과 브라질.” [오른쪽 2018년으로 옮긴다.]',
        '“사진은 이백칠십칠 일 간격이에요. 출발한 날도 찍혀 있나요?” [4초 두 손을 펼치고 대답을 기다린다.] [넘긴다.]'
      ],[...paper,device,'왼쪽 8번, 오른쪽 10번. 오른쪽 소품만 좌우로 반전했다. IBJ-6128의 2017년 11월 13일과 2018년 8월 17일 두 촬영일 차가 277일이다.']);
    }
  }

}

await D.save(7,{shareMedia:true});
