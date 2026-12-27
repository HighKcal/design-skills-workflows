// Waiting time. Equal minutes form the horizontal axis. Every plotted column is data.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';

const [dest,variant]=process.argv.slice(2);
assert(!variant||['--jackets','--endings','--encore'].includes(variant));
const family='Noto Serif CJK KR';
const {text,style,layout,chart,photo,notes,presentation,save}=await photographicDeck(family,dest);
const black='#151312',white='#FFFFFF',red='#E02913';
const plate={w:1908,h:1077,contentType:'image/png',blob:await fs.readFile('examples/wait/ibry.png')};
const credit='Étienne-Jules Marey, La Méthode graphique, 1878, p. 20, fig. 7. Paris–Lyon train diagram after Ibry. Public domain. https://commons.wikimedia.org/wiki/File:Ibry%27s_Visual_Train_Schedule.png';
const source='가상 역. 08:00부터 08:30 사이 도착 시점은 균등하며 모든 열차를 탈 수 있다. 출발 시각과 같으면 그 차에 탄다. 열차가 정시 운행한다고 가정한다.';
const method='Boston Region MPO, Even Headways along the Trunk Sections of the MBTA Bus Network, §2.3. https://www.ctps.org/data/calendar/htmls/2017/MPO_1102_Memo_Bus_Headways_MBTA.html';
const word=(s,name,copy,frame,size,colour=black,align='left',bold=true,opts={})=>
  text(s,name,copy,box(...frame),style(size,colour,{alignment:align,bold,wrap:'none',verticalAlignment:'middle',...opts}));
const page=(name,background=white)=>layout(name,{})(background,{});
const print=(s,name,rectangle,cut,alt='세로 시간 눈금과 역을 지나는 열차의 대각선이 교차한 파리 리옹 운행도 일부.')=>
  photo(s,plate,name,alt,box(...rectangle),cut);
const chartSources={},charts=[],tables=[];
const clock=m=>'08:'+String(m).padStart(2,'0');
const timetable=[[0,10,20,30],[0,1,2,30]];
function measure(t){
  const gaps=t.slice(1).map((d,i)=>d-t[i]);
  const columns=Array.from({length:30},(_,i)=>t.find(m=>m>i)-i-0.5);
  const total=columns.reduce((a,b)=>a+b);
  const average=total/columns.length;
  assert.equal(t[0],0);assert.equal(t.at(-1),30);
  assert.equal(gaps.reduce((s,h)=>s+h**2,0),total*2);
  return {gaps,columns,total,average,seconds:Math.round(60*average)};
}
const days=timetable.map(measure);
assert.deepEqual(days.map(o=>[o.total,o.seconds]),[[150,300],[393,786]]);
const now=()=>presentation.slides.items.length;

async function exportDeck(){
  const p=await save(now(),{charts:[...new Set(charts)],chartSources,tables});
  if(charts.length) execFileSync('python3',['tools/check_chart_data.py',p],{stdio:'inherit'});
}


function jacket(version,cue){
  const slide=page('기다림의 넓이 '+version);
  if(version===0) {
    word(slide,'Title','기다림의',[32,1,783,274],150);
    word(slide,'계속','넓이',[678,390,576,326],206,red,'right');
    print(slide,'첫 번째 시간대',[854,0,426,281],[888,62,547]);
    print(slide,'두 번째 시간대',[0,312,651,408],[230,461,557]);
  } else if(version===1) {
    print(slide,'파리에서 출발',[0,0,1280,178],[122,0,1783]);
    print(slide,'리옹에 도착',[0,542,1280,178],[122,542*1783/1280,1783]);
    printTitle(slide);
  } else if(version===2) {
    print(slide,'운행도 전체의 중앙',[499,0,266,720],[1119,59,335]);
    word(slide,'Title','기다',[32,9,450,347],168);
    word(slide,'다음 글자','림의',[38,331,441,360],168);
    word(slide,'낱말','넓이',[776,127,474,483],182,red,'right');
  } else if(version===3) {
    print(slide,'열차 세 대',[648,0,632,720],[1060,33,795]);
    word(slide,'Title','기다림의',[36,15,599,248],110);
    word(slide,'아래 제목','넓이',[29,206,601,462],225,red);
    word(slide,'부제','평균 십 분 간격으로 오는 열차',[51,611,582,83],26);
  } else {
    print(slide,'곡선',[0,0,1280,367],[150,117,1640]);
    word(slide,'Title','기다림의',[24,370,796,340],152);
    word(slide,'두 번째 낱말','넓이',[810,370,439,340],160,red,'right');
  }
  notes(slide,[cue],[credit,source]);
}

function draw(s,week,pos=[10,128,1260,510],opts={}){
  const {max=30,width=0,solo=-1,ink=red,paper=white,base=black,average=false}=opts;
  const raw=days[week];
  const columns=raw.columns.map(v=>average?raw.average:v);
  const times=columns.map((_,i)=>clock(i)+':30');
  const fill=i=>(Array.isArray(solo)?solo.includes(i):solo<0||i===solo)?ink:base;
  chart(s,'bar',{
    position:box(...pos),hasLegend:false,titlePlacement:'none',categories:times,
    series:[{name:average?'평균에 맞춰 나눈 대기 시간 (분)':'대기 시간 (분)',values:columns,valuesFormatCode:'0.0',fill:ink,line:quiet,
      points:columns.map((_,idx)=>({idx,fill:fill(idx),line:quiet}))}],
    barOptions:{direction:'column',grouping:'clustered',varyColors:false,gapWidth:width},
    chartFill:paper,plotAreaFill:paper,chartLine:quiet,plotAreaLine:quiet,
    xAxis:{visible:false,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
    yAxis:{visible:false,min:0,max,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
    dataLabels:{visible:false},
  });
  charts.push(now());
  chartSources['ppt/slides/charts/chart'+charts.length+'.xml']=source+
    ' 출발 시각은 '+timetable[week].map(clock).join(' / ')+'이다. 각 분의 30초에 도착해 다음 열차까지 기다리는 시간(분).'+(average?' 합계를 30명에게 균등하게 나눈 평균 표시.':'');
}

function schedule(week,cue){
  const s=page(week?'달라진 시각표':'오늘의 시각표');
  word(s,'Title',week?'둘째 주':'첫째 주',[43,19,400,120],42);
  word(s,'범위','여덟 시 몇 분에 떠날까？',[613,22,617,114],30,black,'right');
  const actual=timetable[week];
  const table=s.tables.add({rows:1,columns:4,values:[actual.map(m=>String(m).padStart(2,'0'))],
    left:0,top:129,width:1280,height:384,columnWidths:[320,320,320,320]});
  table.name='가상 역의 출발 시각 (분)';
  table.styleOptions={headerRow:false,totalRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false};
  table.rows[0].height=384;
  for(let j=0;j<4;j++){
    const cell=table.getCell(0,j);
    cell.margins={left:0,right:0,top:0,bottom:0};
    cell.borders={top:quiet,bottom:quiet,left:quiet,right:quiet};
    cell.fill=white;cell.anchor='center';
    cell.text.style=style(182,j===1||j===2?red:black,{bold:true,alignment:'center',verticalAlignment:'middle',wrap:'none'});
  }
  tables.push(now());
  word(s,'평균 간격','평균 배차 간격은 십 분',[38,516,1200,146],55,black,'center');
  notes(s,[cue],[source,'열차 네 대, 세 간격. '+actual.map(clock).join(', ')+'에 출발. 배차 간격 '+days[week].gaps.join(', ')+'분.']);
}
function pivot(week,cue,withChart=false){
  const s=page(week?'둘째 주 다음 차':'첫째 주 다음 차');
  word(s,'Title',week?'둘째 주':'첫째 주',[39,7,366,106],37);
  word(s,'승강장 도착','08:02:30 도착',[610,7,620,100],34,black,'right');
  if(withChart){
    draw(s,week,[6,99,1268,541],{solo:2,width:5});
    word(s,'승객','나',[81,week?90:436,103,59],28,red,'center');
    word(s,'도착 빈도','매분 30초에 한 명씩',[320,9,540,100],26,black,'center');
    word(s,'대기',week?'27분 30초':'7분 30초',[471,132,751,164],94,red,'right');
    word(s,'출발',week?'08:30 출발':'08:10 출발',[670,309,547,101],37,black,'right');
    word(s,'시작','08:00',[31,614,226,90],26);
    word(s,'도착 기준','막대 높이는 한 사람이 기다린 시간',[215,614,850,90],24,black,'center');
    word(s,'끝','08:30',[1014,614,226,90],26,black,'right');
  }else{
    // The position of seven stays fixed as a new tens digit appears.
    if(week)word(s,'십의 자리','2',[101,117,200,394],220,red,'right');
    word(s,'분 단위 대기','7',[278,117,196,394],220,red,'right');
    word(s,'분','분',[484,223,220,279],137);
    word(s,'초 단위 대기','30',[686,117,380,394],220,red,'right');
    word(s,'초','초',[1074,223,197,279],137);
    word(s,'출발',week?'다음 열차는 08:30 출발':'다음 열차는 08:10 출발',[29,539,1222,120],42,black,'center');
  }
  notes(s,[cue],[source,'모든 열차가 정각 분에 떠난다. 각 1분 구간 안에서 기다리는 시간은 일정한 속도로 줄어든다. 고르게 도착하는 경우 이 구간의 평균은 30초 지점에서의 대기와 같다. 출발 시각 자체는 연속시간에서 확률이 0인 점이다.','도착 시각 08:02:30. 대기 '+days[week].columns[2]+'분.']);
}

function area(week,flat,cue) {
  const s=page((week?'둘째 주':'첫째 주')+(flat?' 평균':' 합계'));
  draw(s,week,[6,99,1268,541],{average:flat,width:0,ink:red});
  const t=week?'둘째 주':'첫째 주';
  word(s,'Title',t,[36,7,286,112],37);
  word(s,'분포',flat?'기다린 시간을 똑같이 나누면':'서른 명의 기다림을 더하면',[364,9,874,109],29,black,'right');
  word(s,'합계',flat?(week?'13분 6초':'5분'):days[week].total+'분',[574,135,656,186],91,black,'right');
  const sum=week?'1분 ＋ 28분 × 14쌍':'50분씩 세 계단';
  word(s,'설명',flat?'한 사람의 평균 대기':sum,[655,302,566,80],27,black,'right');
  if(!flat)word(s,'승객','나',[81,week?90:436,103,59],28,black,'center');
  word(s,'시작','08:00',[31,614,226,90],26);
  word(s,'도착 기준','승강장에 온 시각',[363,612,566,93],24,black,'center');
  word(s,'끝','08:30',[1014,614,226,90],26,black,'right');
  notes(s,[cue],[source,method,week?'가장 긴 간격에 도착한 28명의 대기 시간을 양 끝부터 짝지으면 합이 28분인 쌍이 14개 나온다. 짧은 간격 두 곳의 합계는 1분이다.':'한 계단에 10명이 있다. 9분 30초와 30초를 시작으로 양 끝부터 짝지으면 합이 10분인 쌍이 5개 나온다.','사람마다 기다린 시간을 합해 30으로 나눈다. 전체 대기 '+days[week].total+'분, 1명당 평균 '+days[week].seconds+'초.']);
}


function finale(mode,cue){
  const s=page('첫 주보다 더 기다리는 시간 '+mode);
  word(s,'Title','평균 대기 시간',[36,7,544,112],37);
  word(s,'가정','승객이 고르게 도착한다면',[559,9,679,109],29,black,'right');
  if(mode<2) {
    const first=days[0].average,more=days[1].average-first;
    const columns=Array.from({length:30},(_,i)=>clock(i)+':30');
    const checks=[['첫째 주 평균',first,black],['둘째 주에 늘어난 시간',more,red]];
    chart(s,'bar',{
      position:box(6,99,1268,541),hasLegend:false,titlePlacement:'none',categories:columns,
      series:checks.map(([name,value,fill])=>({name,values:columns.map(()=>value),fill,line:quiet,valuesFormatCode:'0.0'})),
      barOptions:{direction:'column',grouping:'stacked',overlap:100,varyColors:false,gapWidth:0},
      chartFill:white,plotAreaFill:white,chartLine:quiet,plotAreaLine:quiet,
      xAxis:{visible:false,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
      yAxis:{visible:false,min:0,max:30,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
      dataLabels:{visible:false},
    });
    charts.push(now());
    chartSources['ppt/slides/charts/chart'+charts.length+'.xml']=source+
      ' 첫 주 평균 5분과 늘어난 8.1분을 더하면 둘째 주 평균 13.1분. 매분 한 명씩 도착하는 서른 명에게 평균을 똑같이 배분한 결과.';
    word(s,'평균 대기',mode?'8분 6초 더':'13분 6초',
      mode?[38,113,1204,257]:[574,135,656,186],mode?132:91,mode?red:black,mode?'center':'right');
    if(!mode)word(s,'설명','승객 한 명당 평균',[665,306,556,80],27,black,'right');
    // Both captions sit inside their matching bands in the native stacked chart.
    word(s,'늘어난 부분',mode?'둘째 주에 늘어난 시간':'둘째 주에 늘어난 8분 6초',[78,393,1124,127],39,white,'center');
    word(s,'기준','첫째 주의 5분',[78,538,1124,81],31,white,'center');
    word(s,'비교','두 주 모두 평균 배차 간격은 십 분',[75,632,1130,76],25,black,'center');
  }else{
    draw(s,0,[6,81,760,252],{ink:black});
    draw(s,1,[6,338,760,252],{ink:red});
    word(s,'기준','첫째 주',[807,110,398,66],28);
    word(s,'첫째 주','5분',[803,175,423,144],85);
    word(s,'다음','둘째 주',[807,376,398,66],28);
    word(s,'둘째 주','13분 6초',[800,451,463,134],73,red);
    word(s,'비교','긴 틈에 더 많은 사람이 들어옵니다',[55,614,1170,91],34,black,'center');
  }
  notes(s,[cue],[source,method,'두 평균의 차이는 8분 6초다.']);
}

function printTitle(s){
  word(s,'Title','기다림의',[25,171,769,361],152);
  word(s,'끝 두 글자','넓이',[798,167,449,365],163,red,'right');
}
function exitPrint(mode,cue){
  const s=page('열차에서 승객으로 '+mode);
  if(mode===0){
    draw(s,0,[4,0,1272,203],{max:28,width:16,ink:black});
    draw(s,1,[4,506,1272,203],{max:28,width:16,ink:red});
    printTitle(s);
    word(s,'첫째 주','첫째 주에 평균 5분',[32,3,1212,95],27);
    word(s,'둘째 주','둘째 주에 평균 13분 6초',[589,496,649,97],27,red,'right');
  }else if(mode===1) {
    draw(s,0,[7,0,1266,244],{max:28,ink:black});
    draw(s,1,[7,472,1266,244],{max:28,ink:red});
    word(s,'Title','기다림의 넓이',[32,6,1178,110],40);
    word(s,'첫째 주','첫째 주',[39,248,560,77],30);
    word(s,'둘째 주','둘째 주',[557,248,676,77],30,red,'right');
    word(s,'첫째 주 평균','5분',[31,284,531,198],109);
    word(s,'둘째 주 평균','13분 6초',[556,284,693,198],109,red,'right');
  }else if(mode===2) {
    draw(s,0,[5,0,1270,226],{max:28,width:8,ink:black});
    draw(s,1,[5,484,1270,226],{max:28,width:8,ink:red});
    word(s,'Title','첫째 주 평균 5분',[38,7,1180,89],30);
    word(s,'끝 두 글자','둘째 주 평균 13분 6초',[536,496,699,98],30,red,'right');
    word(s,'질문','모두 더 기다렸을까？',[26,228,1226,239],96,black,'center');
  }else{
    for(const w of [0,1]){
      draw(s,w,[5,484*w,1270,226],{max:28,width:8,base:black,ink:red,solo:[0,1]});
    }
    word(s,'Title','먼저 온 두 사람',[38,7,1180,89],30);
    word(s,'도착','08:00:30 도착',[39,250,449,84],31);
    word(s,'도착','08:01:30 도착',[39,335,449,84],31);
    word(s,'기다린 시간','9분 30초에서 30초로',[432,231,798,114],49,red,'right');
    word(s,'기다린 시간','8분 30초에서 30초로',[432,329,798,114],49,red,'right');
    word(s,'비교','둘째 주에 더 빨리 탔습니다',[522,504,702,100],27,black,'right');
  }
  notes(s,[cue],[source,method,'두 시간표의 차이가 개인마다 같지는 않다. 도착 시각에 따라 이전보다 대기가 짧은 사람도 있다.']);
}


const script=[
  '[0:00~0:13] [2초 위 그림을 가리킨다] “프랑스의 옛 열차 운행도입니다. 열차 대신 승객의 기다림을 그리면 어떤 모양일까요？”',
  '[0:13~0:28] “가상의 역입니다. 아침 여덟 시부터 반까지 네 대가 떠나요. 간격은 십 분씩 세 번입니다.” [2초 가운데 두 수를 짚는다]',
  '[0:28~0:46] “열차 두 대가 당겨져서 여덟 시 일 분과 이 분에 떠나요. 간격은 일 분, 일 분, 이십팔 분. 평균은 십 분이죠.” [3초 출발 시각을 본다]',
  '[0:46~0:56] “여덟 시 이 분 삼십 초에 오셨어요. 첫 주엔 칠 분 삼십 초를 기다리죠.”',
  '[0:56~1:08] [2초 새로 나타난 숫자를 보게 한다] “둘째 주엔 이십칠 분 삼십 초. 여러분의 운이 나빴을까요？”',
  '[1:08~1:29] “막대 하나가 한 사람입니다. 기다린 만큼 높아요. 매분 삼십 초에 한 명씩 오면 여러분은 세 번째예요.” [4초 세 번째 막대 아랫부분을 가리킨 채 넘긴다]',
  '[1:29~1:47] “앞의 두 사람은 삼십 초 만에 탔어요. 나머지 스물여덟 명은 여덟 시 반까지 기다려요.” [3초 왼쪽 두 칸과 나머지를 짚는다]',
  '[1:47~2:05] “첫 주의 막대를 붙입니다. 구 분 반과 삼십 초부터 짝지으면 십 분씩 다섯 쌍. 계단 하나의 넓이가 오십 분입니다.”',
  '[2:05~2:17] [2초 기울어진 윗부분을 아래로 내리는 손짓] “넓이는 그대로 두고 높이를 고르게 맞추면 한 사람에 오 분입니다.”',
  '[2:17~2:39] “둘째 주엔 이 큰 계단의 양 끝을 더해 볼까요？ 이십칠 분 삼십 초와 삼십 초, 합쳐서 이십팔 분입니다. 이런 열네 쌍에 앞의 일 분을 더합니다.” [3초 두 작은 막대를 짚는다] “삼백구십삼 분이죠.”',
  '[2:39~2:49] “서른 명에게 나누면 십삼 분 육 초입니다.” [3초 넓이가 같은지 살펴보게 한다]',
  '[2:49~3:06] “검은 부분이 첫 주의 오 분입니다. 그 위에 팔 분 육 초가 더 쌓였어요. 평균 배차 간격은 그대로인데 말이죠.” [2초 두 층을 짚는다]',
  '[3:06~3:20] [2초 두 그래프를 보여 준다] “승객이 고르게 오면, 더 많은 사람이 긴 틈에 걸려 더 오래 기다립니다.” [2초 멈춘다]',
];
function concert(){
  jacket(1,script[0]);
  for(const w of [0,1])schedule(w,script[w+1]);
  for(const w of [0,1])pivot(w,script[w+3]);
  for(const w of [0,1])pivot(w,script[w+5],true);
  for(const w of [0,1]){
    area(w,false,script[7+2*w]);
    area(w,true,script[8+2*w]);
  }
  finale(1,script[11]);
  exitPrint(0,script[12]);
}


function encore(){
  const changes=days[0].columns.map((v,i)=>days[1].columns[i]-v);
  const bands=[];
  for(const [n,diff] of changes.entries()){
    if(bands.at(-1)?.diff===diff)bands.at(-1).to=n;
    else bands.push({from:n,to:n,diff});
  }
  assert.deepEqual(bands.map(({from,to,diff})=>[to-from+1,diff]),[[1,-9],[1,-8],[8,20],[10,10],[10,0]]);
  assert.equal(changes.reduce((a,b)=>a+b,0),243);
  {
    const s=page('기다림의 넓이 · 두 번째 질문');
    print(s,'먼저 온 사람',[0,0,169,720],[255,43,229]);
    print(s,'나중에 온 사람',[1111,0,169,720],[1412,43,229]);
    word(s,'Title','기다림의 넓이',[177,43,926,101],28,black,'center');
    word(s,'늘어난 시간','8분 6초',[178,133,924,361],148,red,'center');
    word(s,'설명','둘째 주에 늘어난 평균 대기 시간',[178,490,924,117],39,black,'center');
    notes(s,['[0:00~0:12] “아까 본 그 역으로 돌아가 볼까요？ 같은 서른 명의 대기 시간이 평균 팔 분 육 초 늘었죠.”'],[source,credit,method]);
  }
  exitPrint(2,'[0:12~0:26] “매분 삼십 초에 온 서른 명 모두 더 오래 기다렸을까요？” [4초 관객이 예외를 찾을 틈을 둔다] “맨 앞을 보세요.”');
  exitPrint(3,'[0:26~0:41] [2초 빨간 두 막대만 가리킨다] “먼저 온 두 분은 삼십 초 만에 탔어요. 각각 구 분과 팔 분을 아꼈네요.”');
  {
    const s=page('서른 명의 대기 시간 변화');
    word(s,'Title','둘째 주에는 얼마나 기다렸을까？',[44,18,1204,95],35);
    const breakdown=[[-1,'덜'],[1,'더'],[0,'그대로']];
    breakdown.forEach(([sign,copy],i)=>{
      const count=changes.filter(v=>Math.sign(v)===sign).length;
      word(s,'합계 '+i,count+'명 '+copy,[[43,395,786][i],107,[344,382,448][i],162],60,i===0?red:black,['left','center','right'][i]);
    });
    const at=n=>clock(n)+':30';
    const groups=bands.map(({from,to,diff})=>[from===to?at(from):at(from)+'~'+at(to),(1+to-from)+'명',diff?Math.abs(diff)+'분 '+(diff<0?'덜':'더'):'변화 없음']);
    const values=[['매분 30초에 도착','인원','첫째 주와 비교한 대기 시간'],...groups];
    const t=s.tables.add({rows:6,columns:3,values,left:46,top:307,width:1186,height:354,columnWidths:[468,174,544]});
    t.name='도착한 분에 따른 주별 대기 시간 차이';
    t.styleOptions={headerRow:false,totalRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false};
    for(let r=0;r<values.length;r++){
      t.rows[r].height=59;
      for(let c=0;c<3;c++){
        const cell=t.getCell(r,c);
        cell.margins={left:0,right:0,top:0,bottom:0};
        cell.borders={top:quiet,bottom:quiet,left:quiet,right:quiet};
        cell.fill=white;cell.anchor='center';
        cell.text.style=style(r?26:22,r===1||r===2?red:black,{bold:r===0||c===2,alignment:c?'right':'left',verticalAlignment:'middle',wrap:'none'});
      }
    }
    tables.push(now());
    notes(s,['[0:41~1:02] “스무 분씩 더 기다린 분도 있네요. 맨 뒤 열 분은 두 주 모두 여덟 시 반 차를 탑니다.” [3초 마지막 줄을 짚는다] “평균이 늘어도 기다림이 똑같거나 줄어든 사람이 열두 명입니다.”'],[source,'여기서는 매분 한가운데 한 명씩, 두 주 모두 같은 서른 명이 온 예만 비교한다. 두 주의 대기 차이를 더하면 −9 −8 ＋ 8×20 ＋ 10×10 ＋ 10×0 = 243분이다. 평균 차이는 8분 6초다.']);
  }
}
if(variant==='--jackets'){
  for(let i=0;i<5;i++)jacket(i,'옛 운행도로 만든 강연 표지 시안입니다.');
}else if(variant==='--endings'){
  jacket(1,script[0]);
  for(const i of [0,1,2])finale(i,'평균과 두 주의 차이를 보여 줄 마지막 장 시안입니다.');
  for(const i of [0,1])exitPrint(i,'표지로 돌아가 두 주의 차이를 떠올립니다.');
}else if(variant==='--encore'){
  encore();
}else concert();
await exportDeck();
