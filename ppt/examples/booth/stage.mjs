// One-minute family performance. Run from ppt/. All movement comes from stills.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {box,photographicDeck} from '../photographs.mjs';
const [dest,ending='booth']=process.argv.slice(2);
assert(['booth','clap'].includes(ending));
const {layout,text,style,notes,photo,save}=await photographicDeck('Bagel Fat One',dest);
const art=async file=>({blob:await fs.readFile(file),w:1254,h:1254,contentType:'image/png'});
const toys=await art('runs/0027/frozen/brief/frogs.png');
const camera=await art(new URL('./camera.png',import.meta.url));
const cream='#FFF5DA',navy='#1C1545',pink='#FF9BC6',sun='#FEDB32';
const source='깡통 개구리 사진관에서 벌어지는 가상 놀이. 무대를 위해 ImageGen으로 만든 장난감 그림을 썼다.';
const frames={
  red:[22,102,558,461,'하트와 별이 있는 빨간 개구리.'],
  green:[669,102,557,461,'옆구리에 노란 별이 있는 초록이가 앉아 있다.'],
  blue:[21,716,548,463,'노란 동그라미가 있는 파란 개구리.'],
  leap:[571,669,675,551,'노란 별이 있는 초록이가 다리를 펴고 공중에 떠 있다.']
};
const face=(pt,c)=>style(pt,c,{alignment:'center',verticalAlignment:'middle',wrap:'none'});
function say(s,name,value,x,y,w,h,pt,ink,angle=0){
 const shape=text(s,name,value,box(x-w/2,y-h/2,w,h),face(pt,ink));
 if(angle)shape.rotation=angle;
 return shape;
}
const toy=(s,name,key,l,t,width,extra='')=>{
 const [x,y,w,h,alt]=frames[key];
 return photo(s,toys,name,extra+alt,box(l,t,width,width*h/w),[x,y,w]);
};
const slide=(n,fill)=>layout(n,{})(fill,{});
const speak=(s,start,lines,note)=>notes(s,['['+start+']',...lines],[source,note]);

// Space the emphatic marks optically. Importers may add space between Korean and Latin glyphs.
function call(s,name,word,cx,cy,pt,color,angle,solo=false){
 const a=angle*Math.PI/180;
 function print(label,t,offset,w){
  say(s,name+label,t,cx+offset*Math.cos(a),cy+offset*Math.sin(a),w,1.84*pt,pt,color,angle);
 }
 const u=1.16*pt;
 if(solo){
  if(word.length===2)print(' 첫소리',word[0],-0.76*u,1.04*u);
  print(' 박자',word.at(-1),0.27*u,1.04*u);
 }else print(' 구호',word,-0.22*u,2.04*u);
 print(' 느낌표','!',1.035*u,0.58*u);
}
function opening(){
 const s=slide('깡통 개구리 사진관',sun);
 toy(s,'오늘의 주인공','leap',477,38,792);
 call(s,'제목','폴짝',326,233,175,navy,-10);
 speak(s,'0:00~0:05',['“깡통 개구리 사진관에 어서 오세요!”'],'표지다. 아직 손님을 세지 않는다.');
}
function guests(){
 const s=slide('손님 세 마리',cream);
 say(s,'손님 수','몇 마리일까요？',640,135,1140,190,91,navy);
 ['red','green','blue'].forEach((k,i)=>toy(s,'손님 '+(i+1),k,34+i*414,290,380));
 speak(s,'0:05~0:15',['“손님이 몇 마리인지 손가락으로 보여 주세요.”','[셋을 가리킬 시간을 준다. 초록이를 짚는다.]','“세 마리! 초록이부터 찍어 볼게요.”'],'동시에 찾아온 빨강, 초록, 파랑 장난감 세 마리.');
}
function first(){
 // Based on the timing and poses in runs 0027 and 0028. Repeated sounds are independent text.
 const s=slide('한 번의 점프',navy);
 toy(s,'출발','green',24,368,368,'첫 사진. ');
 toy(s,'공중','leap',405,36,518,'두 번째 사진. ');
 toy(s,'착지','green',888,368,368,'세 번째 사진. ');
 [[188,296,-15],[554,113,-23],[1072,296,15]].forEach(([x,y,r],i)=>
   say(s,'셔터 '+(i+1),'찰칵',x,y,246,126,74,cream,r));
 call(s,'한 번의 소리','폴짝',652,515,125,sun,-23);
 speak(s,'0:15~0:30',['[3초 동안 화면만 보게 한다.]','“찰칵은 몇 번? 초록이는 몇 번 뛰었죠?”','[답을 기다린 뒤 세 사진을 차례로 짚는다.]','“찰칵, 찰칵, 찰칵. 한 번 뛰었는데 사진은 세 장!”'],'일어나서 뛴 다음 다시 웅크렸다. 왼쪽부터 세 순간을 짚는다.');
}

// Both jumps use the same five image positions, even after the question goes away.
// The yellow star spans about 114 px sitting and 98 px in flight on the sheet.
// Matching those spans gives a width of 364 px in the air for 258 px on the ground.
const trail=[
 ['green',18,450,258],['leap',145,149,364],['green',511,450,258],
 ['leap',643,149,364],['green',1004,450,258]
];
function beats(mode){
 const question=mode==='ask', full=mode==='say';
 const s=slide({ask:'다섯 장',say:'함께 소리 내기',clap:'손뼉 두 번'}[mode],pink);
 for(const [i,[k,x,y,w]] of trail.entries()){
  toy(s,mode+' 사진 '+(i+1),k,x,y,w,String(i+1)+'번째 사진. ');
 }
 if(question){
   say(s,'새 질문','몇 번 뛰었나요？',640,71,956,142,66,navy);
   speak(s,'0:30~0:43',['“이번엔 사진 다섯 장! 제가 짚을 때 초록이가 떠 있으면 손뼉 한 번!”','[왼쪽부터 하나씩 천천히 짚는다. 5초 동안 답을 말하지 않는다.]'],'이 다섯 장이 다음 장에도 그대로 남아 있다. 두 번째와 네 번째만 공중이다.');
   return;
 }
 for(const [i,cx] of [397,895].entries()){
   call(s,'소리 '+(i+1),full?'폴짝':'짝',cx,449,84,navy,-22,true);
 }
 if(full)speak(s,'0:43~0:49',['“폴짝! 폴짝! ‘폴’을 쏙 빼면?”','[3초를 비워 관객이 먼저 소리를 내게 한다.]'],'새로 뛰지 않고 방금 본 장면에서 두 번의 점프를 확인한다.');
 else if(ending==='clap')speak(s,'0:43~1:00',['“두 번째 사진에서 짝, 네 번째 사진에서 짝!”','[방금 손뼉 친 두 자리를 천천히 짚는다.]','“두 번 뛰었네요. 초록이에게 박수!”'],'같은 사진 위에서 두 번의 점프를 확인한다. 공연 끝.');
 else speak(s,'0:49~0:54',['[두 글자를 짚으며 소리만 낸다.]','“짝! 짝! 아까 친 손뼉 소리네요. 두 번 뛰었죠!”'],'두 번째와 네 번째에서 친 손뼉을 말로 확인한다.');
}
function booth(){
 const s=slide('이번엔 우리 차례',sun);
 const width=604;
 const x=640, y=32;
 photo(s,camera,'가족 사진기','노란 별이 달린 태엽 사진기가 관객을 바라본다.',box(x,y,width,width),[0,0,1254]);
 call(s,'끝 소리','찰칵',323,357,179,navy,-10);
 speak(s,'0:54~1:00',['“이젠 우리 차례! 하나, 둘, 셋!”','[관객과 함께] “찰칵!”'],'가상의 사진기다. 실제 촬영하지 않는다. 새 점프도 없다.');
}
opening();
guests();
first();
beats('ask');
if(ending==='booth')beats('say');
beats('clap');
if(ending==='booth')booth();
await save(ending==='booth'?7:5);
