import {dawn,pencils,shaft} from './duo-art.mjs';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';

const [folder,variant='stage']=process.argv.slice(2);
assert(/^\.work\/[a-z0-9-]+$/.test(folder));
assert(['stage','kit'].includes(variant));
const family='Noto Serif CJK KR Black';
const {photo,layout,notes,save,style,text}=await photographicDeck(family,folder);
const paper='#FFF4D7',blue='#072DA5',orange='#F34A05',ink='#1E1D28',cream='#FFF3D9';
const blank=layout('화지',{});
const t=(size,c,a='center')=>style(size,c,{alignment:a,wrap:'none',verticalAlignment:'middle'});
function word(s,n,v,r,pt,c,a='center',angle=0){
 return text(s,n,v,{...box(...r),rotation:angle},t(pt,c,a));
}
let seq=0;
const full=[0,0,1280,720];
const draw=(s,r,region,alt)=>photo(s,dawn,'그림 '+(++seq),alt,box(...r),region);
const sheet=(s)=>draw(s,full,[1,0,848],'그림의 빈 종이에서 가져온 바탕.');
function page(stock=true){const s=blank(paper);if(stock)sheet(s);return s;}

function stick(s,id,w,cx,cy,a=0){
 const {frame,crop,alt}=shaft(id,cx,cy,w);
 const pic=photo(s,pencils,'색연필 '+(++seq),alt,frame,crop);
 if(a)pic.rotation=a;
 return pic;
}

let elapsed=0;
const stamp=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
function guide(s,sec,...lines){
 const between='['+stamp(elapsed)+'~'+stamp(elapsed+sec)+'] ';
 notes(s,[between+lines[0],...lines.slice(1)],['가상 제품 이쪽저쪽의 디자인 시안. 색연필과 바다 그림은 AI로 생성했다. 한 상자에 양끝 색연필 열두 자루, 모두 스물네 색이라는 설정이다.']);
 elapsed+=sec;
}

// The upright word follows the usable end of the same pencil through a half turn.
function flip(a){
 const s=page(), mid=a===90;
 const d=mid?178:166;
 const dist=mid?113:264;
 stick(s,0,mid?720:1280,640,360,a);
 function turn(name,c,g){
   const r=g*Math.PI/180;
   const x=640-dist*Math.cos(r)+d*Math.sin(r),y=360-dist*Math.sin(r)-d*Math.cos(r);
   const w=mid?426:name==='해'?363:628;
   word(s,'조각 '+name,name,[x-w/2,y-155,w,310],mid?121:176,c,'center',g);
 }
 turn('바다',blue,a);turn('해',orange,(a+180)%360);
 return s;
}

// Put the first pencil in row 6. When it is removed the empty row remains between two sets.
const order=[1,2,3,4,5,0,6,7,8,9,10,11];
function rack(phase){
 const s=page();
 const one=phase===0,question=phase===2,result=phase===3;
 const y=k=>220+40*k;
 if(one){
   const t=word(s,'Title','이쪽저쪽',[40,61,1200,309],196,blue);
   t.text.get('저쪽').color=orange;
   word(s,'설명','양끝 색연필 한 자루에 두 색',[41,498,1198,119],58,ink);
   stick(s,0,1280,640,y(5));
 }else{
   if(question){
     const t=word(s,'Title','상자에 남은 색은 몇 가지？',[36,12,1208,167],68,ink);
     t.text.get('몇 가지').color=orange;
   }else{
     const chapter=result?'상자에 남은':phase===4?'이쪽저쪽':'한 상자에';
     const l=result?'11':'12',r=result?'22':'24';
     word(s,'Title',chapter,[38,14,420,175],result?55:63,ink,'left');
     word(s,'자루 수',l,[432,8,144,175],80,blue,'right');
     word(s,'손에 드는 수','자루',[575,8,212,175],80,blue,'left');
     word(s,'색 수',r,[819,5,247,175],116,orange,'right');
     word(s,'색상 단위','색',[1065,5,178,175],116,orange,'left');
   }
   for(const [k,id]of order.entries()){
     if(id===0&&(question||result))continue;
     stick(s,id,1280,640,y(k));
   }
 }
 return s;
}

function openShow(){
 {
  const s=page(false);
  draw(s,full,[23,407,812],'파란 바다가 빈 하늘까지 올라온다.');
  word(s,'Title','바다',[62,39,628,310],176,blue);
  guide(s,11,'“파랑으로 바다를 그렸어요. 다음은 무슨 색일까요?”','[3초 대답을 듣는다.]');
 }
 guide(flip(0),14,'“지금 똑바로 읽히는 말은요?”','[2초 기다린다.]','“가운데를 잡는 척하고 반 바퀴 돌려요. 파랑이 위로!”','[손을 쓰기 어려우면 색만 눈으로 좇게 한다.]');
 guide(flip(90),2,'“쭉!”','[1초 머문다. 손이 움직이는 동안 바로 넘긴다.]');
 guide(flip(180),10,'“이제 무슨 말이 보여요?”','[3초 기다린다.]','“주황으로 동그랗게!”','[손가락으로 큰 원을 그린다.]');
 {
  const s=page(false);
  draw(s,full,[0,0,1672],'파란 바다 위로 커다란 주황 해가 떠 있다.');
  guide(s,13,'“해가 떴어요. 바다에도 주황이 숨어 있는데, 보이나요?”','[5초 동안 아이가 먼저 짚도록 기다린다.]');
 }
 {
  const s=page(false);
  draw(s,full,[926,521,522],'해 아래 파도 사이로 주황빛이 짧게 끊어지며 멀어진다.');
  guide(s,10,'“파도 위를 톡, 톡. 해까지 길이 생겼네요!”','[3초 동안 주황 선을 아래부터 위로 더듬는다.]');
 }
}

function closeShow(){
 const s=page(false);
 draw(s,full,[0,0,1672],'파란 바다 위로 주황 해가 떠 있다.');
 word(s,'Title','이쪽',[63,60,484,159],99,blue,'left');
 word(s,'Subtitle','저쪽',[63,231,484,159],99,orange,'left');
 guide(s,14,'“한 자루로 그린 아침이에요. 여러분이라면 어떤 두 색을 고를래요?”','[3초 동안 옆 사람에게 두 색을 말해 본다.]');
}

// In the standalone game name the colors. There is no sea or sun yet.
function colors(inStory){
 guide(rack(0),10,'“한 자루에 두 색. 양끝 색연필 이쪽저쪽이에요.”',
   '[색이 바뀌는 가운데를 가리킨다.]','[3초 동안 두 끝을 본다.]');
 guide(rack(1),13,'“한 상자에 열두 자루, 스물네 색!”',
   inStory?'“바다랑 해가 붙은 한 자루, 어디 있죠?”':'“파랑과 주황이 한 짝인 자루를 찾아볼까요?”',
   '[3초 기다린다.]','“쏙!”');
 guide(rack(2),13,'“한 자루를 꺼냈어요. 상자에 남은 색은 몇 가지죠?”',
   '[6초 기다린다. 빈 곳을 먼저 짚지 않는다.]');
 guide(rack(3),10,'“열한 자루, 스물두 색! 꺼낸 자루에 두 색이 따라왔네요.”',
   '[2초 동안 빈자리를 가리킨다.]');
}

if(variant==='stage'){
 openShow();
 colors(true);
 closeShow();
 assert.equal(elapsed,120);
 await save(11);
}else{
 const s=page(false);
 draw(s,full,[29,660,486],'종이 사이로 굵게 겹친 파란 색연필 선.');
 word(s,'Title','바다',[32,48,1208,598],361,cream);
 notes(s,['[입장 중에 띄운다. 본편을 공연할 때는 수평선이 보이는 장으로 넘어간다.]'],
   ['가상 제품 이쪽저쪽을 위해 AI로 만든 그림의 바다 부분.']);
 colors(false);
 assert.equal(elapsed,46);
 const summary=rack(4);
 notes(summary,['[상영 후에 남겨 놓을 한 장. 양끝 색연필 이쪽저쪽 한 상자의 구성이다.]'],
   ['AI로 만든 콘셉트 이미지와 가상의 상품 수량이다.']);
 await save(6);
}
