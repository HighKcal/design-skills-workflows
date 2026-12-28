// Run from ppt/. The photographs are independent pictures. All labels, numbers and schedules stay editable.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';
const [dest,kind='live']=process.argv.slice(2);
assert(['live','memo','compare','paper'].includes(kind));
const family='IBM Plex Sans KR';
const root='examples/dispatch/';
const deck=await photographicDeck(family,dest);
const {style,layout,text,notes,photo,save}=deck;
const page=layout('Last dispatch',{});
const midnight='#06101E',ink='#111315',cloud='#F5F5EF',white='#FFFFFF',fire='#FF7027',muted='#B0BCCC',rust='#A43805',gray='#465464';
function word(s,n,v,r,pt,col=white,bold=true,alignment='left'){
 return text(s,n,v,box(...r),style(pt,col,{wrap:'none',bold,alignment,verticalAlignment:'middle'}));
}
const image=async(file,w,h)=>({blob:await fs.readFile(root+file+'.png'),w,h,contentType:'image/png'});
const [parked,gone,carton]=await Promise.all([image('parked',1672,941),image('gone',1672,941),image('carton',1536,1024)]);
const time=['22:40','22:50','23:00','23:10','23:20','23:30'];
const incoming=[40,80,80,80,100,100],normal=[40,80,80,80,80,80],helper=40;
const add=a=>a.reduce((x,y)=>x+y,0);
function schedule(slot,arrivals=incoming){
 let stock=0;
 const limit=normal.map((x,i)=>x+(slot===i?helper:0)),ready=[],sent=[],end=[],idle=[];
 for(const [i,boxes]of arrivals.entries()){
  stock+=boxes;
  ready.push(stock);
  const done=Math.min(limit[i],stock);
  sent.push(done);stock-=done;end.push(stock);idle.push(limit[i]-done);
 }
 assert.deepEqual([add(arrivals),add(limit),add(sent)+stock,add(idle)],[480,480,480,stock]);
 return {slot,limit,ready,sent,end,idle,miss:stock};
}
const [now,early,late]=[0,4,5].map(slot=>schedule(slot));
assert.deepEqual([now.miss,early.miss,late.miss],[40,20,0]);
const cite=['가상 출고 모의훈련. 22시 40분부터 10분마다 작업을 시작하며, 23시 40분에 출발한다. 출발할 트럭은 한 대다.',
 '모든 수치는 설명을 위해 만든 가정이다. 상자는 각 구간이 시작할 때 들어온다. 10분 뒤에 남은 상자는 다음 구간으로 넘기고 빈 작업 시간은 이월할 수 없다.',
 '상차 담당팀의 10분당 한도는 차례로 40, 80, 80, 80, 80, 80개다. 지원팀이 일하는 한 구간에 40개가 더해진다. 차 한 대에 480개를 실을 공간이 있다.',
 '그림은 ImageGen으로 제작한 가상의 물류센터와 상자다.'];
const sumline=d=>time[d.slot]+'부터 10분간 지원. 도착 '+incoming.join(', ')+'. 상차 한도 '+d.limit.join(', ')+'. 실제로 실은 상자 '+d.sent.join(', ')+'. 구간 끝 대기 '+d.end.join(', ')+'. 단위는 상자 개수다.';
let seq=0;
// Change the native crop as the support shift moves. One tape spans one ten-minute column.
function strip(s,center,top,height,w=170,y=345){
 const factor=w/139,span=1280/factor;
 const flip=center<640,px=1005-(flip?1280-center:center)/factor;
 const pic=photo(s,carton,'봉함 테이프 '+ ++seq,'상자에 붙인 주황색 테이프가 지원팀이 일하는 시간대를 짚는다.',box(0,top,1280,height),[px,y,span]);
 pic.flipHorizontal=flip;
}

const script=[
 ['0:00~0:12','“밤 열한 시 사십 분, 마지막 차가 떠납니다.” [3초 주황색 숫자에서 멈춘 뒤 화면을 넘긴다.]'],
 ['0:12~0:25','[2초 빈 자리를 보여 준다.] “차가 떠나고 상자 마흔 개가 남았어요. 어디서 늦어진 걸까요?”'],
 ['0:25~0:46','“지난 한 시간에 도착한 상자는 사백팔십 개. 실을 수 있는 상자도 사백팔십 개였어요. 그런데 왜 놓쳤을까요?” [4초 대답을 기다린다.]'],
 ['0:46~1:18','“주황 테이프가 지원 시간입니다. 십 분마다 상자가 들어옵니다. 처음엔 마흔 개, 지원팀까지 오면 여든 개를 실을 수 있었죠. 그런데 마흔 개만 왔어요.” [3초 주황 칸의 한도와 실은 수를 가리킨다.] “마지막 두 번은 백 개씩 왔어요. 여든 개씩 실으니 스무 개, 마흔 개가 밀렸습니다.”'],
 ['1:18~1:48','“지원팀이 뒤에 오면 백스무 개까지 실을 수 있어요. 열한 시 이십 분이면 손가락 하나, 삼십 분이면 두 개를 들어 주세요.” [6초 손가락으로 받은 두 답을 살핀다.]'],
 ['1:48~2:15','“이십 분에 도우면 백스무 개까지 실을 수 있어요. 상자는 백 개뿐입니다.” [3초 테이프 끝의 백 개와 바로 오른쪽 여든 개를 손으로 잇는다.] “마지막에 백 개가 또 옵니다. 아까 남은 시간을 지금 쓸 수 있을까요?” [3초 답을 기다린다.]'],
 ['2:15~2:42','“이번엔 지원을 십 분 더 늦춰 볼게요. 앞에서 스무 개가 기다립니다.” [3초 주황색 스무 개에서 오른쪽 위의 백 개를 짚는다.] “새로 백 개가 와요. 이제 백스무 개를 한꺼번에 싣습니다. 남은 건요?” [2초 답을 기다린다.]'],
 ['2:42~2:52','“지원팀은 출발 십 분 전에 옵니다.” [3초 시각을 보이고 넘긴다.]'],
 ['2:52~3:00','“이번엔 하나도 남지 않습니다.” [2초 빈자리에 시선을 둔다.]']
];
function cue(s,n,d){
 const [span,words]=script[n-1];
 notes(s,['['+span+'] '+words],d?[...cite,sumline(d)]:cite);
}

// Keep the trailing digits of each clock fixed as the truck leaves.
function exterior(n){
 const s=page(midnight),here=n===1||n===8,closing=n>7;
 photo(s,here?parked:gone,'도크 '+ ++seq,here?'주황 불빛 아래에 흰 트럭 한 대가 서 있다.':'하얀 트럭이 서 있던 자리에 주황 불빛만 남았다.',box(0,0,1280,720),[0,0,1672]);
 if(here){
  word(s,'안내',closing?'출발 10분 전':'야간 출고 모의훈련',[52,39,600,63],19,cloud);
  word(s,'제목',closing?'지원팀 도착':'마지막 차',[51,113,519,95],39,cloud);
  const a=word(s,'시각',closing?'23:30':'23:40',[35,182,543,251],145,cloud);
  a.text.get(closing?'0':'40').color=fire;
 }else{
  word(s,'기준','23:40 출발',[52,39,600,63],19,cloud);
  word(s,'제목','남은 상자',[52,113,842,95],39,cloud);
  word(s,'잔량',closing?'0':'40',[closing?446.7:330.7,182,closing?132:250,251],145,fire);
  word(s,'단위','개',[578,268,123,156],47,cloud);
 }
 cue(s,n,closing?late:now);
}

function packageClose(s,x,y,w,h,v,desc='주황 테이프로 봉한 택배 상자.'){
 return photo(s,carton,'상자 '+ ++seq,desc,box(x,y,w,h),[0,v,1536]);
}
function total(){
 const s=page(midnight);
 packageClose(s,31,78,1215,547,199);
 word(s,'제목','22:40부터 23:40까지 한 시간',[45,17,1190,85],30,cloud,true,'center');
 word(s,'도착','도착',[105,235,304,109],40,ink);
 word(s,'한도','상차 한도',[105,371,303,109],40,ink);
 word(s,'도착량','480개',[415,202,315,156],69,ink,true,'right');
 word(s,'한도 수','480개',[415,338,315,156],69,ink,true,'right');
 word(s,'까닭','그런데 왜 40개가 남았을까요?',[42,576,1196,105],36,fire,true,'center');
 cue(s,3,now);
}
function ballot(){
 const s=page(midnight);
 word(s,'제목','지원팀의 10분을 어디로 옮길까요?',[45,25,1190,122],42,cloud,true,'center');
 for (let j=0;j<2;j++){
  const x=40+j*615;
  packageClose(s,x,180,588,305,95,(j?'손가락 두 개':'손가락 한 개')+'로 고를 상자.');
  word(s,'후보 '+j,time[4+j],[x+44,263,293,135],73,ink,true,'center');
  word(s,'응답 '+j,j?'손가락 두 개':'손가락 한 개',[x,469,588,78],23,cloud,true,'center');
 }
 word(s,'조건','지원하는 10분 동안 상차 한도가 80개에서 120개로 늘어납니다.',[28,590,1224,76],23,cloud,false,'center');
 cue(s,5);
}

const left=36,first=188,cw=170;
function data(d){
 return [['시작 시각',time],['새로 도착',incoming],['대기 포함',d.ready],['상차 한도',d.limit],['차에 실음',d.sent],['10분 뒤 대기',d.end]];
}
function matrix(s,d){
 const fg=cloud,bg=midnight,sub='#D2DDEA',focus=fire;
 const center=left+first+cw*d.slot+cw/2;
 strip(s,center,140,72,cw,280);
 const fields=data(d);
 fields.splice(3,0,['기본과 지원',normal.map((v,i)=>i===d.slot?v+' + '+helper:String(v))]);
 const rows=fields.map(([k,a])=>[k,...a.map(String)]);
 const sizes=[54,50,50,51,52,52,78];
 const grid=s.tables.add({rows:rows.length,columns:7,left,top:212,width:1208,height:add(sizes),columnWidths:[first,...Array(6).fill(cw)],values:rows});
 grid.name='구간별 상차량 '+time[d.slot];
 grid.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
 for(const [j,row]of rows.entries()){
  const last=j===6,head=j===0;
  grid.rows[j].height=sizes[j];
  for(const [i,x]of row.entries()){
   const c=grid.getCell(j,i),active=i===1+d.slot&&!last,crit=i>0&&last&&x!=='0';
   c.fill=active?fire:bg;
   c.margins={top:0,bottom:0,left:0,right:0};
   c.borders={top:quiet,left:quiet,right:quiet,bottom:head||j===5?{style:'solid',width:1.5,fill:active?ink:sub}:quiet};
   c.anchor='center';
   const color=active?midnight:crit?focus:last||head||j===4?fg:sub;
   c.text.style=style(i===0?20:last?35:head?22:j===3?20:23,color,{alignment:i?'center':'left',bold:active||head||last||j===4,verticalAlignment:'middle'});
  }
 }
}

function support(d,n){
 const fg=cloud,focus=fire;
 const s=page(midnight);
 word(s,'제목',time[d.slot]+'부터 10분간 지원',[35,5,702,125],36,fg);
 word(s,'마감','23:40에 남은 상자',[728,23,344,78],22,fg,true,'right');
 word(s,'잔량',String(d.miss)+'개',[1084,3,174,110],44,focus,true,'center');
 matrix(s,d);
 const message=d===now?'첫 10분에는 지원팀이 없어도 도착한 40개를 다 실을 수 있습니다.':d===early?'23시 30분에 100개가 더 옵니다. 지원팀은 이미 일을 마쳤습니다.':'23시 30분에 기다리던 20개와 새로 온 100개를 함께 싣습니다.';
 word(s,'해석',message,[22,609,1236,87],21,fg,true,'center');
 cue(s,n,d);
}

// Express both delivery forecasts as the same six consecutive ten-minute intervals.
const switched=[40,80,80,80,120,80];
const different=[4,5].map(slot=>schedule(slot,switched));
assert.deepEqual(different.map(s=>s.end.slice(-2)),[[0,0],[40,0]]);
const followup=[4,5].map(slot=>schedule(slot,[40,80,80,80,90,110]));
assert.deepEqual(followup.map(s=>s.end.slice(-2)),[[0,30],[10,0]]);
const label=kind==='live'||kind==='paper'?null:await image('label',1536,1024);
const proofs=['마지막 20분 출고 훈련. 23시 20분까지 기다리는 물량은 없다. 두 구간에 100개와 100개가 오거나 120개와 80개가 온다고 가정한다.',
 '각 구간의 기본 상차 한도 80개에 지원할 때 한 번만 40개를 더한다. 첫 구간에 실을 수 없었던 상자는 다음 구간에 새로 도착한 상자에 더한다.',
 '도착이 120, 80일 때 23시 20분 지원은 120과 80을 각각 싣는다. 23시 30분 지원은 80개를 먼저 싣고 다음에 40개와 80개를 함께 싣는다.'];
function detail(s,rows,wide,x,y,widths,heights,id){
 const table=s.tables.add({left:x,top:y,rows:rows.length,columns:widths.length,width:add(widths),height:add(heights),columnWidths:widths,values:rows});
 table.name='마지막 20분 '+id;
 table.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
 for(let j=0;j<rows.length;j++){
  table.rows[j].height=heights[j];
  for(const [i,val] of rows[j].entries()){
   const head=j===0,end=i===widths.length-1,hot=end&&val==='20개 남음';
   const c=table.getCell(j,i);
   c.fill=wide?cloud:midnight;
   c.anchor='center';
   c.text.style=style(head?(wide?18:id==='통합'?16:15):hot?(wide?24:id==='통합'?21:17):end?26:wide&&i===0?20:i===0?21:20,hot?(wide?rust:fire):wide?ink:head?muted:cloud,
    {bold:head||i===0||end,alignment:'center',verticalAlignment:'middle'});
   c.margins={left:0,right:0,top:0,bottom:0};
   c.borders={top:quiet,left:quiet,right:quiet,bottom:{style:'solid',fill:wide?gray:muted,width:head||j%2===0?1.7:.6}};
  }
 }
}
function choice(wide,combined=false){
 const s=page(wide?cloud:midnight),fg=wide?ink:cloud,hi=wide?rust:fire;
 const blocks=[[early,late],different];
 const clock='첫 10분은 23:20부터, 다음 10분은 23:30부터입니다. 23:40에 차가 떠납니다.';
 const title='마지막 200개를 싣는 두 가지 일정';
 word(s,'제목',title,[31,8,1218,100],37,fg,true,'center');
 word(s,'조건','대기 없이 시작합니다. 10분마다 최대 80개, 지원팀이 올 때는 최대 120개를 싣습니다.',[32,101,1216,60],19,fg,false,'center');
 function line(d){
  return [time[d.slot],String(d.limit[4]),d.end[4]+'개',String(d.limit[5]),d.end[5]+'개'+(d.end[5]?' 남음':'')];
 }
 const labels=['지원 시작','첫 한도','중간 잔량','다음 한도','마감 잔량'];
 if(combined){
  const rows=[labels,...blocks.flat().map(line)];
  detail(s,rows,false,439,174,[137,153,153,158,189],[61,78,78,78,78],'통합');
  word(s,'입고','도착한 순서',[31,173,393,64],18,muted,true,'center');
  for(let i=0;i<2;i++){
   const y=244+156*i;
   photo(s,label,'도착 묶음 '+ ++seq,'두 번에 걸쳐 도착하는 상자의 수가 적힌 송장.',box(34,y,391,139),[0,254,1536]);
   word(s,'도착 '+i,i?'120개 뒤 80개':'100개씩 두 번',[83,y+58,175,57],18,ink,true,'center');
  }
  word(s,'시각',clock,[39,554,1202,59],17,muted,false,'center');
 }else if(wide){
  const rows=[['도착한 순서',...labels]];
  for (const [i,block]of blocks.entries())for(const d of block)rows.push([i?'120개 뒤 80개':'100개씩 두 번',...line(d)]);
  detail(s,rows,true,48,214,[229,167,181,181,198,228],[62,71,71,71,71],'전부');
  word(s,'시각',clock,[44,156,1192,59],17,gray,false,'center');
 }else{
  for(const [i,block]of blocks.entries()){
   const x=29+627*i;
   photo(s,label,'도착 묶음 '+ ++seq,'두 번에 걸쳐 도착하는 상자의 수가 적힌 송장.',box(x+6,166,568,153),[0,343,1536]);
   word(s,'도착 '+i,i?'120개 뒤 80개':'100개씩 두 번',[x+73,221,257,77],26,ink,true,'center');
   detail(s,[labels,...block.map(line)],false,x,310,[105,110,110,115,150],[79,78,78],i?'둘':'하나');
  }
  word(s,'시각',clock,[39,551,1202,53],17,muted,false,'center');
 }
 word(s,'결론','100개씩 오면 23:30에 돕습니다. 120개가 먼저 오면 두 안 모두 제때 끝납니다.',[19,605,1242,82],24,hi,true,'center');
 notes(s,[],[...cite,...proofs]);
}

if(kind==='live'){
 exterior(1);
 exterior(2);
 total();
 support(now,4);
 ballot();
 support(early,6);
 support(late,7);
 exterior(8);
 exterior(9);
 await save(9,{tables:[4,6,7]});
}else{
 choice(kind==='paper',kind==='memo');
 await save(1,{tables:[1],coverRole:'none'});
}
