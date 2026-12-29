// Rebuild with the original NASA photographs and the local EIA extract.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';
const [dest]=process.argv.slice(2);
const family='IBM Plex Sans KR';
const root='examples/total/';
const deck=await photographicDeck(family,dest);
const {presentation,style,chart,text,layout,photo,notes,save}=deck;
const page=layout('한낮의 일몰',{});
const near='#050505', black='#000000', white='#FFFFFF', ice='#D9DEF0', pink='#FF568B', rose='#FF6497';
const face=(sz,c=white,bold=false,alignment='left')=>style(sz,c,{wrap:'none',verticalAlignment:'middle',alignment,bold});
const t=(s,k,v,r,sz,c,bold,al)=>text(s,k,v,box(...r),face(sz,c,bold,al));
const mid=(s,k,v,r,sz,c,bold)=>t(s,k,v,r,sz,c,bold,'center');
const plate=[0,0,1280,720];
const sources={
 101:[1920,1280,'검은 원판 뒤로 가느다란 코로나가 길게 번진다.'],
 102:[1920,1920,'달 가장자리에 분홍빛 홍염이 비친다.'],
 104:[1920,1280,'댈러스 식물원 하늘 위쪽 한가운데에 검은 해가 작게 보인다.'],
 107:[1049,867,'달의 검은 가장자리 너머에 솟은 분홍빛 홍염.'],
 114:[1920,1323,'댈러스 식물원의 같은 하늘에 여러 순간의 해를 합성한 사진.'],
};
const raw=Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([idx,[w,h]])=>{
  const name='0'+idx+(idx==='107'?'-orig':'-large')+'.jpg';
  return [idx,{blob:await fs.readFile(root+name),w,h}];
})));
function shot(s,key,crop,frame=plate){
  photo(s,raw[key],'NASA '+key+' '+presentation.slides.items.length,sources[key][2],box(...frame),crop);
}
const csv=await fs.readFile(root+'april.csv','utf8');
const daily=csv.trim().split(/\r?\n/).slice(1).map(row=>row.split(',').map(Number));
assert(daily.length===24 && daily.every(([h],i)=>h===i+1));
// EIA hour 8 ends at 08:00 CDT. The chart spans 07:00 to 20:00.
const set=daily.slice(7,20);
const hours=set.map(([h])=>String(h-1).padStart(2,'0')+':00–'+String(h).padStart(2,'0')+':00');
const solar=set.map(([,mw])=>mw/1000);
assert.deepEqual(solar.slice(5,8),[12.289,3.397,10.876]);
assert(solar.every(v=>v>=0 && v<=14));
const dataSource='미국 에너지정보청(EIA) EIA930_BALANCE_2024_Jan_Jun.csv, ERCO, 04/08/2024. Hour Number 8–20의 Net Generation (MW) from Solar, 현지 종료 시각 기준. 한 시간의 가중 평균 MW를 1,000으로 나눠 GW로 표시. ';
const axes={visible:false,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null};
const chartSources={},chartSlides=[];
// Both views share the same centre, baseline and vertical scale. Target the hour by its start.
function columns(s,zoom=false){
  const data=zoom?solar.slice(5,8):solar;
  const start=zoom?12:7;
  const gap=zoom?17:22;
  chart(s,'bar',{
    position:box(30,180,1220,415),hasLegend:false,titlePlacement:'none',categories:zoom?hours.slice(5,8):hours,
    series:[{name:'ERCOT 태양광 시간 평균 출력 (GW)', values:data,valuesFormatCode:'0.000',fill:white,line:quiet,
      points:data.map((v,idx)=>({idx,fill:(start+idx===13?pink:white),line:quiet}))}],
    barOptions:{direction:'column',grouping:'clustered',varyColors:false,gapWidth:gap},
    chartFill:near,plotAreaFill:near,chartLine:quiet,plotAreaLine:quiet,
    xAxis:axes,yAxis:{...axes,min:0,max:14},dataLabels:{visible:false}
  });
  chartSlides.push(presentation.slides.items.length);
  chartSources['ppt/slides/charts/chart'+chartSlides.length+'.xml']=zoom?dataSource.replace('8–20의','13–15의'):dataSource;
}

function marks(s){
  // Show every third interval in full. The pink centre label sits under the question.
  for (const i of [0,3,6,9,12]){
    const v=hours[i].replaceAll(':00','')+'시';
    mid(s,'시각 '+(7+i),v,[640+(i-6)*90.7-84,590,168,68],i===6?26:23,i===6?rose:white,true);
  }
  mid(s,'단위','현지 시각, 막대 하나는 한 시간',[110,652,1060,50],19,ice);
}

const texas='ERCOT, April 2024 Monthly Report, p. 3, Total Solar Eclipse Recap. 일식 중 13:36 무렵 순간 출력 저점 0.7GW. 일몰은 ERCOT가 빠른 출력 변화에 사용한 비유다. https://www.ercot.com/files/docs/2024/04/30/ERCOT-Monthly-April-2024.pdf#page=3';
const dallas='NASA, 2024 Total Solar Eclipse: Where & When, Dallas 행. 현지 중부 일광절약시간(CDT) 개기식 시작 13:40, 최대 13:42, 끝 13:44. https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/where-when/';
const when='사진은 관측 장면을 보여 준다. 특정 분의 시계를 사진에서 읽을 수는 없다. 모든 시각은 2024년 4월 8일 미국 중부 일광절약시간(CDT).';
const credit=k=>'NASA/Keegan Barber, Dallas, 2024-04-08. '+sources[k][2]+' https://images.nasa.gov/details/NHQ20240408'+String(k).padStart(4,'0');
const range='두 기록은 관측 대상과 범위가 다르다. ERCOT 기록은 여러 발전소의 합산 출력이다. 시각 차이의 원인별 기여는 두 시각만으로 특정할 수 없다.';
const grid=dataSource+'https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_2024_Jan_Jun.csv';
const hour='EIA-930, About. 종료 시각으로 표시한 한 시간의 시간 가중 평균. 전력망이 계량하는 설비 기준이며 모든 가정용 설비를 포괄하지 않는다. https://www.eia.gov/electricity/930-content/about.html';
const average='EIA-930 기준 13:00–14:00 태양광 평균 3,397MW, 즉 3.397GW. ERCOT의 13:36 순간값으로 한 시간 평균을 구할 수 없다.';
const montage='여러 시각의 촬영본을 합친 작품이다. 각 장면을 등간격 또는 시간별 수치로 읽지 않는다.';
function speak(s,i,refs){
 const [a,b,...words]=script[i-1];
 notes(s,['['+a+'~'+b+']',...words],refs);
}
const route='미국 기상청 포트워스, 2024년 4월 8일 개기일식, 첫 경로도 설명. 북부와 중부 텍사스의 일부에서 댈러스보다 먼저 개기식이 시작됐다. https://www.weather.gov/fwd/eclipse2024';

const script = [
  [
    "0:00",
    "0:13",
    "[제목 뒤로 보이는 둥근 선을 따라 손을 움직인다.]",
    "“텍사스 전력망은 이날 일몰을 두 번 겪은 셈입니다. 첫 번째 일몰의 풍경을 보시죠.”",
    "[제목을 짚던 손을 거두며 넘긴다.]"
  ],
  [
    "0:13",
    "0:36",
    "[2초 동안 화면을 그대로 둔다.]",
    "“댈러스 식물원입니다. 화면 위쪽 한가운데, 저 빛나는 테가 보이세요? 달이 해를 완전히 덮기 시작한 건 몇 시였을까요?”",
    "[3초 동안 짐작할 시간을 준다. 화면 위쪽 중앙의 해로 손을 올리며 넘긴다.]"
  ],
  [
    "0:36",
    "1:01",
    "[흰 시각부터 가리킨다.]",
    "“현지 시각 오후 한 시 사십 분입니다. 달의 그림자는 텍사스를 가로질러 갑니다. 전력망에서 일식 중 태양광 출력이 가장 낮았던 순간도 이때였을까요?”",
    "[2초 동안 기다린 뒤 시계를 되돌리듯 손을 돌리며 넘긴다.]"
  ],
  [
    "1:01",
    "1:37",
    "[분홍색 시각을 짚고 잠시 손을 멈춘다.]",
    "“전력망의 기록을 볼까요? 오후 한 시 삼십육 분, 댈러스 개기식보다 약 사 분 전입니다. 왜 다를까요?”",
    "[2초 동안 기다리고 분홍빛 가장자리를 따라 손을 움직인다.]",
    "“달의 그림자는 다른 지역에 먼저 닿았습니다. 댈러스는 한 곳이지만, 전력망은 여러 곳의 태양광 출력을 더하죠. 그 합이 일식 중 약 영 점 칠 기가와트까지 떨어졌습니다.”",
    "[마지막 한 줄을 짚고 넘긴다.]"
  ],
  [
    "1:37",
    "2:04",
    "[막대를 왼쪽부터 따라가며 한낮과 저녁에 한 번씩 손을 낮춘다. 분홍 막대 아래의 구간을 짚는다.]",
    "“한 시간씩 끊어서 볼게요. 한낮에 푹 꺼졌다 돌아온 뒤 저녁에 다시 내려가죠. 정오부터 잰 한 시간은 약 십이 기가와트입니다. 그다음 분홍 막대는 얼마쯤 될까요?”",
    "[4초 동안 관객이 답하게 한다.]",
    "[가운데 막대에 손을 둔 채 넘긴다.]"
  ],
  [
    "2:04",
    "2:34",
    "[가운데와 양옆의 숫자를 차례로 짚는다.]",
    "“한 시 삼십육 분에는 약 영 점 칠. 그 순간을 품은 한 시간의 평균은 약 삼 점 사 기가와트였습니다. 빛이 줄어들 때도 다시 번질 때도 이 한 시간에 담겨요.”",
    "[2초 동안 세 막대의 높이를 함께 본다.]",
    "“정오부터 한 시간과 두 시부터 한 시간도 보세요. 골이 참 깊죠.”",
    "[숫자 아래의 시간 구간을 짚고 넘긴다.]"
  ],
  [
    "2:34",
    "3:00",
    "[처음 본 하늘을 가리킨 뒤 관객 쪽을 바라본다.]",
    "“다시 댈러스 식물원입니다. 아까는 저기 해가 하나였죠. 키건 바버가 여러 순간을 한 장에 포갰습니다. 왼쪽부터 따라가 볼까요?”",
    "[4초 동안 가늘어지다 돌아오는 빛을 함께 따라간다.]",
    "“전력망이 겪은 그날의 첫 번째 일몰입니다.”",
    "[말을 멈추고 식물원 사진에 머문다.]"
  ]
];

{
 const s=page(black);
 shot(s,102,[474,400,958]);
 mid(s,'Title','한낮의 일몰',[100,278,1080,226],119,white,true);
 mid(s,'Subtitle','2024년 4월 8일, 텍사스',[180,527,920,74],28,pink,true);
 speak(s,1,[credit(102),when,texas]);
}

{
 const s=page(black);
 shot(s,104,[0,61,1920]);
 t(s,'Title','댈러스 식물원',[43,593,590,101],31,white,true);
 speak(s,2,[credit(104),when,dallas]);
}

{
 const s=page(near);
 shot(s,101,[527,413,865]);
 mid(s,'Title','13:40',[296,165,688,225],121,white,true);
 mid(s,'Sub','댈러스 개기식 시작',[365,366,550,62],28,rose,true);
 speak(s,3,[credit(101),dallas,route,when]);
}

{
 const s=page(black);
 shot(s,107,[0,0,1010]);
 t(s,'Title','13:36',[50,41,861,301],171,rose,true);
 t(s,'Subtitle','댈러스 개기식 시작 약 4분 전',[70,341,761,88],32,white,true);
 t(s,'Sub','텍사스 전력망의 태양광 출력이\n일식 중 가장 낮은 약 0.7GW를 기록했습니다',[71,425,760,123],22,white,false);
 speak(s,4,[credit(107),when,texas,dallas,range,route]);
}

{
 const s=page(near);
 mid(s,'Title','오후 한 시부터 한 시간 평균은?',[20,19,1240,104],49,white,true);
 mid(s,'Subtitle','텍사스 전력망의 태양광 출력 (GW)',[64,123,1152,60],24,ice);
 columns(s);
 mid(s,'정오부터',solar[5].toFixed(3),[467,174,164,60],19,white,true);
 mid(s,'둘부터',solar[7].toFixed(3),[649,215,164,60],19,white,true);
 mid(s,'답','?',[594,335,92,135],57,rose,true);
 marks(s);
 speak(s,5,[texas,grid,hour]);
}

{
 const s=page(near);
 t(s,'Title','13:00–14:00',[61,25,638,145],73,white,true);
 t(s,'한 시간','태양광 한 시간 평균 출력',[707,59,522,90],29,white,true,'right');
 columns(s,true);
 for(let i=0;i<3;i++){
   const x=640+(i-1)*393;
   mid(s,'시간대 '+i,hours[i+5],[x-196.5,590,393,65],28,i===1?rose:white,true);
   const y=i===1?273:296;
   mid(s,'태양광 '+i,solar[i+5].toFixed(3),[x-190,y,380,106],i===1?77:57,i===1?pink:near,true);
   mid(s,'단위 '+i,'GW',[x-116,y+107,232,55],25,i===1?pink:near,true);
 }
 speak(s,6,[grid,hour,average]);
}

{
 const s=page(black);
 shot(s,114,[0,56,1920]);
 t(s,'Title','댈러스 식물원',[43,563,587,85],31,white,true);
 t(s,'Subtitle','여러 시각의 하늘을 합친 사진',[44,631,682,60],21,white,true);
 speak(s,7,[credit(114),montage,texas,grid,average]);
}

await save(7,{charts:chartSlides,chartSources});
