import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';

const [dest,edition='talk']=process.argv.slice(2);
assert(['talk','all','europe'].includes(edition));
const d=await photographicDeck('Noto Sans CJK KR',dest);
const {layout,text,style,notes,photo,save,chart}=d;
const P=layout('핀에어 2024년 운송 실적',{});
const ink='#041B53',blue='#0C36B4',white='#FFFFFF',lemon='#FFEA7D',moss='#15617E',ice='#B9E4FA',milky='#F6F4EB';
const face=(pt,c,bold=true,align='left')=>style(pt,c,{alignment:align,wrap:'none',verticalAlignment:'middle',bold});
const t=(s,key,v,r,pt,c=ink,b=true,al='left')=>text(s,key,v,box(...r),face(pt,c,b,al));
const center=(s,k,v,r,pt,c=ink,b=true)=>t(s,k,v,r,pt,c,b,'center');
const urls=["https://news.cision.com/finnair/r/finnair-traffic-performance-in-december-2023%2Cc3904495","https://news.cision.com/finnair/r/finnair-traffic-performance-in-december-2024%2Cc4088763","https://investors.finnair.com/files/documents/finnair-annual-report-2024.pdf#page=9","https://investors.finnair.com/files/documents/finnair-annual-report-2024.pdf#page=41"];
const refs=['핀에어 2023년 12월 실적 공시. Total traffic과 Europe, 연간 누계. ','핀에어 2024년 12월 실적 공시. Total traffic과 Europe, 연간 누계. ','핀에어 2024년 연차보고서 9쪽, 여객 수송 실적. ','핀에어 2024년 연차보고서 41쪽. Traffic, 지표의 정의. '].map((p,i)=>p+urls[i]);
const art='독립 해설용 AI 삽화. 가상의 종이 모형으로 표현했다.';
const extra='같은 비행기에 앉을 수 있는 좌석 수와 구별한다. 두 구간에서 각각 한 좌석만 공급하는 가상의 산수 예제다.';
const captions=[
 '빨간 안전띠와 흰 머리 받침이 달린 파란 비행기 좌석 모형.',
 '파란 비행기 좌석에서 빨간 안대를 하고 잠든 승객의 종이 모형.',
 '하늘색 종이 위에 하얀 구름이 겹쳐 있다.',
 '파란 비행기 좌석에서 작은 책을 읽는 승객의 종이 모형.',
 '짙은 남색 하늘을 나는 노란 종이비행기.'
];
const raw=await Promise.all(['seat','ticket','cloud','reader','blue'].map(async (k,i)=>{
 const blob=await fs.readFile('examples/air/'+k+'.png');
 const [w,h]=[16,20].map(j=>blob.readUInt32BE(j));
 assert.deepEqual([w,h],(i===2||i===4)?[1672,941]:[1024,1536]);
 return {blob,w,h,contentType:'image/png',name:k};
}));
let serial=0;
function pic(s,i,x,y,w){
 const r=raw[i];
 const rect=(i===2||i===4)?box(0,0,1280,720):box(x,y,w,w*1.5);
 const part=(i===2||i===4)?[0,.25,1672]:[0,0,r.w];
 return photo(s,r,r.name+' '+(++serial),captions[i],rect,part);
}
const foot=(s,cues=[],ids=[0,1,2],img=true,more=[])=>notes(s,cues,[...ids.map(i=>refs[i]),...(img?[art]:[]),...more]);

// Finnair, YTD columns in the December releases. Input in units of 100
// passengers and 100,000 seat-km / passenger-km, from the reported tenths.
const all=[[109833,361545,276264],[116545,382593,290002]];
const eu=[[70960,147600,116189],[76462,162687,122348]];
const diff=(g,j)=>g[1][j]-g[0][j];
const pp=g=>g.map(r=>r[2]/r[1]*100);
const growth=(g,j)=>diff(g,j)/g[0][j]*100;
const pretty=x=>x.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const gain=g=>[0,1,2].map(j=>Number(growth(g,j).toFixed(1)));
const count=diff(all,0)*100;
const part=diff(eu,0)/diff(all,0)*100;
const change=g=>pp(g)[1]-pp(g)[0];
assert.deepEqual(gain(all),[6.1,5.8,5]);
assert.deepEqual(gain(eu),[7.8,10.2,5.3]);
assert.deepEqual(pp(all).map(pretty),['76.4','75.8']);
assert.deepEqual(pp(eu).map(pretty),['78.7','75.2']);
assert.equal(count,671200);
assert.equal(diff(eu,0)*100,550200);
assert.equal(pretty(part),'82.0');
const comparison='전년 대비 증가율. 두 해의 가중 탑승률은 각 연도의 유상여객킬로미터를 공급좌석킬로미터로 나눈 값이다. 공시된 대권거리 기준이다.';
const letter=g=>g===all?'전 노선':'유럽 노선';
function actualFoot(s,idx,cues){
 const e=idx===eu?'유럽은 핀란드 국내선과 별도다. 순증 인원은 유럽 550,200명과 전 노선 671,200명의 비율을 살핀다.':'승객은 수송 인원이다. 2024년 12월 실적 공시의 연간 누계에는 1~11월 정정분이 들어 있다.';
 foot(s,cues,[0,1,2,3],true,[comparison,e]);
}

const silent={visible:false,tickLabelPosition:'none',line:quiet,minorGridlines:null,majorGridlines:null};
const chartSources={};
function bar(s,rect,series,names,max,bg,source,gap=0,kind='stacked'){
 chart(s,'bar',{
  position:box(...rect),hasLegend:false,titlePlacement:'none',
  categories:names,series:series.map(x=>({line:quiet,...x})),
  barOptions:{direction:'bar',grouping:kind,overlap:kind==='stacked'?100:0,gapWidth:gap,varyColors:false},
  chartFill:bg,plotAreaFill:bg,chartLine:quiet,plotAreaLine:quiet,xAxis:silent,yAxis:{...silent,min:0,max},
  dataLabels:{visible:false}
 });
 const order=1+Object.keys(chartSources).length;
 chartSources['ppt/slides/charts/chart'+order+'.xml']=source;
}
const flight=[1000,3000];
const dists=flight.map(n=>n.toLocaleString('en-US'));
const total=flight[0]+flight[1];
const rate=flight.map(n=>n*100/total);
function bars(s,rect,pax,bg,pay,empty){
 bar(s,rect,flight.map((n,i)=>({name:(i?'긴':'짧은')+' 구간의 공급량 (좌석·km)',values:[n],valuesFormatCode:'#,##0',fill:pax===i?pay:empty})),['가상 운항'],total,bg,extra);
}

// These roles recur in the story. The graphic, calculation and numbers can be edited separately.
const slot=(r,size,color=ink,bold=true,align='left',type='body')=>[box(...r),face(size,color,bold,align),type];
const cover=layout('구름 위의 한 자리',{
  Period:slot([63,42,655,66],24),
  Title:slot([50,121,676,180],117,blue,true,'left','title'),
  'Title continuation':slot([48,297,686,202],124,blue),
  Subtitle:slot([65,572,731,82],32,ink,false,'left','subtitle')
});
const day=layout('승객 수의 변화',{
  Period:slot([63,42,690,66],24),
  Title:slot([63,133,710,102],43,ink,true,'left','title'),
  Amount:slot([43,205,732,238],110,blue),
  Change:slot([63,456,726,88],33),
  Subtitle:slot([65,568,750,78],27,ink,false,'left','subtitle')
});
const night=layout('두 구간의 합',{
  Title:slot([54,27,715,97],43,white,true,'left','title'),
  Subtitle:slot([58,135,739,59],22,white,false,'left','subtitle'),
  Unit:slot([754,64,157,71],29,white),
  Rate:slot([848,19,373,174],109,lemon,true,'right'),
  Quotient:slot([844,173,362,71],32,white,false,'right')
});
const ground=layout('해마다 달라진 두 거리',{
  Title:slot([52,72,1003,99],42,white,true,'left','title'),
  Subtitle:slot([57,18,952,61],21,white,false,'left','subtitle'),
  Measure:slot([58,566,183,81],32,white),
  Comparison:slot([237,548,630,117],42,white),
  Gap:slot([889,566,323,87],33,white,true,'right')
});

function opening(){
 const s=cover(ice,{Period:'핀에어 운송 실적    2024',Title:'좌석도','Title continuation':'날아간다',Subtitle:'승객이 늘면 탑승률도 오를까'});
 pic(s,2);
 pic(s,0,746,37,401);
 foot(s,['구름 위로 좌석 하나가 떠올랐습니다. 손님이 늘면 이 항공사의 탑승률은 어떻게 될까요? [손을 들어 예측해 본다]']);
}
function event(final){
 const s=day(ice,{
  Period:'핀에어 2024년 전 노선',
  Title:final?'여객 탑승률':'승객 수',
  Amount:final?'75.8%':'+'+Math.round(count/10000)+'만 명',
  Change:final?'전년보다 0.6%p 하락':'전년보다 6.1% 늘었는데',
  Subtitle:final?'좌석이 날아간 거리가 더 빨리 늘었다':'탑승률은 76.4%에서 75.8%로'
 });
 pic(s,2);
 pic(s,final?3:1,746,37,401);
 actualFoot(s,all,final?[
  '핀에어로 돌아오면 사정이 조금 다릅니다. 손님들이 이동한 거리도 늘었습니다. 좌석이 이동한 거리의 합은 그보다 더 빠르게 늘었죠.',
  '승객이 늘었다는 뉴스를 만나면 한 가지 더 물어보세요. 손님과 좌석은 각각 얼마나 멀리 갔을까요?'
 ]:[
  '핀에어는 전년보다 수송 인원이 약 67만 명 늘었습니다. 같은 해 탑승률은 오히려 0.6퍼센트포인트 떨어졌죠.',
  '그 까닭을 알려면 이 승객이 어디까지 갔는지 봐야 합니다.'
 ]);
}

function closer(){
 const s=day(lemon,{
  Period:'핀에어 2024년 유럽 노선',
  Title:'승객 수',Amount:'+'+Math.round(diff(eu,0)/100)+'만 명',
  Change:'전년보다 7.8% 증가',Subtitle:'전 노선에서 늘어난 67만 명의 82%'
 });
 photo(s,raw[1],'portrait '+(++serial),'안대를 쓰고 잠든 승객의 얼굴과 노란 옷을 크게 잘라 보였다.',
  box(619,0,661,720),[0,26,920]);
 actualFoot(s,eu,[
  '유럽으로 좁혀 볼까요? 67만 1,200명 중 55만 200명. 회사 전체의 승객 순증분 가운데 유럽 노선의 몫이 약 82퍼센트입니다. 핀란드 국내선은 따로 셉니다.',
  '좌석 공급 쪽은 얼마나 빨리 늘었을까요?'
 ]);
}

function tableside(g){
 const pct=gain(g).slice(1).toReversed(),parts=pp(g).map(pretty);
 const colors=[lemon,white];
 const s=ground(ink,{
  Title:g===all?'좌석이 날아간 거리가 더 빨리 늘었다':'유럽에서 격차가 더 컸다',
  Subtitle:'핀에어 '+letter(g)+'   /   2024년 전년 대비',Measure:'탑승률',
  Comparison:parts[0]+'%에서 '+parts[1]+'%로',Gap:pretty(-change(g))+'%p 하락'
 });
 pic(s,4);
 const a=g===all;
 const x0=376;
 const w=970-x0;
 bar(s,[x0,139,w,388],[{
  name:'증가율 (%)',values:pct.toReversed(),valuesFormatCode:'0.0',fill:colors[1],
  points:[{idx:0,fill:colors[1],line:quiet},{idx:1,fill:colors[0],line:quiet}]
 }],['좌석 공급량','유상 여객 운송량'],11,'none',comparison+' '+letter(g)+' '+refs[1],72);
 for(const j of [0,1]){
  // Reposition all four annotations after changing the shared scale or the traffic data.
  const y=139+j*194;
  const x=x0+w*(.02+.96*pct[j]/11);
  const c=colors[j];
  t(s,'대상 '+j,j?'좌석이 날아간 거리':'승객이 날아간 거리',[54,y+29,330,68],28,c);
  t(s,'거리 '+j,j?'전체 좌석 공급량':'유상 여객 운송량',[56,y+111,312,51],22,white,false);
  t(s,'증가율 '+j,'+'+pretty(pct[j])+'%',[x+16,y+24,286,139],49,c);
 }
 foot(s,a?[
  '핀에어의 전 노선을 합쳐 봅시다. 위쪽은 요금을 내고 탄 손님이 이동한 거리의 합, 아래쪽은 모든 좌석이 이동한 거리의 합입니다. 한 구간마다 사람 수와 좌석 수에 거리를 곱한 뒤 더했죠.',
  '사람 수는 6.1퍼센트 늘었지만 이동한 거리를 합치면 5.0퍼센트 늘었습니다. 좌석 쪽은 5.8퍼센트 늘었어요. 분모가 더 빨리 커져 탑승률은 내려갔습니다. 탑승률은 두 거리의 비율이라 증가율 차이와 하락 폭은 달라요.'
 ]:[
  '전 노선과 눈금이 같습니다. 아래쪽 막대가 어디까지 길어졌는지 보세요. 유럽 노선의 승객은 7.8퍼센트 늘었습니다. 좌석 공급량의 증가율이 여객 운송량 증가율의 두 배에 가깝습니다.',
  '여객 운송량은 늘었는데도 탑승률은 3.5퍼센트포인트 내려갔습니다. 이건 유럽 노선 안에서 일어난 변화입니다.'
 ],[0,1,2,3],true,[comparison,'노선별로 수와 거리를 곱한 뒤 합산했다. 막대는 증가율이며 두 해의 탑승률 차이와 구별한다.']);
}

function shortOrLong(pax){
 const s=night(ink,{
   Title:'두 노선에 한 자리씩',Subtitle:'가상 운항     승객 한 명, 두 좌석 합쳐 4,000 km',
   Unit:'탑승률',Rate:rate[pax]+'%',Quotient:dists[pax]+' ÷ 4,000'
 });
 bars(s,[48,542,1184,118],pax,ink,lemon,'#295392');
 for(const [i,x] of [218,790].entries()){
   pic(s,+(i===pax),x-109,215,218);
   center(s,'구간 '+i,dists[i]+' km',[x-139,549,278,102],35,i===pax?ink:white);
 }
 foot(s,pax?[
  '자는 모습은 똑같죠. 이번에는 긴 쪽에 탔습니다. 노란 부분이 세 배가 됐어요.',
  '승객은 여전히 한 명입니다. 요금을 낸 손님이 이동한 거리를 모든 좌석이 이동한 거리로 나누면 이 비율이 나옵니다.'
 ]:[
  '각각 딱 한 자리씩만 파는 두 노선을 상상해 보세요. 손님이 표를 사서 짧은 구간에 탔습니다.',
  '[띠 전체를 짚는다] 각각 천과 삼천 킬로미터를 날아 합이 사천입니다. 그중 노란 부분만 사람이 탔어요.',
  '이 손님이 처음부터 오른쪽을 택했다면 어떻게 될까요? [잠깐 기다린다]'
 ],[3],true,[extra]);
}

const three='가상 운항 예제. 1,000 km 구간 두 자리, 3,000 km 구간 한 자리다. 공급량은 5,000좌석·km로 같고 유상 여객 운송량만 바뀐다.';
function twoSeats(end){
 const side=end?0:1;
 const offer=[flight[0]*2,flight[1]];
 const carried=offer[side];
 const marked=carried*100/5000;
 const s=night(ink,{
  Title:end?'두 명이 짧은 쪽에 타면':'한 명이 긴 쪽에 타면',
  Subtitle:'가상 운항     세 좌석 합쳐 5,000 km',
  Unit:'탑승률',Rate:marked+'%',
  Quotient:carried.toLocaleString('en-US')+' ÷ 5,000'
 });
 bar(s,[48,542,1184,118],offer.map((n,i)=>({
   name:(i?'긴 구간 한 자리':'짧은 구간 두 자리')+' (좌석·km)',
   values:[n],valuesFormatCode:'#,##0',fill:side===i?lemon:'#295392'
 })),['가상 운항'],5000,ink,three);
 const indices=end?[3,1,0]:[0,0,1];
 for(const [i,x] of [185,406,864].entries())pic(s,indices[i],x-103,234,206);
 center(s,'첫 구간','1,000 km × 2석',[80,548,440,104],35,end?ink:white);
 center(s,'둘째 구간','3,000 km × 1석',[562,548,616,104],35,end?white:ink);
 foot(s,end?[
   '표를 산 사람이 한 명 더 늘었습니다. 그런데 두 사람이 천 킬로미터씩 가면 합쳐서 이천입니다. 아까 혼자서 간 삼천보다 짧지요.',
   '승객 수가 늘어도 노란 구간이 더 짧아질 수 있습니다.'
  ]:[
   '이제 다시 가상 노선입니다. 짧은 구간에 한 자리를 더 마련했습니다. 왼쪽 두 자리를 비우고 저 손님만 긴 쪽을 타면 삼천 나누기 오천, 60퍼센트입니다.',
   '이제 이 손님과 친구가 함께 왼쪽에 타고 오른쪽이 비면 어떨까요? [먼저 답을 듣고 넘긴다]'
  ],[3],true,[three]);
}

function schedule(s,g,x,y,widths,heights,opt={}){
 const fmt=z=>z.toLocaleString('en-US');
 const rows=[
  ['지표','2023년','2024년','전년 대비'],
  ['수송 인원 (명)',...g.map(r=>fmt(r[0]*100)), '+'+pretty(growth(g,0))+'%'],
  ['공급량 (백만 좌석·km)',...g.map(r=>pretty(r[1]/10)), '+'+pretty(growth(g,1))+'%'],
  ['운송량 (백만 인·km)',...g.map(r=>pretty(r[2]/10)), '+'+pretty(growth(g,2))+'%'],
  ['탑승률',...pp(g).map(r=>r.toFixed(1)+'%'),'−'+pretty(-change(g))+'%p']
 ];
 const sum=a=>a.reduce((a,b)=>a+b);
 const ledger=s.tables.add({rows:rows.length,columns:4,values:rows,...box(x,y,sum(widths),sum(heights)),columnWidths:widths});
 ledger.name=letter(g)+' 실적';
 ledger.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 const hair={style:'solid',width:1.5,fill:opt.ink||ink};
 for(const [i,row] of rows.entries()){
  ledger.rows[i].height=heights[i];
  for(const [j] of row.entries()){
   const cell=ledger.getCell(i,j);
   cell.fill='none';
   cell.anchor='center';
   const c=i===4?(opt.accent||blue):(opt.ink||ink);
   cell.text.style=face((i===0?18.5:j===0?19:i===4?24:22)+(opt.plus||0),c,i===0||i===4,j?'right':'left');
   cell.margins={left:0,right:0,top:0,bottom:0};
   cell.borders={left:quiet,right:quiet,top:[1,4].includes(i)?hair:quiet,bottom:[0,3].includes(i)?hair:quiet};
  }
 }
}
function facts(g){
 const a=g===all;
 const s=P(a?milky:ink);
 const q=a?ink:white;
 const p=a?blue:lemon;
 pic(s,a?1:3,928,92,332);
 t(s,'대상','핀에어   /   2024년 '+letter(g)+(a?'':' (핀란드 국내선 제외)'),[44,22,846,59],21,q);
 t(s,'머리','승객은 '+pretty(growth(g,0))+'% 증가',[37,83,864,93],54,p);
 t(s,'둘째 줄','탑승률은 '+pretty(-change(g))+'%p 하락',[37,177,874,95],54,p);
 t(s,'이유','좌석 공급이 유상 여객 운송량보다 더 빨리 늘었다.',[44,290,864,53],24,q,false);
 schedule(s,g,44,362,[287,197,192,168],[44,51,51,51,56],{ink:q,accent:p});
 t(s,'산식','탑승률 = 운송량 ÷ 공급량. 두 값 모두 구간별 대권거리를 반영했다.',[43,620,859,43],16.5,q,false);
 t(s,'출처','핀에어 2024년 연차보고서 9·41쪽, 2023년과 2024년 12월 운송 실적 연간 누계',[43,661,860,38],15.5,q,false);
 actualFoot(s,g,[]);
}

if(edition==='talk'){
  opening();
  event(false);
  shortOrLong(0);
  shortOrLong(1);
  tableside(all);
  closer();
  tableside(eu);
  twoSeats(false);
  twoSeats(true);
  event(true);
  await save(10,{charts:[3,4,5,7,8,9],chartSources});
}else{
  facts(edition==='all'?all:eu);
  await save(1,{coverRole:'none',tables:[1]});
}
