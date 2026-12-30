import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../../examples/photographs.mjs';
import {quiet} from '../../tools/engine.mjs';

const [dest,mode,...rest]=process.argv.slice(2);
assert(['slice','whole','bare','memo','tag','light','enter'].includes(mode)&&!rest.length);
const {text,notes,photo,layout,style,save,chart}=await photographicDeck('Gowun Batang',dest,{
 portrait:['tag','light','enter'].includes(mode)
});
const sources=[null];
const names=['','탕 안 빨간 목욕 의자 한 개','청록색 타일에 박힌 둥근 황동 배수구','빛 속 붉은 목욕 의자 네 개씩 세 줄','두 눈을 감은 관객 옆얼굴','열두 관객이 마른 탕에서 눈을 감고 앉아 있다','수도관 아래로 떨어지는 물방울 하나','붉은 원판과 황동 열쇠','청록색 타일 위에 놓인 가로로 긴 입장권','손에 든 열쇠 고리와 붉은 원판'];
// The generated source images can be retrieved without resampling from the slide media.
const digests=[
  "f537482b62bb9c23208f260c42f94b23092e518c2e8127d5efd70d03908b1ae3",
  "05daec7d3a223fe6957a5fac281615798fe2f4c875f1215af486cba5e8c8af9f",
  "4993415e86f05c2ff0ac7e18d1dbb6e3fa42774a087ba3cb4d5b77b9cef3b172",
  "0e62ff9053418d064148837e8564f145786046307389dbdefc2233bdebf872d5",
  "0e929b61936f87271fbe977706ce0c11efeb59243439068815d0fe186c77ca83",
  "2d6a2d47fdd127f841dad5e8963ef2b0ebc55b14396a95e671a797e327a727a1",
  "0b6ec7960ed1eaa7735bc5c058630fdc3de01d4b836794730e34bc4396a4ccc9",
  "e972bf5e620f6f38ed5aa30d6545936225070190aa33d73766afba0086c43ffa",
  "9166653bc8ef215e6b42af5d29983e64e6fb02b4a067c2552e16226e7b55dce2"
];
for(let i=1;i<=9;i++){
 const blob=await fs.readFile(path.join(path.dirname(dest),'art','s'+i+'.png'));
 assert.equal(createHash('sha256').update(blob).digest('hex'),digests[i-1]);
 sources[i]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
const tile='#001F1C',sun='#FFDB96',ivory='#FFF4D7',ink='#001E19';
const blank=layout('잔향탕',{});
const page=(bg=tile)=>blank(bg,{});
let no=0;
const type=(size,color,alignment='left',extra={})=>style(size,color,{verticalAlignment:'middle',alignment,wrap:'none',...extra});
const word=(s,v,x,y,w,h,size,color=ivory,align,extra)=>text(s,v+' '+(++no),v,box(x,y,w,h),type(size,color,align,extra));
function image(s,i,rect=[0,0,1280,720],area=null,alt=names[i]){
 const source=sources[i], width=Math.min(source.w,source.h*rect[2]/rect[3]);
 return photo(s,source,'사진 '+(++no),alt,box(...rect),area??[(source.w-width)/2,(source.h-width*rect[3]/rect[2])/2,width]);
}
const cred='가상 문화 기획사에 제안하는 청음 공연. 사진은 OpenAI ImageGen으로 만든 연출 예시, 원고는 직접 작성했다.';
const end=(s,...extra)=>notes(s,[],[cred,...extra]);

// A hypothetical performance. Money is in units of 10,000 KRW.
function budget({presold,quotes}){
 const fees=[24,36], capacity=12*3*2, net=2;
 const other=fees.reduce((a,b)=>a+b);
 if(!Number.isInteger(presold)||presold<0||presold>capacity||
    !Array.isArray(quotes)||quotes.length!==2||!quotes.every(x=>Number.isInteger(x)&&x>=0&&x<=99))
   throw Error('Use 0–72 tickets, two integer rental quotes of 0–99 in 만 원');
 const available=presold*net, cap=available-other;
 const rows=quotes.map(fee=>{
  const total=fee+other, need=Math.ceil(total/net), delta=available-total;
  return {fee,total,need,delta,use:delta>=0};
 });
 for(let r of rows) {
  assert.equal(r.use,presold>=r.need);
  assert(r.need*net>=r.total&&(r.need-1)*net<r.total);
 }
 return {presold,quotes,fees,capacity,net,other,available,cap,rows};
}
const dataFile=path.join(path.dirname(dest),'friday.json');
const B=budget(JSON.parse(await fs.readFile(dataFile,'utf-8')));
const {presold:tickets,rows,cap,available}=B;
const kr=x=>x===0?'0원':x+'만 원';
const mark=x=>x<0?'−'+kr(-x):x>0?'+'+kr(x):'0원';
const needed=x=>x>B.capacity?'정원 초과':x+'장';
const action=x=>x.use?'확정':'취소';
const source='가상 주말 공연 한 회 12석, 총 6회. 전 회를 함께 연다. 예매 '+tickets+'장 가정. 표 한 장당 판매량에 따라 드는 비용을 뺀 2만 원. 별도 고정비는 출연과 녹음 24만 원, 장비와 운영 36만 원. 대관료는 주말 합계다. 실제 매출과 견적 자료는 아니다.';
const titleChart='예매 기여액 중 출연·녹음, 장비·운영, 대관 한도 순서. 단위는 만 원. '+source;
const sayN=n=>{
 assert(Number.isInteger(n)&&n>=0&&n<1000);
 if(n===0)return '영';
 const hangul=' 일이삼사오육칠팔구';
 return [...String(n)].map((x,i,a)=>!+x?'':((+x===1&&i<a.length-1)?'':hangul[+x])+['','십','백'][a.length-i-1]).join('');
};
const koMoney=n=>n===0?'영 원':sayN(n)+'만 원';
const one=x=>koMoney(x.fee)+'일 때 '+(x.need>B.capacity?'만석으로도 모자랍니다':sayN(x.need)+' 장이 필요합니다')+'.';
const yesno=x=>x.use?'엽니다':'취소합니다';
const clock=(n)=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const show=['whole','slice','bare'].includes(mode);
if(show) assert(cap>0,'Use the memo when presales cover only the other costs or less');
const story=show?[
 [10,'“문을 닫은 목욕탕이 있습니다. 이번 주말에 다시 한번 손님을 받을까요?”'],
 [8,'“그런데 이 탕에서는 더 이상 물을 받지 않습니다.” [1초 배수구를 본다.]'],
 [12,'[수도꼭지 끝에서 손가락으로 아래쪽을 따라간다.] “똑” [1초 쉰다.] “똑” [2초 쉰다.] “똑” [3초 쉰다.] “똑” [2초 마지막 소리가 사라질 때까지 기다린다.]'],
 [14,'“한 방울이 오래도 울리죠. 대야를 내려놓는 소리와 발소리까지 녹음해서, 마른 탕 안에서 들려줍니다.”'],
 [12,'“한 번에 열두 명만 들어갑니다. 토요일 세 번, 일요일 세 번. 자리는 모두 일흔두 석입니다.”'],
 [14,'“금요일까지 '+sayN(tickets)+' 장이 나간다고 가정합시다. 한 장마다 드는 비용을 빼고 이만 원씩 남습니다.”'],
 [15,'“모두 '+koMoney(available)+'입니다. 여기서 출연과 녹음, 장비와 운영에 육십만 원을 씁니다. 대관료는 얼마까지 될까요?” [2초 답을 기다린다.]'],
 [9,'“주말 대관료가 '+koMoney(cap)+' 이하여야 손해가 없습니다.”'],
 [20,'“'+rows.map(one).join(' ')+'” [왼쪽에서 오른쪽으로 짚는다.] “지금 잡은 예매 수라면 첫 견적은 '+yesno(rows[0])+'. 둘째는 '+yesno(rows[1])+'.”'],
 [18,'“오늘은 조건부 승인을 부탁드립니다. 금요일에 최종 견적과 예매를 봅니다. 최소 예매에 못 미치면 전액 환불하고 대관도 무료로 취소합니다.”'],
 [8,'“물소리가 돌아오는 주말입니다.” [3초 처음의 의자가 있던 자리를 본다.]']
]:[];
let seconds=0;
function tell(s,i,credits=[cred]){
 const [len,cue]=story[i-1];
 const window='['+clock(seconds)+'~'+clock(seconds+len)+'] ';
 seconds+=len;
 notes(s,[window+cue],credits);
}

// 'whole' aligns the circle to the key tag. 'bare' uses the sector without labels.
// In the selected edition the rental label gives way to the number on the next slide.
const slice=mode!=='whole';
const labelled=mode==='slice';

const restNote='금요일 결정 때 예매와 두 견적 중 최종 적용할 금액을 다시 대조한다. 예매가 모자라면 전액 환불하고 대관도 무료 취소한다. 그때까지 비용이 발생하지 않는다는 조건이다.';
function offerChart(s){
 const labels=labelled?['출연·녹음','장비·운영','대관료']:['출연과 녹음','장비와 운영','대관 한도'];
 const c=chart(s,'pie',{
  position:slice?box(657,37,510,510):box(836,94,318,318),hasLegend:false,titlePlacement:'none',categories:labels,
  series:[{name:'고정비에 쓸 수 있는 돈 (만 원)',values:[...B.fees,cap],valuesFormatCode:'#,##0',line:quiet}],
  pieOptions:{firstSliceAngle:slice?Math.round(68+180*cap/available):0},
  chartFill:tile,plotAreaFill:tile,chartLine:quiet,plotAreaLine:quiet,
  dataLabels:labelled?{
   visible:true,showValue:false,showCategoryName:true,showSeriesName:false,showLegendKey:false,
   showPercent:false,showBubbleSize:false,position:'center',
   textStyle:{typeface:'Gowun Batang',fontSize:'18pt',bold:true,fill:ink}
  }:{visible:false}
 });
 [sun,'#82B9A6','#FB5836'].forEach((color,i)=>{
  const p=c.series.items[0].points.add(i);p.fill=color;p.line=quiet;
 });
}
function table(s,name,x,y,ws,hs,rows,format){
 const sum=v=>v.reduce((a,b)=>a+b,0);
 const t=s.tables.add({rows:rows.length,columns:ws.length,values:rows,...box(x,y,sum(ws),sum(hs)),columnWidths:ws});
 t.name=name;
 t.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 for(let i=0;i<rows.length;i++){
  t.rows[i].height=hs[i];
  for(let j=0;j<ws.length;j++){
   const c=t.getCell(i,j);
   c.anchor='center';c.margins={top:0,left:0,right:0,bottom:0};c.fill='none';
   c.borders={left:quiet,right:quiet,top:quiet,bottom:quiet};
   format(c,i,j,rows[i][j]);
  }
 }
 return t;
}
function matrix(s,x,y,widths,heights,small=false){
 const header=['대관료','총고정비','최소 예매',tickets+'장 손익','결정 예시'];
 const values=rows.map(r=>[kr(r.fee),kr(r.total),needed(r.need),mark(r.delta),action(r)]);
 const line={style:'solid',width:1.7,fill:'#406056'};
 table(s,'주말 전체 견적별 운영 판단',x,y,widths,heights,[header,...values],(c,i,j)=>{
   c.borders={left:quiet,right:quiet,top:i===1?line:quiet,bottom:i===0?line:quiet};
   const size=small?(i===0?20:24):(i===0?26:34);
   c.text.style=type(size,j===4&&i?rows[i-1].use?ink:'#A62B12':ink,j===0?'left':'right',{bold:!!i&&j===4});
 });
}
if(show){
 {
  const s=page();image(s,1);
  for(const [i,v] of Array.from('잔향탕').entries())word(s,v,[68,274,610][i],65,217,235,133,i===2?sun:ivory,'center');
  word(s,'물소리를 듣는 극장',83,295,560,80,29);
  tell(s,1);
 }
 {
  const s=page();image(s,2);
  word(s,'물을 빼면',78,246,563,96,52);
  word(s,'뭐가 남을까요?',77,354,586,100,52);
  tell(s,2);
 }
 {
  const s=page();image(s,6);
  for(const [i,y] of [96,200,337,563].entries()){
   word(s,'똑',732,y-52,124,112,72-i*11,sun,'center');
  }
  tell(s,3);
 }
 {
  const s=page();image(s,4,[0,0,1280,720],[0,46,1514]);
  word(s,'눈을 감고',66,216,544,102,52);
  word(s,'듣는 15분',67,333,573,135,65,sun);
  tell(s,4);
 }
 {
  const s=page();image(s,3);
  word(s,'열두 자리',56,152,418,110,58);
  word(s,'토·일  하루 3회',61,322,424,90,30);
  word(s,'주말 총 72석',61,406,420,90,31,sun);
  tell(s,5,[cred,source]);
 }
 {
  const s=page();image(s,8);
  word(s,'금요일까지 예매를 받습니다',76,139,1120,82,35,ink,'center');
  word(s,tickets+'장',97,221,397,218,117,ink,'center');
  word(s,'×',520,231,153,189,76,'#92240D','center');
  word(s,'2만 원',702,221,464,218,112,ink,'center');
  word(s,'예매 가정',98,442,395,94,29,ink,'center');
  word(s,'한 장당 변동비를 뺀 금액',665,442,539,94,27,ink,'center');
  tell(s,6,[cred,source]);
 }
 {
  const s=page();
  offerChart(s);
  word(s,'예매 '+tickets+'장으로 쓸 수 있는 돈',66,49,707,87,33);
  word(s,kr(available),55,130,687,181,97);
  word(s,'출연과 녹음',70,357,348,66,27,sun);
  word(s,kr(B.fees[0]),427,357,187,66,27,sun,'right');
  word(s,'장비와 운영',70,445,348,66,27,'#B2DFC7');
  word(s,kr(B.fees[1]),427,445,187,66,27,'#B2DFC7','right');
  word(s,'먼저 60만 원을 씁니다',70,554,605,76,31);
  word(s,'대관료는 얼마까지?',slice?640:722,slice?565:491,slice?566:533,96,34,'#FF8763','center');
  tell(s,7,[titleChart]);
 }
 {
  const s=page();image(s,7);
  word(s,'예매 '+tickets+'장일 때',66,210,615,106,44);
  word(s,'대관료 상한',57,316,649,162,70);
  word(s,String(cap),896,143,205,178,94,ivory,'center',{bold:true});
  word(s,'만 원',899,302,186,62,26,ivory,'center',{bold:true});
  tell(s,8,[cred,source]);
 }
 {
  const s=page();image(s,8);
  word(s,'예매 '+tickets+'장으로 열 수 있을까?',67,124,1118,108,48,ink);
  matrix(s,75,255,[180,227,229,254,185],[63,96,96]);
  word(s,'최소 예매는 총고정비를 2만 원으로 나눠 소수점 아래를 올립니다.',77,515,1112,67,23,ink);
  tell(s,9,[cred,source,restNote]);
 }
 {
  const s=page();image(s,9);
  word(s,'금요일에 열쇠를 받으려면',496,117,757,125,43,sun);
  word(s,'최종 견적의 최소 예매를 채우면 6회 확정',501,319,736,85,28);
  word(s,'모자라면 전액 환불하고 대관도 무료 취소',501,417,736,85,28);
  tell(s,10,[cred,source,restNote]);
 }
 {
  const s=page();image(s,5);
  word(s,'물소리가 돌아오는 주말',60,65,1147,151,60);
  tell(s,11);
 }
 await save(11,{tables:[9],charts:[7],chartSources:{'ppt/slides/charts/chart1.xml':titleChart}});
}
if(mode==='memo'){
 const s=page(ivory);
 image(s,7,[859,0,421,720],[1018,0,550]);
 const count=cap>=0?String(cap):'';
 if(count){
  word(s,count,985,140,184,178,90,ivory,'center',{bold:true});
  word(s,cap===0?'원':'만 원',993,298,166,60,26,ivory,'center',{bold:true});
 }
 word(s,'잔향탕',47,24,333,125,62,ink);
 word(s,'청음극 6회 조건부 승인안',376,48,434,87,26,ink,'right');
 word(s,'주말 72석  ·  예매 '+tickets+'장 가정  ·  변동비 제외 장당 2만 원',54,157,777,61,21,ink);
 const capLine=tickets+'장이면 '+(cap===0?'무료 대관만 가능':cap>0?'대관료는 '+kr(cap)+'까지':'무료 대관도 '+kr(-cap)+' 부족');
 word(s,capLine,50,225,790,96,39,'#9E3017');
 word(s,kr(available)+'에서 출연·녹음 24만 원, 장비·운영 36만 원을 뺍니다.',54,323,772,59,20,ink);
 matrix(s,53,393,[126,172,151,180,121],[50,60,60],true);
 word(s,'최소 예매는 총고정비를 2만 원으로 나눠 소수점 아래를 올립니다.',53,582,789,52,18,ink);
 word(s,'금요일 최종 견적에 예매가 모자라면 전액 환불하고 대관도 무료 취소합니다.',53,636,790,47,18,ink);
 end(s,source,restNote);
 await save(1,{coverRole:'none',tables:[1]});
}
if(mode==='tag'){
 const s=page();
 image(s,6,[0,0,720,961],[278,0,699],'황동 수도꼭지 끝과 물방울 한 개');
 for(const [i,y] of [69,208,398,683].entries())word(s,'똑',469,y,181,134,89-i*17,sun,'center');
 word(s,'잔향탕',41,986,398,178,82);
 word(s,'물소리를 듣는 극장',43,1171,624,70,30,sun);
 end(s,'청음극 벽보 습작. 주말 각 3회, 한 번에 12석.');
 await save(1,{coverRole:'none'});
}
if(mode==='light'){
 const s=page(ink);
 image(s,1,[0,0,720,980],[939,0,691],'오른쪽 위 원형 창에서 왼쪽 아래 붉은 목욕 의자까지 빛줄기가 내려온다.');
 for(const [i,v] of Array.from('잔향탕').entries())word(s,v,27,16+i*137,157,150,93,ivory,'center');
 word(s,'물소리를 듣는 극장',44,995,632,103,46,ivory,'center');
 word(s,'4월 17일과 18일  옛 물결탕',44,1101,632,67,27,sun,'center');
 word(s,'오후 2시, 4시, 6시  매회 열두 자리',34,1170,652,65,25,ivory,'center');
 end(s,'가상의 청음극 벽보. 예시 일정은 2027년 4월 17일 토요일과 18일 일요일. 옛 물결탕은 가상의 공연장. 주말 각 3회, 한 번에 12석.');
 await save(1,{coverRole:'none'});
}
if(mode==='enter'){
 const s=page(ink);
 image(s,7,[0,0,720,984],[887,0,687]);
 word(s,'07',279,181,302,220,145,ivory,'center',{bold:true});
 word(s,'좌석',322,392,215,78,40,ivory,'center',{bold:true});
 word(s,'잔향탕',42,995,357,134,74,ivory);
 word(s,'청음극 초대',411,1031,252,90,27,sun,'right');
 word(s,'4월 17일 토요일 오후 2시',46,1128,631,59,30,ivory);
 word(s,'옛 물결탕에 한 분을 모십니다',46,1192,631,53,26,sun);
 end(s,'공연 확정 뒤 보내는 가상 좌석 안내. 예시 일정은 2027년 4월 17일 토요일 첫 회. 옛 물결탕은 가상의 공연장. 유효한 입장권이 아니다.');
 await save(1,{coverRole:'none'});
}
