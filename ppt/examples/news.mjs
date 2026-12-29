// One-page readings of the same 2024 Texas generation data.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';
const [dest,mode='curves']=process.argv.slice(2);
assert(['curves','letter'].includes(mode));
const font='IBM Plex Sans KR';
const {layout,text,chart,photo,style,notes,save}=await photographicDeck(font,dest);
const file='examples/total/april.csv';
const data=(await fs.readFile(file,'utf8')).trim().split(/\r?\n/).slice(1).map(r=>r.split(',').map(Number));
assert(data.length===24 && data.every(([h],i)=>h===i+1));
const [noon,one]=data.slice(12,14),gas=one[2]-noon[2],solar=one[1]-noon[1];
assert.deepEqual([noon,one,gas,solar],[[13,12289,20191],[14,3397,26446],6255,-8892]);
const n=x=>Math.abs(x).toLocaleString('en-US');
const axes={visible:false,tickLabelPosition:'none',line:quiet,minorGridlines:null,majorGridlines:null};
const sources='EIA, EIA930_BALANCE_2024_Jan_Jun.csv, ERCO, Data Date 04/08/2024. Net Generation (MW) from Natural Gas / Solar. 미국 중부 일광절약시간(CDT). ';
const refs=[
 sources+'Hour Number 13과 14의 값은 각각 12시부터 13시, 13시부터 14시까지의 시간 가중 평균이다. https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_2024_Jan_Jun.csv',
 'Time reporting과 Net generation. 전력망 운영자가 계량한 설비에 한한다. https://www.eia.gov/electricity/930-content/about.html',
 'EIA, 2024-04-12. 일식이 발전에 미친 영향과 구름, 다른 발전원에 관한 설명. 이 그림은 두 열의 전후 차이만 계산했다. https://www.eia.gov/TodayinEnergy/detail.php?id=61824',
];
const alt='같은 날 12~13시에서 13~14시로 넘어갈 때 천연가스는 20,191에서 26,446MW로, 태양광은 12,289에서 3,397MW로 변했다.';
const cues=['일식 당일 텍사스 ERCOT 전력망에서 오후 한 시부터 두 시까지 태양광 평균 출력은 앞선 한 시간보다 8,892메가와트 줄었습니다. 같은 두 구간을 비교하면 천연가스 발전은 6,255메가와트 늘었습니다.',alt,'12~13시에도 이미 부분식이 시작되었다. 두 발전원의 변화량만으로 대체율을 단정하지 않는다.'];
const L=layout('텍사스의 일식',{});
const face=(pt,c,a='left',b=true)=>style(pt,c,{bold:b,alignment:a,wrap:'none',verticalAlignment:'middle'});
const t=(s,name,v,pos,p,c,a,b)=>text(s,name,v,box(...pos),face(p,c,a,b));
const chartSources={};
const link=s=>chartSources['ppt/slides/charts/chart'+(Object.keys(chartSources).length+1)+'.xml']=sources+s+' '+alt;

const sun=mode==='curves'?{blob:await fs.readFile('examples/total/0101-large.jpg'),w:1920,h:1280}:null;
const credit='NASA/Keegan Barber, NHQ202404080101. 2024년 4월 8일 미국 텍사스 댈러스의 일식. 사진에서 특정 분이나 출력을 읽을 수 없다. https://images.nasa.gov/details/NHQ202404080101';

function curves(){
 const yellow='#FFDF23',ink='#19151B',blue='#183BC4';
 const s=L(yellow);
 t(s,'날짜','2024년 4월 8일 미국 텍사스 ERCOT 전력망',[43,17,710,50],18,ink,'left',false);
 t(s,'자료','자료 EIA-930     사진 NASA/Keegan Barber',[718,17,518,50],17,ink,'right',false);
 t(s,'표제','일식 때 엇갈린 태양광과 천연가스 발전',[38,59,1206,119],53,ink);
 const r=data.slice(10,17),hours=r.map(([h])=>(h-1)+'~'+h);
 const axis={typeface:font,fontSize:'16pt',fill:ink};
 chart(s,'line',{
  position:box(15,247,786,327),categories:hours,hasLegend:false,titlePlacement:'none',
  series:[
   {name:'천연가스 (MW)',values:r.map(d=>d[2]),valuesFormatCode:'#,##0',line:{style:'solid',width:11,fill:blue},fill:blue,marker:{symbol:'square',size:10,fill:blue},smooth:false},
   {name:'태양광 (MW)',values:r.map(d=>d[1]),valuesFormatCode:'#,##0',line:{style:'solid',width:11,fill:ink},fill:ink,marker:{symbol:'circle',size:12,fill:ink},smooth:false}
  ],
  lineOptions:{grouping:'standard',smooth:false,varyColors:false},
  chartFill:yellow,plotAreaFill:yellow,chartLine:quiet,plotAreaLine:quiet,
  xAxis:axes,
  yAxis:{position:'left',visible:true,min:0,max:30000,majorUnit:10000,tickLabelPosition:'low',numberFormatCode:'#,##0',textStyle:axis,line:quiet,
    majorGridlines:{style:'solid',fill:'#D0AC26',width:1},minorGridlines:null}
 });
 link('Hour Number 11~17의 한 시간 평균 순출력, 원자료 단위 그대로 표시.');
 // The photo sits in the gap between the series. Each label lines up with one pair of points.
 for (const [i,h] of hours.entries()){
   t(s,'구간 '+(i+10),h,[446+96.6*(i-3)-48,566,96,55],i===3?19:16,ink,'center',i===3);
 }
 t(s,'시간','미국 중부 시각, 한 시간 평균 출력 (MW)',[43,185,753,57],23,ink);
 t(s,'비교','13~14시, 직전 한 시간 대비',[838,185,430,57],22,ink);
 for (const [j,y,c,name,d] of [[2,248,blue,'천연가스',gas],[1,431,ink,'태양광',solar]]){
   t(s,name,name,[838,y,395,44],21,c);
   t(s,name+' 변화',(d>0?'+':'−')+n(d),[832,y+25,430,118],68,c);
   t(s,name+' 원값',n(noon[j])+'에서 '+n(one[j])+' MW로',[838,y+133,431,45],18,c,'left',false);
 }
 t(s,'해석 범위','천연가스가 태양광 감소분을 얼마나 메웠는지는 두 발전원의 증감만으로 알 수 없다.',[43,630,1200,65],20,ink,'left',false);
 photo(s,sun,'댈러스 개기일식','두 선 사이의 일식 사진은 그날 댈러스 하늘이다. 그래프의 관측값이 아니다.',box(387,346,118,118),[428,101,1053],'ellipse');
 notes(s,cues,[...refs,credit]);
}

function letter(){
 const milk='#F5F0E8',ink='#15282D',clay='#B23B18',sea='#006057';
 const s=L(milk);
 t(s,'날짜','2024년 4월 8일 텍사스 ERCOT 전력망',[51,19,764,48],18,ink,'left',false);
 t(s,'자료','미국 에너지정보청 EIA-930',[824,19,403,48],18,ink,'right',false);
 t(s,'표제','한낮의 일식, 태양광은 줄고 가스 발전은 늘었다',[43,69,1200,104],43,ink);
 t(s,'기준','현지 시각 12~13시에서 13~14시로 넘어갈 때의 평균 출력 변화 (MW)',[50,179,1182,54],23,ink,'left',false);
 chart(s,'bar',{
   position:box(19,259,1242,322),categories:['천연가스','태양광'],hasLegend:false,titlePlacement:'none',
   series:[{name:'직전 한 시간 대비 평균 출력 차이 (MW)',values:[gas,solar],valuesFormatCode:'+#,##0;-#,##0;0',fill:sea,line:quiet,
     points:[sea,clay].map((fill,idx)=>({idx,fill,line:quiet}))}],
   barOptions:{direction:'bar',grouping:'clustered',gapWidth:6,varyColors:false},
   chartFill:milk,plotAreaFill:milk,chartLine:quiet,plotAreaLine:quiet,
   xAxis:axes,yAxis:{...axes,min:-9000,max:9000},dataLabels:{visible:false}
 });
 link('한 시간 평균 순출력의 차이. Hour Number 14에서 13을 뺀 값(MW).');
 for (const [i,j,label,d,k] of [[0,1,'태양광',solar,341],[1,2,'천연가스',gas,499]]){
   const a=i?'right':'left';
   t(s,label,label,[i?670:224,k-73,380,57],23,milk,i?'left':'right');
   t(s,label+' 증감',(i?'+':'−')+n(d),[i?664:203,k-47,405,126],63,milk,i?'left':'right');
   t(s,label+' 평균',n(noon[j])+' MW에서 '+n(one[j])+' MW로',[i?37:671,k-38,568,76],26,ink,a,true);
 }
 t(s,'주의','두 발전원의 변화량만으로는 천연가스가 태양광 감소분을 얼마나 메웠는지 알 수 없다.',[49,618,1192,62],19,ink,'left',false);
 notes(s,cues,refs);
}

if(mode==='curves')curves();else letter();
await save(1,{charts:[1],chartSources,coverRole:'none'});
