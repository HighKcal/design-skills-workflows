// Blokker, June 1964. Each photograph stays separately selectable, uncropped in the package.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {box,photographicDeck} from './photographs.mjs';

const [directory,mode]=process.argv.slice(2);
assert(!mode || ['--close','--studies'].includes(mode));
const family='Noto Sans CJK KR Black';
const {text,style,layout,photo,notes,presentation,save}=await photographicDeck(family,directory);
const black='#111112',white='#FFFFFF',blue='#1611EF',pink='#FF5485',cream='#FFF6D9';
const ids={
  "5171": "aa6c27a0-d0b4-102d-bcf8-003048976d84",
  "5172": "aa6c2872-d0b4-102d-bcf8-003048976d84",
  "5173": "aa6c2962-d0b4-102d-bcf8-003048976d84",
  "5176": "aa6c2bba-d0b4-102d-bcf8-003048976d84",
  "5181": "aa6c2fc0-d0b4-102d-bcf8-003048976d84"
};
const source='Jac. de Nijs / Anefo, Nationaal Archief, CC0. https://www.nationaalarchief.nl/onderzoeken/fotocollectie/';
const dateNote='두 차례의 블로커 공연은 Beeld & Geluid와 Oneindig Noord-Holland에서 1964년 6월 6일, 이들 사진의 기록원 날짜 표기는 6월 7일이다. 화면은 연월만 쓴다. 정확한 촬영 간격과 회차는 모른다. https://www.beeldengeluid.nl/tilt/beatles-van-flop-naar-top-2000 https://onh.nl/verhaal/beatles-in-blokker';
const pairNote='기록원의 두 사진 Annotatie 항목에 서로의 번호가 나온다. 같은 두 사람으로 설명한다. 관계, 촬영 간격, 같은 벤치였는지는 전하지 않는다.';
const images={};
for(const n of Object.keys(ids)){
  images[n]={w:n==='5172'?2610:2607,h:n==='5172'?2640:2613,
    blob:await fs.readFile('examples/blokker/916-'+n+'.jpg')};
}
const count=()=>presentation.slides.items.length;
const page=(name,paper=black)=>layout(name+' '+(count()+1),{})(paper,{});
const target=(s,name,copy,frame,size,ink=black,align='left',opts={})=>
  text(s,name,copy,box(...frame),style(size,ink,{alignment:align,wrap:'none',verticalAlignment:'middle',...opts}));
const pic=(s,n,alt,rect,cut)=>photo(s,images[n],'916-'+n+' '+count()+' '+s.images.items.length,alt,box(...rect),cut);
const line=(s,cue,src,other=[])=>notes(s,[cue],[...src.map(n=>'916-'+n+' — '+source+ids[n]),...other]);
const full=[0,0,1280,720];
const empty='비틀스 공연 전 경매장. 몇 사람이 줄지어 앉았고 뒤로 긴 벤치가 이어진다.';
const dance='벤치 위에서 두 사람이 팔을 벌린 채 춤춘다. 왼쪽은 구두를 신었고 오른쪽은 맨발이다.';
const rest='나란히 누운 두 관객. 맨발이 왼쪽으로, 구두가 오른쪽으로 향한다.';

function opener(cue){
  const s=page('벤치의 용도');
  pic(s,5173,empty,full,[470,601,2090]);
  // The type grows toward the viewer, following the diagonals in the empty rows.
  const letters=[[266,60,102],[411,99,109],[564,144,114],[789,201,133],[974,255,148]];
  for(const [i,t] of [...'벤치의용도'].entries()){
    const [x,y,size]=letters[i];
    target(s,'제목 '+i,t,[x,y,242,254],size,blue);
  }
  line(s,cue,[5173],[dateNote]);
}
function seated(cue){
  const s=page('앉다',blue);
  pic(s,5173,'벤치에 앉은 관객들.',[0,0,1280,474],[624,1324,1644]);
  target(s,'Title','앉다',[39,468,626,244],143,white);
  target(s,'때','1964년 6월',[744,545,479,67],29,white,'right');
  target(s,'장소','네덜란드 블로커',[661,608,562,69],29,white,'right');
  line(s,cue,[5173],[dateNote]);
}
function crowd(){
  const musicians=page('무대에서 본 객석');
  pic(musicians,5171,'무대 뒤에서 본 연주자 둘의 등 너머로 객석이 가득 보인다.',full,[63,300,2528]);
  line(musicians,cues[2],[5171],[dateNote]);
  const fans=page('객석의 사람들');
  pic(fans,5176,'모자를 쓴 관객의 셔츠에 비틀스 배지가 보인다.',full,[735,727,1768]);
  line(fans,cues[3],[5176],[dateNote,'연주자 쪽에서 본 사진과 별도로 촬영한 사진이다. 두 장에 같은 관객이 있는지는 알 수 없다.']);
}
const upright=[[30,371,1620],[1529,682,1080]];
const horizontal=[0,1112,2607];
function dancers(cue){
  const s=page('춤추다',blue);
  pic(s,5172,'구두를 신고 벤치를 딛고 두 팔을 벌린 왼편 관객.',[0,0,540,720],upright[0]);
  pic(s,5172,'맨발로 춤추는 오른편 관객.',[740,0,540,720],upright[1]);
  for(const [i,t] of [...'춤추다'].entries())target(s,'글자 '+i,t,[541,18+223*i,197,220],129,white,'center');
  line(s,cue,[5172],['한 사진의 왼쪽 인물과 오른쪽 인물을 다른 배율로 꺼냈다. 두 개체에서 자르기를 풀어 한 장면임을 확인할 수 있다.']);
}
function lying(cue){
  const s=page('눕다',blue);
  pic(s,5181,rest,[0,251,1280,469],horizontal);
  for(const [i,t]of [...'눕다'].entries())target(s,'글자 '+i,t,[i*1032,0,245,240],148,white,'center');
  line(s,cue,[5181,5172],[pairNote,dateNote]);
}
function feet(v,cue){
  const s=page(v?'맨발과 구두':'구두와 맨발',blue);
  const cuts=v?[[437,996,585],[1875,1456,726]]:[[825,1935,764],[1660,1590,698]];
  const name=v?['맨발','구두']:['구두','맨발'];
  for(const i of [0,1]){
    pic(s,v?5181:5172,name[i]+'을 가까이 본 모습.',[i*651,136,629,447],cuts[i]);
    target(s,'Title '+i,name[i],[i*640+20,i===v?1:582,600,133],74,white,'center');
  }
  line(s,cue,[v?5181:5172]);
}


function glimpse(v,cue){
  const s=page('같은 위치에서 만나는 발',blue);
  if(!v){
    const strip=(x,cut,alt)=>{
      const [a,b,w]=cut;
      pic(s,5172,alt,[x,486,540,234],[a,b+486*w/540,w]);
    };
    strip(0,upright[0],'구두가 벤치를 딛는 모습.');
    strip(740,upright[1],'맨발이 벤치를 딛는 모습.');
    target(s,'왼쪽','구두',[13,194,522,281],129,white,'center');
    target(s,'오른쪽','맨발',[742,194,520,281],129,white,'center');
  }else{
    const strip=(rec,alt)=>{
      const scale=horizontal[2]/1280;
      const [x,y,w]=rec;
      pic(s,5181,alt,rec,[x*scale,horizontal[1]+(y-251)*scale,w*scale]);
    };
    strip([0,251,613,156],'맨발이 왼쪽 끝으로 뻗은 장면.');
    strip([1036,390,244,330],'구두가 오른쪽으로 뻗은 장면.');
    target(s,'왼쪽','맨발',[164,39,399,201],103,white,'center');
    target(s,'오른쪽','구두',[594,396,411,287],103,white,'center');
  }
  line(s,cue,[v?5181:5172]);
}

// The baseline follows one of the actual rows of benches.
function cover(v,cue){
  const s=page('벤치의 용도',v===2?pink:v===4?cream:blue);
  if(v===0){
    pic(s,5173,empty,full,[0,368,2607]);
    for(const [i,t] of [...'벤치의용도'].entries()){
      const x=[260,416,590,807,1001][i];
      const y=[184,220,258,299,342][i];
      const size=[108,116,116,134,138][i];
      target(s,'메인 제목 '+i,t,[x,y,210,244],size,blue,'left');
    }

  }else if(v===1){
    pic(s,5173,empty,[0,0,1280,472],[0,410,2607]);
    target(s,'Title','벤치의 용도',[19,427,1240,301],167,white,'center');

  }else if(v===2){
    pic(s,5173,empty,[411,0,422,720],[906,526,1188]);
    target(s,'제목 1','벤',[14,5,386,327],216,black,'center');
    target(s,'제목 2','치',[14,333,386,344],216,black,'center');
    target(s,'제목 3','의',[867,4,386,334],153);
    target(s,'제목 4','용도',[841,320,432,350],151,black,'center');
  }else if(v===3){
    pic(s,5173,empty,[0,0,1280,720],[595,635,1976]);
    target(s,'Title','벤치의 용도',[28,109,1220,436],167,black,'center');
  }else if(v===4){
    pic(s,5173,empty,[465,0,815,720],[41,212,2528]);
    target(s,'Title','벤치',[10,14,442,258],138,blue,'center');
    target(s,'두 번째','의',[30,257,375,129],63,black);
    target(s,'용도','용도',[10,430,442,258],138,blue,'center');
  }else{
    pic(s,5173,empty,[0,0,390,720],[692,479,1136]);
    pic(s,5172,dance,[445,0,390,720],[475,307,1216]);
    pic(s,5181,rest,[890,0,390,720],[168,867,839]);
    target(s,'Title','벤치의 용도',[18,75,1240,570],165,white,'center');
  }
  line(s,cue,v===5?[5173,5172,5181]:[5173],[dateNote]);
}
function match(v,cue){
  const s=page('같은 두 사람',blue);
  if(!v){
    pic(s,5172,dance,[0,0,654,720],[461,356,2001]);
    pic(s,5181,rest,[654,0,626,314],[0,967,2607]);
    target(s,'Title','같은 두 사람',[675,343,580,130],71,white,'center');
    target(s,'첫 사진','916-5172',[688,550,260,103],28,white);
    target(s,'둘째 사진','916-5181',[984,550,258,103],28,white,'right');
  }else if(v===1){
    pic(s,5172,dance,[0,0,551,720],[150,304,1754]);
    pic(s,5181,rest,[551,313,729,407],[0,804,2607]);
    target(s,'Title','같은 두 사람',[574,61,679,184],85,white,'center');
  }else if(v===2){
    pic(s,5181,rest,[0,251,1280,469],[0,1112,2607]);
    for(const [i,t]of [...'눕다'].entries())target(s,'글자 '+i,t,[i*1032,0,245,240],148,white,'center');
    target(s,'Title','춤추던 그 두 사람이다',[250,45,780,167],45,white,'center');
  }
  line(s,cue,[5172,5181],[pairNote,dateNote]);
}
const cues=[
  '[0:00~0:08] “앉으라고 놓은 벤치가 있습니다.” [3초 빈 벤치를 눈으로 따라간다]',
  '[0:08~0:21] “천구백육십사 년 유월, 네덜란드 블로커입니다. 이 경매장에 비틀스가 옵니다.” [2초 왼쪽 첫 줄의 관객을 짚는다]',
  '[0:21~0:32] “두 연주자의 등이 보입니다. 그 너머에 누가 있나 볼까요？” [2초 객석을 본다]',
  '[0:32~0:42] “모자 쓴 관객의 배지까지 보입니다. 이번엔 발을 따라가 볼까요？”',
  '[0:42~0:52] “구두 한 켤레, 그리고 맨발입니다. 어디에 올라가 있죠？” [2초 왼쪽 구두 뒤의 긴 판자를 짚는다]',
  '[0:52~1:05] [3초 사진을 먼저 보여 준다] “벤치죠. 둘이 올라서니 객석에 무대가 하나 더 생겼네요.” [2초 두 관객의 발을 번갈아 짚는다]',
  '[1:05~1:16] [2초 맨발부터 짚고 구두로 손을 옮긴다] “왼쪽이 맨발, 오른쪽이 구두예요.” “벤치에서 또 뭘 할 수 있죠？”',
  '[1:16~1:35] [4초 두 글자 사이를 말없이 비워 둔다] “네덜란드 국가기록원은 두 사진을 이렇게 연결합니다.” [1초 맨발과 구두를 짚는다] “아까 춤추던 그 두 사람입니다.” [2초 멈춘다]',
];
if(mode==='--studies'){
  for(let i=0;i<6;i++)cover(i,'첫 구도를 비교하는 표지 시안이다.');
  for(let i=0;i<3;i++)match(i,'진행자가 말한 마지막 사실도 화면에서 보여 주는 경우다.');
}else{
  opener(cues[0]);
  seated(cues[1]);
  crowd();
  const detail=mode==='--close'?feet:glimpse;
  detail(0,cues[4]);
  dancers(cues[5]);
  detail(1,cues[6]);
  lying(cues[7]);
}
await save(count());
