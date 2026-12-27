// Run from ppt/ after sourcing tools/runtime.sh. Keep a fresh output directory.
import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const {createDeck, box, finish}=await import(path.resolve('tools/engine.mjs'));
import {execFileSync} from 'node:child_process';
const [directory,variant]=process.argv.slice(2);
assert(!variant || ['--fold','--decimal','--two','--pairs','--minutes'].includes(variant));
const dest=path.resolve(directory);
assert(dest.startsWith(path.resolve('.work')+path.sep));
const family="Noto Sans CJK KR";
const {presentation, fontPolicy, layout, text, style, notes}=createDeck(family);
const NIGHT="#17142E", BEAM="#D7FF42", WHITE="#F9F2DF", DUSK="#A29DB8";
const face=(pt,color,bold=true,alignment="left")=>style(pt,color,{bold,alignment,wrap:"none"});
const slot=(position,...spec)=>[box(...position),face(...spec)];
const label=(page,name,value,pos,...spec)=>text(page,name,value,box(...pos),face(...spec));
const tablePages=[];
const cuesBySlide=[];
const origin="가상 도시철도 여울역. 열차는 시간표대로 떠난다. 승객은 모두 다음 열차에 탈 수 있으며 출발 시각에 딱 맞춰 도착해도 그 열차를 탄다.";
const uniform="08:00~08:30 사이에 승객의 도착 시각이 연속 균등분포를 따른다고 가정한다. 길이가 같은 두 구간에 도착할 확률은 같다.";
const days=[[0,10,20,30],[0,1,2,30]];
const schedule=["첫 주","둘째 주"];
const two=n=>String(n).padStart(2,"0");
const clock=n=>"08:"+two(n);
const intervals=days.map(row=>row.slice(1).map((v,i)=>v-row[i]));
const waits=intervals.map(row=>row.reduce((acc,h)=>acc+h*h/2,0)/30);
const choices=Array.from({length:30},(_,n)=>n+0.5);
const example=days.map(row=>choices.map(arrival=>row.find(t=>t>=arrival)-arrival));
const boards=days.map(row=>choices.map(arrival=>row.find(t=>t>=arrival)===30));
const counts=boards.map(row=>row.filter(Boolean).length);
assert.deepEqual(counts,[10,28]);
assert.deepEqual(waits,[5,13.1]);
assert.deepEqual(example.map(times=>times.reduce((a,b)=>a+b,0)/times.length),waits);
assert.deepEqual(days.map(row=>row.find(t=>t*60>=121)*60-121),[479,1679]);
function script(slide,cues,...sources){
  const src=[origin,uniform,...sources];
  if(cuesBySlide.length===8)src.push('Boston Region MPO, Even Headways along the Trunk Sections of the MBTA Bus Network, §2.3. https://www.ctps.org/data/calendar/htmls/2017/MPO_1102_Memo_Bus_Headways_MBTA.html');
  notes(slide,cues,src);
  cuesBySlide.push({cues,sources:src});
}
function stage(name,roles){
  const show=layout(name,roles);
  return (bg,values)=>{
    for (const [key,word] of Object.entries(values)) {
      if (['Title','Subtitle'].includes(key)) assert(!/[.]$/.test(word),word);
    }
    return show(bg,values);
  };
}
// All data stays in editable PowerPoint table cells. No rules or cell bands.
function matrix(page,rows,x,y,widths,rowHeights,format,bg=NIGHT){
  const n=rows.length, m=widths.length, add=(a,b)=>a+b;
  assert(rows.every(r=>r.length===m) && rowHeights.length===n);
  const t=page.tables.add({rows:n,columns:m,left:x,top:y,values:rows,
    width:widths.reduce(add),height:rowHeights.reduce(add),columnWidths:widths});
  t.styleOptions={headerRow:false,totalRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false};
  const seam={style:"solid",fill:bg,width:1};
  const borders={top:seam,left:seam,right:seam,bottom:seam};
  t.borders.assign(seam);
  for(let r=0;r<n;r++){
    t.rows[r].height=rowHeights[r];
    for(let c=0;c<m;c++){
      t.cells.block({row:r,column:c,rowCount:1,columnCount:1}).assign({
        anchor:"center",borders,margins:{top:0,left:0,bottom:0,right:0},fill:bg,
      });
      t.getCell(r,c).text.style={...format(r,c),verticalAlignment:"middle"};
    }
  }
  tablePages.push(presentation.slides.items.length);
  return t;
}

const clockface=stage("여울역 승강장 시계",{
  Title:slot([38,136,1204,357],207,WHITE,true,"center"),
  Subtitle:slot([64,505,1160,108],47,WHITE),
});
function platform(time,caption){
  const pg=clockface(NIGHT,{Title:time,Subtitle:caption});
  label(pg,"가상 역 이름","가상 도시철도 여울역",[67,53,750,66],25,WHITE,false);
  label(pg,"시간표 구분","둘째 주",[920,53,289,66],25,WHITE,false,"right");
  pg.shapes.items[0].text.getRange(7,1).color=BEAM;
  return pg;
}
{
  const pg=platform("08:02:00","지금 오면 바로 탈 수 있습니다");
  script(pg,[
    "[0:00~0:13] “여기는 가상의 여울역입니다. 열차는 제때 옵니다. 떠나는 순간에 도착해도 누구나 탈 수 있어요.”",
    "[1초 손뼉을 한 번 치고 곧장 다음 장으로 넘긴다.]",
  ],"둘째 주에는 08:00, 08:01, 08:02, 08:30에 출발한다. 08:02:00에 도착하면 대기는 0초다.");
}
{
  const pg=platform("08:02:01","이제 얼마나 기다릴까요？");
  script(pg,[
    "[0:13~0:26] “딱 일 초 늦어서 놓쳤네요. 열차가 평균 십 분 간격이라면 몇 분을 기다리게 될까요?”",
    "[3초 관객이 예상한 시간을 듣는다.]",
  ],"08:02:01은 둘째 주의 08:02 출발보다 1초 늦다. 30분 동안 세 간격의 산술평균은 10분이다.");
}
{
  const timetable=stage("여울역 열차 시각",{
    Title:slot([58,42,1170,100],47,WHITE),
    Subtitle:slot([63,149,1149,65],24,DUSK,false),
  });
  const pg=timetable(NIGHT,{Title:"두 주 모두 평균 배차 간격은 10분",Subtitle:"여울역 열차 네 대의 출발 시각"});
  matrix(pg,days.map((v,i)=>[schedule[i],...v.map(clock)]),64,243,[172,245,245,245,245],[138,138],
         (i,j)=>j===0?face(30,WHITE):face(57,i && (j===2||j===3)?BEAM:WHITE,true,"right"));
  label(pg,"배차 간격","둘째 주에는 뒤의 두 열차 사이가 28분이나 벌어집니다",[65,597,1150,75],26,WHITE,false);
  script(pg,[
    "[0:26~0:46] “첫 주에는 열차가 십 분마다 떠나요. 둘째 주에는 일 분, 또 일 분, 그리고 이십팔 분 뒤에 떠납니다.”",
    "[2초 두 줄의 첫 시각과 끝 시각을 가리킨다.]",
    "“간격은 모두 셋. 둘째 주엔 몇 시 차를 타죠?”",
  ],"첫 주의 세 간격은 10분, 10분, 10분이다. 둘째 주는 1분, 1분, 28분이다. 양쪽 모두 출발 시각 네 개, 연속 간격 세 개다.",
  "08:00과 08:30을 모두 표시했다. 출발 횟수를 양쪽에서 똑같은 기준으로 세면 운행 빈도가 같다.");
}
{
  const reveal=stage("다음 열차까지 남은 시간",{
    Title:slot([66,48,707,82],34,NIGHT),
    Subtitle:slot([66,525,1160,106],37,NIGHT),
  });
  const pg=reveal(BEAM,{Title:"다음 열차까지 남은 시간",Subtitle:"첫 주라면 같은 시각에 와도 7분 59초"});
  label(pg,"시각과 조건","둘째 주 08:02:01 도착",[825,54,384,68],24,NIGHT,false,"right");
  label(pg,"둘째 주 대기 시간","00:27:59",[38,136,1204,357],207,NIGHT,true,"center");
  script(pg,[
    "[0:46~0:59] [2초 화면을 먼저 보여 준다.]",
    "“이십칠 분 오십구 초. 첫 주보다 이십 분 더 기다리죠. 이분만 운이 없었을까요?”",
  ],"08:02:01부터 첫 주의 08:10:00까지 479초가 남는다. 둘째 주의 08:30:00까지는 1,679초가 남는다. 두 대기 시간의 차이는 1,200초다.");
}
const arrival=stage("승객이 고르는 도착 시각",{
  Title:slot([61,35,1160,106],43,WHITE),
});
const when=Array.from({length:3},(_,r)=>Array.from({length:10},(_,c)=>two(r*10+c)));
function passengers(day){
  const comparing=day>=0;
  const headline=comparing?schedule[day]+"에 여덟 시 반 열차를 타는 사람":"여덟 시 몇 분에 도착할까요？";
  const pg=arrival(NIGHT,{Title:headline});
  matrix(pg,when,48,158,Array(10).fill(118),[116,116,116],(r,c)=>{
    const on=comparing && boards[day][r*10+c];
    return face(60,comparing?(on?BEAM:DUSK):WHITE,on||!comparing,"center");
  });
  if(!comparing) label(pg,"도착 예시","매분 30초에 한 명씩 옵니다. 02를 골랐다면 08:02:30에 도착합니다.",[65,589,1175,66],25,WHITE,false);
  else {
    label(pg,"예시 승객의 도착 시각","도착 시각 "+clock(days[day][2])+":30~08:29:30",[64,601,620,73],26,WHITE,false);
    label(pg,"도착 예시의 인원","30명 중",[681,601,244,73],26,WHITE,false,"right");
    const total=label(pg,"8시 반 열차 승객 수",counts[day]+"명",[933,523,280,159],85,BEAM,true,"right");
    total.text.get("명").fontSize=51*96/72;
  }
  return pg;
}
{
  const pg=passengers(-1);
  script(pg,[
    "[0:59~1:20] “사람들이 고르게 옵니다. 매분 한가운데에 한 명씩 세워 볼게요. 숫자를 골라 보세요.”",
    "[4초 관객이 자리에서 숫자를 고르게 한다.]",
    "“공이를 골랐다면 여덟 시 이 분 삼십 초예요. 기억하셨죠?”",
  ],"한 사람의 도착 시각으로 각 1분 구간의 중점을 택한 예시다. 08:00:30부터 08:29:30까지다. 관객의 선택 분포는 평균 계산에 쓰지 않는다.",
  "출발 시각이 모두 정수 분이다. 각 1분 안에서 대기 시간이 일정한 속도로 줄어 그 구간 평균은 가운데 30초 때의 대기와 같다. 정확한 경계 시각의 확률은 0이다.");
}
for(const day of [0,1]){
  const pg=passengers(day);
  if(day===0) script(pg,[
    "[1:20~1:35] “첫 주에 여덟 시 반 차를 탄다면 손을 드세요.”",
    "[3초 맨 아랫줄을 짚고 손을 들 시간을 준다.]",
    "“화면에선 열 명, 평균 오 분이에요. 손은 그대로요.”",
  ],"30명 예시에서 08:20:30부터 08:29:30까지 도착한 10명이 08:30 차에 탄다. 실제 객석 인원과는 무관하다.",
  "연속 균등 도착의 경우 08:20 초과, 08:30 이하 구간에 도착할 확률은 10/30이다.");
  else script(pg,[
    "[1:35~1:51] “둘째 주입니다. 여덟 시 반 차면 손을 드세요.”",
    "[4초 먼저 손을 든 관객과 뒤이어 든 관객을 둘러본다.]",
    "“화면에선 앞 두 칸 빼고 스물여덟 칸이 켜졌죠.”",
  ],"30명 예시에서 08:00:30과 08:01:30 도착자는 각각 08:01과 08:02에 탄다. 나머지 28명은 08:30에 탄다.",
  "연속 균등 도착의 경우 08:02 초과, 08:30 이하 구간에 도착할 확률은 28/30이다. 이 집단의 평균 대기는 14분이다.");
}
{
  const pair=stage("한 열차에서 만난 두 승객",{
    Title:slot([60,40,1160,99],43,WHITE),
  });
  const pg=pair(NIGHT,{Title:"여덟 시 반 차를 탄 두 사람"});
  const pairTable=matrix(pg,[
    ["가장 일찍 온 사람","가장 늦게 온 사람"],
    ["08:02:30","08:29:30"],
    ["27분 30초 대기","30초 대기"]],63,178,
    [623,530],[70,156,72],(i,j)=>face([26,92,32][i],i===0?DUSK:WHITE,i===1));
  for(const i of [0,1]) pairTable.getCell(1,i).text.getRange(3,2).color=BEAM;
  label(pg,"두 승객의 대기 시간","두 사람이 기다린 시간은 합쳐서 28분",[63,555,1160,94],39,BEAM);
  script(pg,[
    "[1:51~2:05] “손을 내려 주세요. 먼저 온 분과 맨 나중에 온 분을 짝지을게요.”",
    "[2초 두 숫자를 번갈아 가리킨다.]",
    "“둘이 합쳐 이십팔 분, 한 명당 십사 분이죠.”",
  ],"30명 예시에서 08:02:30 도착자와 08:29:30 도착자의 대기는 27분 30초와 30초다. 두 사람은 모두 08:30 차에 탄다.");
}


function twins(scripted){
  const pairings=stage("스물여덟 승객의 대기 시간",{
    Title:slot([58,42,1170,105],46,WHITE),
  });
  const pg=pairings(NIGHT,{Title:"여덟 시 반 차에 탄 열네 쌍"});
  const table=Array.from({length:2},(_,j)=>Array.from({length:14},(_,col)=>two(j?29-col:col+2)));
  for(let n=0;n<14;n++)assert.equal(example[1][Number(table[0][n])]+example[1][Number(table[1][n])],28);
  const waited=table.map(row=>row.map(n=>example[1][Number(n)]));
  if(variant==='--pairs'){
    label(pg,"시각의 분","도착한 분이 위아래로 짝을 이룹니다",[64,149,1150,76],25,DUSK,false);
    matrix(pg,table,40,254,Array(14).fill(85),[111,111],(r,c)=>
      face(41,c===0?BEAM:WHITE,true,"center"));
    label(pg,"첫째 쌍","첫 쌍의 대기 시간은 27분 30초 ＋ 30초",[62,512,1190,82],34,BEAM);
    label(pg,"결론","어느 쌍이든 합쳐서 28분",[64,613,1180,66],26,WHITE);
  }else if(variant==='--minutes'){
    label(pg,"기다린 시간","두 사람이 기다린 시간입니다. 위아래로 더해 보세요.",[64,149,1150,76],25,DUSK,false);
    label(pg,"단위","단위는 분",[953,149,260,76],25,DUSK,false,"right");
    matrix(pg,waited.map(row=>row.map(t=>t.toFixed(1))),27,250,Array(14).fill(87.5),[108,108],(r,c)=>
      face(29,c===0?BEAM:WHITE,true,"center"));
    label(pg,"첫째 쌍","27.5분과 0.5분을 더하면 28분",[62,512,1190,82],36,BEAM);
    label(pg,"결론","어느 쌍이든 합은 같습니다",[64,613,1180,66],26,WHITE);
  }else{
    label(pg,"대기 시간","각자 기다린 시간입니다. 위아래로 더해 보세요.",[61,148,1158,65],25,DUSK,false);
    label(pg,"단위","분과 초",[985,148,226,65],27,WHITE,true,"right");
    for(let k=0;k<=1;k++){
      const seven=waited.map(row=>row.slice(k*7,k*7+7).map(t=>two(Math.floor(t))+":30"));
      matrix(pg,seven,32,219+189*k,Array(7).fill(173.5),[75,75],(r,c)=>
        face(40,k===0&&c===0?BEAM:WHITE,true,"center"));
    }
    label(pg,"결론","둘이 합쳐 28분, 한 사람당 평균 14분",[61,594,1170,85],36,BEAM);
  }
  script(pg,scripted,"매분 30초에 한 명씩 도착하는 서른 명 중 08:30 열차에 탄 사람을 도착한 순서대로 짝짓는다. 02와 29, 03과 28부터 15와 16까지 열네 쌍을 만든다. 매 쌍의 대기 합계는 28분이다.");
}
function nextPair(){
  const pair=stage("다음 한 쌍",{
    Title:slot([60,40,1160,99],43,WHITE),
  });
  const pg=pair(NIGHT,{Title:"한 칸씩 안으로 오면？"});
  const grid=matrix(pg,[
    ["1분 뒤에 온 사람","1분 먼저 온 사람"],
    ["08:03:30","08:28:30"],
    ["26분 30초 대기","1분 30초 대기"]],63,178,
    [623,530],[70,156,72],(i,j)=>face([26,92,32][i],i===0?DUSK:WHITE,i===1));
  for(const i of [0,1]) grid.getCell(1,i).text.getRange(3,2).color=BEAM;
  label(pg,"대기 합계","이번에도 대기 시간은 합쳐서 28분",[63,555,1160,94],39,BEAM);
  script(pg,[
    "[2:05~2:18] “양 끝에서 한 칸씩 안으로 와 볼까요？”",
    "[2초 두 손을 조금 모은다.]",
    "“일 분 덜 기다리고, 일 분 더 기다려요. 합은 그대로죠.”",
  ],"각 1분 구간 한가운데에 도착하는 30명 예에서 두 번째로 일찍 도착한 08:30 열차 승객과 끝에서 두 번째로 도착한 승객을 짝지었다.");
}
if(variant!=="--fold")nextPair();
twins(variant==='--fold'?[
  "[2:05~2:24] “이번엔 두 번째로 온 분과 끝에서 두 번째 분을 짝지을까요？”",
  "[4초 두 번째 쌍을 짚는다.]",
  "“윗줄은 일 분 덜, 아랫줄은 일 분 더 기다렸어요. 합치면 이십팔 분 그대로죠.”",
]:[
  variant==="--pairs"?"[2:18~2:31] “위아래 둘이 기다린 시간만 더해요. 이십팔 분, 한 명당 평균 십사 분이죠.”":"[2:18~2:31] “기다린 시간만 볼게요. 위아래로 한 쌍씩, 둘이 합쳐 이십팔 분. 평균 십사 분이죠.”",
  "[2초 마지막 쌍까지 손으로 짚는다.]",
]);

{
  const everyone=stage("둘째 주 서른 명의 합계",{
    Title:slot([59,33,1170,98],43,WHITE),
  });
  const pg=everyone(NIGHT,{Title:"둘째 주에 기다린 시간을 더하면"});
  matrix(pg,[
    ["열차 출발","승객","평균 대기","합계"],
    ["08:01, 08:02","2명","30초","1분"],
    ["08:30","28명","14분","392분"]],
    64,189,[384,214,260,290],[71,108,125],
    (r,c)=>face(!r?23:c===0?34:48,!r?DUSK:r===2?BEAM:WHITE,r>0,c?"right":"left"));
  label(pg,"다 합친 뒤","393분을 서른 명에게 나누면？",[62,552,1190,99],42,WHITE);
  script(pg,[
    (variant==="--fold"?"[2:24~2:38]":"[2:31~2:45]")+" “스물여덟 명이 평균 십사 분씩, 먼저 탄 두 분까지 합치면 삼백구십삼 분입니다.”",
    "[1초 두 합계를 가리킨다.]",
  ],"열차에 타기까지의 대기 합계를 구한다. 먼저 출발한 두 대에는 한 명씩 탔고, 마지막 차에는 스물여덟 명이 탔다. 첫 주의 10분 간격 셋에는 각각 열 명씩 도착하며 평균 5분을 기다린다.");
}

function resultClock(mode){
  const base=stage("달라진 평균 대기 "+mode,{
    Title:slot(mode===1?[64,42,1154,96]:[66,48,747,82],mode===1?44:34,NIGHT),
    Subtitle:mode===1?slot([66,132,1152,83],25,NIGHT,false):slot([783,54,426,68],22,NIGHT,false,"right"),
  });
  const pg=base(BEAM,{Title:mode===1?"승객 한 명의 평균 대기 시간":"둘째 주 한 명당 평균 대기",Subtitle:mode===1?"여덟 시부터 여덟 시 반까지 승객이 고르게 도착할 때":"승객이 고르게 도착할 때"});
  if (mode===1){
    matrix(pg,[["첫 주","00:05:00"],["둘째 주","00:13:06"]],64,220,[243,903],[157,157],
      (r,c)=>face(c?109:37,NIGHT,Boolean(c||r),c?"right":"left"),BEAM);
    label(pg,"긴 틈","열차 사이가 길면 더 많은 사람이 그 틈에 도착합니다",[65,596,1163,82],28,NIGHT,false);
  } else {
    label(pg,"둘째 주","00:13:06",[38,136,1204,357],207,NIGHT,true,"center");
    label(pg,"두 주의 차이","첫 주 평균 5분보다 8분 6초 더 기다렸습니다",[65,524,1164,100],35,NIGHT);
  }
  return pg;
}

if(variant==='--decimal'){
  const sum=stage("승객 한 명의 평균 대기 시간",{
    Title:slot([58,37,1171,92],45,NIGHT),
    Subtitle:slot([62,137,1181,77],25,NIGHT,false),
  });
  const pg=sum(BEAM,{Title:"승객 한 명의 평균 대기 시간",Subtitle:"여덟 시부터 여덟 시 반까지 승객이 고르게 도착할 때"});
  const result=matrix(pg,[schedule,waits.map(t=>t+"분")],64,235,[526,626],[78,252],
   (r,c)=>face(!r?31:158,NIGHT,true,"left"),BEAM);
  for(const i of [0,1]) result.getCell(1,i).text.get("분").fontSize=75*96/72;
  label(pg,"기다림이 길어진 이유","둘째 주 평균은 13분 6초입니다. 긴 틈에 더 많은 사람이 옵니다.",[64,610,1176,68],24,NIGHT,false);
  answer(pg);
}else{answer(resultClock(variant==='--two'?1:2));}
function answer(pg){
  script(pg,[
    (variant==="--fold"?"[2:38~2:55]":"[2:45~3:02]")+" “고르게 도착하면 첫 주엔 평균 오 분, 둘째 주엔 십삼 분 육 초예요.”",
    (variant==="--two"||variant==="--decimal")?"[2초 두 평균 대기 시간을 차례로 짚는다.]":"[2초 평균이 달라진 만큼 손을 벌린다.]",
    "“긴 틈에 들어올 확률이 더 크니까요.”",
  ],"연속 균등 도착이라면 구간을 만날 확률은 길이에 비례하고 그 구간의 평균 대기는 길이의 절반이다.",
  "첫 주는 10분인 구간마다 평균 5분이다. 둘째 주의 평균 대기는 (1×0.5 + 1×0.5 + 28×14) ÷ 30 = 13.1분이다. 13.1분은 13분 6초다.",
  "도착을 열차 시간에 맞추거나 열차에 다 타지 못하는 실제 역으로 이 결과를 그대로 옮길 수는 없다.");
}
const count=variant==='--fold'?11:12;
assert.equal(presentation.slides.items.length,count);
await finish({presentation,fontPolicy},dest,{explicitTotalSlideCount:count,
 requiredNativeTableOwnerSlides:[...new Set(tablePages)],requiredNativeChartOwnerSlides:[]});
await fs.writeFile(path.join(dest,"private","notes.json"),JSON.stringify(cuesBySlide,null,2));
execFileSync('python3',['tools/render.py',path.join(dest,'out/deck.pptx'),path.join(dest,'actual')],{stdio:'inherit'});
