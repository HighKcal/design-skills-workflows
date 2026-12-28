import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';

const [dest,kind='night']=process.argv.slice(2);
assert(['night','study','slit'].includes(kind));
const family='Gugi';
const deck=await photographicDeck(family,dest);
const {style,text,layout,notes,photo,save}=deck;
const sky='#000000',white='#F9F7E9',beam='#B8FF2E';
const luna=layout('달의 폭과 넓이',{});
const media=await Promise.all(['2449','7406'].map(async id=>({
 blob:await fs.readFile('runs/0015/frozen/brief/moon.'+id+'.jpg'),w:730,h:730
})));
let count=0;
function show(s,index,r,cut,alt,geom='rect'){
 return photo(s,media[index],(index?'11':'4')+'월 '+(++count),alt,box(...r),cut,geom);
}
function centerMoon(s,i,cx=930,cy=360,d=662){
 return show(s,i,[cx-d/2,cy-d/2,d,d],[0,0,730],(i?'11월 5일':'4월 13일')+' 지구 중심에서 본 달. 같은 눈금으로 만든 원본 전체.');
}
function label(s,name,t,r,size,fg=white,alignment='left'){
 return text(s,name,t,box(...r),style(size,fg,{bold:false,alignment,wrap:'none',verticalAlignment:'middle'}));
}
function widthBand(s,i,cx,cy,d,h){
 return show(s,i,[cx-d/2,cy-h/2,d,h],[0,365-h*365/d,730],
  (i?'11':'4')+'월 원반의 한가운데를 가로지르는 좁은 부분.');
}
function firstMoon(s,cx,cy,d,pad){
 const sw=618+pad*2,w=sw*d/730;
 return show(s,0,[cx-w/2,cy-w/2,w,w],[365-sw/2,365-sw/2,sw],
 '4월 달은 원형으로 잘랐다. 그림에 원래 있던 검은 하늘 한 줄을 남겼다.','ellipse');
}
const credit='NASA Scientific Visualization Studio, Ernie Wright. Moon Phase and Libration, 2025, ID 5415. https://science.nasa.gov/svs/moon-phase-and-libration-2025/';
function entrance(){
 const s=luna(sky);
 const caption='보름 무렵의 두 그림에서 달의 가장자리만 확대했다.';

 show(s,0,[0,0,336,720],[523,176,176],caption);
 show(s,1,[944,0,336,720],[0,176,176],caption);
 label(s,'Title','달과',[323,117,634,218],126,white,'center');
 label(s,'다음','달 사이',[312,318,656,224],123,beam,'center');
 return s;
}
const horizons='NASA/JPL Horizons DE441, 달 301, 관찰점은 지구 중심(500@399). 2025년 4월 13일 00시와 11월 5일 13시 UTC. 각각 405,996 km와 356,989 km. 같은 배율의 730 × 730 원본 moon.2449.jpg와 moon.7406.jpg.';
const math='4월을 기준으로 겉보기 지름의 비는 2,007.712 ÷ 1,765.365, 약 1.137279배다. 하늘에서 차지하는 넓이는 작은 각도의 원으로 근사해 그 비를 제곱한다. 약 1.293403배다. 정수 퍼센트는 마지막에 반올림했다.';
const both=[credit,horizons],evidence=[...both,math];
const mid=912,diam=698;
function cue(s,t,words,src=both){notes(s,['['+t+'] '+words],src);}
function titleSlide(){
 const s=entrance();
 cue(s,'0:00~0:09','“달이 둘이네요. 다른 날의 달을 불러냈어요.” [2초 두 가장자리를 번갈아 가리키고 넘긴다.]',
   [...both,'표지에는 두 시각의 원본 일부를 확대해 배치했다.']);
}
function twins(end){
 const s=luna(end?'#2437DC':sky),area=486;
 label(s,'Title',end?'같은 눈금으로 그린 두 네모':'어느 날 더 커 보이나요?',[12,5,1256,93],40,end?white:beam,'center');
 for(let i=0;i<2;i++){
  const x=i?927:353;
  centerMoon(s,i,x,345,area);
  label(s,'날짜 '+i,i?'11월 5일':'4월 13일',[x-232,590,464,66],31,white,'center');
  label(s,'거리 '+i,i?'356,989 km':'405,996 km',[x-232,653,464,51],23,end?white:beam,'center');
 }
 if(!end){
  cue(s,'0:09~0:30','“어느 쪽이 크죠?” [3초 답을 기다린다.] “이천이십오년, 지구 중심에서 본 달을 같은 눈금으로 그렸어요. 달이 타원 궤도를 돌아 십일월엔 오만 킬로미터쯤 가까웠죠.” [넘긴다.]');
 }else{
  cue(s,'1:22~1:40','“달만 잘라 똑같은 폭에 넣으면요?” [3초 기다린다.] “차이가 사라져요. 이 두 그림은 검은 하늘까지 같은 폭으로 맞춰 주세요.” [화면 유지]');
 }
}
function guess(){
 const s=luna(sky);
 // A single narrow edge below the question deliberately recalls the title.
 show(s,1,[0,540,1280,180],[65,0,600],'11월 그림의 위쪽 가장자리만 크게 드러낸 장식.');
 label(s,'조건','11월엔 4월보다 29%쯤 더 넓게 보였어요.',[25,32,1230,92],33,white,'center');
 label(s,'Title','보이는 지름도 그만큼?',[15,130,1250,205],72,beam,'center');
 label(s,'한 손가락','1    똑같이',[111,360,482,105],40,white,'center');
 label(s,'두 손가락','2    더 적게',[663,360,541,105],40,white,'center');
 cue(s,'0:30~0:50','“하늘을 가린 넓이는 이십구 퍼센트 늘었대요. 지름도 그만큼이면 손가락 하나, 덜 늘었으면 둘!” [7초 손을 들어 답을 고르게 한다.] [넘긴다.]',evidence);
}
function cross(s,cx,cy,d,h){
 widthBand(s,1,cx,cy,d,h);
 const strip=628*d/730;
 show(s,0,[cx-strip/2,cy-h/2,strip,h],[51,365-h*365/d,628],
 '4월 달 한가운데를 가로지르는 부분. 11월 달이 양끝으로 더 나온다.');
}
function amount(s,area,tail){
 label(s,'범위','11월 달 위에 4월 달을 포개면',[47,51,527,70],22,white);
 label(s,'Title',area?'넓이는':'지름은',[45,172,493,103],52,white);
 label(s,'증가율',area?'+29%':'+14%',[38,255,540,217],118,beam);
 label(s,'설명',tail,[47,514,521,142],26,white);
}
function splitDisk(s,gap=10,h=88,cx=mid,cy=360,d=diam){
 const y0=cy-d/2;
 const part=(d-h)/2-gap;
 show(s,0,[cx-d/2,y0,d,part],[0,0,730],
  '4월 원반에서 지름 위의 부분을 남겼다. 가운데 한 줄을 구분하기 위해 가는 틈을 두었다.');
 show(s,0,[cx-d/2,cy+h/2+gap,d,part],[0,730-730*part/d,730],
  '4월 원반에서 지름 아래의 부분을 남겼다.');
 cross(s,cx,cy,d,h);
}
function widthScene(view){
 const s=luna(sky);
 if(view==='night')splitDisk(s,13,62);
 else cross(s,mid,360,diam,76);
 amount(s,false,'가운데 한 줄에서\n11월 달이 양옆으로 더 나와요.');
 cue(s,'0:50~1:05','“정답은 둘. 한 줄만 볼까요? 사월 달 양옆에 십일월 달이 보여요.” [2초 양끝을 짚는다.] “지름은 약 십사 퍼센트. 위아래는요?” [넘긴다.]',
  [...evidence,'4월이 앞에 있다. 경계에 4월 원본의 검은 여백을 조금 남겼다. 끝을 가늠하는 설명용 배치다.']);
}
function areaScene(){
 const s=luna(sky);
 centerMoon(s,1,mid,360,diam);firstMoon(s,mid,360,diam,5);
 amount(s,true,'가로도 세로도 늘어서\n한 바퀴를 다 둘러요.');
 cue(s,'1:05~1:22','[2초 손가락으로 띠를 한 바퀴 그린다.] “한 바퀴 다 늘었죠? 가로도 세로도 늘어 지름의 배율을 한 번 더 곱해요. 넓이는 약 이십구 퍼센트 늘죠.” [넘긴다.]',
  [...evidence,'11월 달 위에 4월 원반을 겹쳤다. 검은 선은 구별을 위해 남긴 4월 그림의 가장자리다. 실제 표면 무늬나 관측된 천문 현상과 구분한다.']);
}
function restore(step){
 const blue='#2540CF', title=step===1,correct=step===4;
 const s=luna(title?sky:blue);
 // The first two pages show the same incorrect resizing. Opening the crop reveals the mismatch.
 const cmp=437;
 const fitted=cmp*702/730;
 const texts=[
   ['사라진 14%','두 달의 지름이 왜 같아 보일까요?'],
   ['둘 다 달 끝에 맞춰 잘랐어요','자른 두 그림을 똑같은 폭에 넣었죠.'],
   ['잘려 나간 하늘을 펼쳐 보면','4월 그림을 더 많이 확대했네요.'],
   ['두 원본을 같은 폭에 놓으면','11월 달의 지름이 약 14% 더 커 보여요.']
 ][step-1];
 label(s,'Title',texts[0],[12,1,1256,104],title?56:43,title?beam:white,'center');
 for(const i of [0,1]){
  const x=i?927:353;
  const length=i?702:618;
  if(step<3)show(s,i,[x-fitted/2,354-fitted/2,fitted,fitted],[(730-length)/2,(730-length)/2,length],
      (i?'11월':'4월')+' 달을 가장자리에 맞춰 자르고 두 달을 같은 폭에 넣었다. 잘못된 비교의 예.');
  else {
    const side=correct?cmp:fitted*730/length;
    show(s,i,[x-side/2,354-side/2,side,side],[0,0,730],
      (i?'11':'4')+'월 원본. '+(correct?'둘 다 같은 폭으로 맞췄다.':'자르기만 풀었다. 4월 그림이 11월 그림보다 큰 상태다.'));
  }
  label(s,'날짜 '+i,i?'11월 5일':'4월 13일',[x-210,599,420,56],27,white,'center');
 }
 label(s,'풀이',texts[1],[27,650,1226,60],29,title?white:beam,'center');
 const cues=[
  ['0:00~0:14','“어라? 아까는 십일월 달이 더 컸는데, 차이가 사라졌네요.” [5초 손가락으로 양쪽 달을 재게 한 뒤 넘긴다.]'],
  ['0:14~0:28','“친구가 달 끝에 맞춰서 자른 다음에 두 달을 같은 폭에 넣었대요.” [2초 화면을 살펴본다.] “어디가 이상하죠?” [넘긴다.]'],
  ['0:28~0:42','“잘린 하늘만 다시 펴 볼게요.” [3초 두 그림을 짚는다.] “같아야 할 네모가 왼쪽에서 더 크죠?” [넘긴다.]'],
  ['0:42~1:00','“원래 두 네모는 같은 만큼의 하늘이에요. 둘을 다시 맞추면?” [3초 기다린다.] “십일월 달의 지름이 십사 퍼센트쯤 더 커 보여요.” [화면을 유지한다.]']
 ];
 cue(s,...cues[step-1],[...evidence,'앞 강연에 이어서 쓴다. 첫 두 장은 일부러 배율을 틀리게 놓았다. 3장은 자르기만 풀었다. 실제 비교는 4장이다.']);
}
if(kind==='study'){
 for(let n=1;n<=4;n++)restore(n);
 await save(4);
}else if(kind==='slit'){
 widthScene(kind);
 await save(1,{coverRole:'none'});
}else{
 titleSlide();
 twins(false);
 guess();
 widthScene(kind);
 areaScene();
 twins(true);
 await save(6);
}
