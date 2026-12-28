// Korean public talk on reading three years of reported repair figures.
// Run in ppt/ with tools/runtime.sh and the local Black Han Sans font.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';

const [dest,edition='talk']=process.argv.slice(2);
assert(['talk','sheet','diary','second'].includes(edition));
const font='Black Han Sans';
const d=await photographicDeck(font,dest);
const {layout,text,style,notes,photo,save,chart}=d;
const L=layout('Denim',{});
const ink='#051933',yellow='#FFE721',white='#FFF9EC',red='#AA2C0E';
const sources=[
 'Nudie Jeans Sustainability Report 2023, pp.3, 73. https://a.storyblok.com/f/329889/x/c5e5c0ab07/nudie-jeans-sustainability-report-2023.pdf#page=73',
 'Nudie Jeans Sustainability Report 2024, pp.3, 80. https://a.storyblok.com/f/329889/x/bd7aba0c1e/nudie-jeans-sustainability-report-2024.pdf#page=80',
 'Nudie Jeans Sustainability Report 2025, pp.3, 78. https://a.storyblok.com/f/329889/x/31a018373d/260424-nudie-jeans-sustainability-report-2025.pdf#page=78',
];
const drawing='사진처럼 보이는 천과 인물은 ImageGen으로 만든 수선의 예시다. 누디진의 제품이나 고객을 촬영한 자료가 아니다.';
const row1='전체는 보고서의 Repair locations 합계다. 2024·2025년 설명에는 Repair Shops와 제휴점, 이동 행사가 포함된다.';
const row2='매장당 평균은 회사의 Repair Shops에서 처리한 수선량만 해당 매장 수로 나눈 값이다. 전체 합계의 집계 범위가 더 넓다.';
const describe='누디진 지속가능성 보고서 2023년 73쪽, 2024년 80쪽, 2025년 78쪽. 전체 수선량 73,368 / 68,342 / 66,567벌, Repair Shop당 평균 1,830 / 1,968 / 1,657벌.';
const rateNote='보고서 표기의 정수와 별도로, 공개된 벌수를 기준으로 각 항목의 전년 대비 변화율을 다시 계산했다. 소수 첫째 자리까지 표시한다.';
const baseNote='2023년 값을 각각 100으로 환산했다. 차트 데이터는 소수 넷째 자리까지, 글은 원수치에서 소수 첫째 자리까지 각각 반올림했다.';
const indexSource=describe+' '+baseNote;
const art=async name=>({blob:await fs.readFile('examples/indigo/'+name+'.png'),contentType:'image/png',w:1672,h:941});
const [patch,minus,plus,street,again]=await Promise.all(['patch','stitch','cross','walk','twice'].map(art));
const face=(p,c,a='left')=>style(p,c,{wrap:'none',alignment:a,verticalAlignment:'middle'});
const t=(s,n,v,r,p,c=white,a='left',angle=0)=>{
 const k=text(s,n,v,box(...r),face(p,c,a));
 if(angle) k.rotation=angle;
 return k;
};
let seq=0;
const bg=(s,pic,n,alt,r=[0,0,1280,720],area=[0,0,1672])=>photo(s,pic,n+' '+ ++seq,alt,box(...r),area);
const years=['2023','2024','2025'];
const totals=[73368,68342,66567],averages=[1830,1968,1657];
const index=(arr,p=4)=>arr.map(x=>+(100*x/arr[0]).toFixed(p));
const pct=(arr,n)=>(100*(arr[n]/arr[n-1]-1));
const percent=(arr,n)=>{const v=pct(arr,n);return (v<0?'-':'+')+Math.abs(v).toFixed(1)+'%';};
const count=v=>v.toLocaleString('en-US');
assert.deepEqual([totals,averages].map(a=>[percent(a,1),percent(a,2)]),[['-6.9%','-2.6%'],['+7.5%','-15.8%']]);
assert.deepEqual([totals,averages].map(a=>index(a,1)),[[100,93.1,90.7],[100,107.5,90.5]]);

const talk=[
 ['0:00~0:14','“아끼는 청바지 무릎이 해지면 어떻게 하세요?” [3초 관객을 본다.] “누디진이 고친 청바지 수를 세어 봤습니다.”'],
 ['0:14~0:35','[왼쪽의 가로실을 짚는다.] “이천이십사 년에 누디진이 수선한 청바지는 전 세계에서 육만 팔천 벌 남짓입니다. 전년보다 칠 퍼센트 줄었죠.” [3초 수량을 읽을 때까지 기다린다.]'],
 ['0:35~0:55','[2초 새로 생긴 실을 보인다.] “한 땀 더 떴더니 칠 퍼센트 늘었네요. 같은 해, 같은 회사입니다. 실 말고 또 뭐가 바뀌었을까요?” [4초 답을 듣는다.]'],
 ['0:55~1:25','[표의 두 수량 열을 왼쪽부터 짚는다.] “전체는 제휴점과 이동 행사까지 다 합친 수선량이에요. 오른쪽은 자체 수선 매장만 골라 한 곳당 얼마나 고쳤는지 봅니다. 서로 다른 걸 셌죠.” [3초 마지막 행에 머문다.] “보고서에 둘 다 칠이라고 썼지만, 벌수로 직접 계산하면 두 비율의 크기도 조금 달라요.”'],
 ['1:25~1:54','[마지막 행에서 두 비율을 짚는다.] “벌수로 다시 계산해 보니 이듬해에는 둘 다 줄었습니다. 매장 평균이 훨씬 가파르게 내려가죠.” [3초 맨 아래 줄을 보인다.] “새로 문을 연 매장도 여덟 곳 있어요. 이 표로는 기존 매장만 떼어 얼마나 달라졌는지 알 수 없습니다.”'],
 ['1:54~2:23','[맨 왼쪽을 짚고 두 선을 손으로 따라간다.] “두 줄을 같은 자리에서 출발시켜 봅니다. 첫해를 각각 백으로 놓으면 가운데서 이렇게 벌어졌다가, 끝에서 거의 만납니다.” [4초 두 끝의 숫자를 읽는다.] “처음보다 둘 다 구 퍼센트쯤 적어졌어요. 실제 벌수가 같다는 뜻은 아니죠.”'],
 ['2:23~2:42','“여러분이 이 바지를 고쳐 입었다고 해 볼게요.” [3초 무릎 위의 노란 천을 짚는다.] “그 뒤로 며칠이나 더 입으셨나요?” [3초 떠올릴 시간을 준다.]'],
 ['2:42~3:00','[덧댄 빨간 천을 짚는다.] “한 번 더 기운 건 보이죠. 그 사이 며칠을 입었는지는 보이지 않아요.” [2초 쉰다.] “다음엔 다시 입은 날도 세어 봅시다.”']
];
function say(s,n,refs){
 const [time,body]=talk[n-1];
 notes(s,['['+time+'] '+body],refs);
}
function cover(){
 const s=L(ink);
 bg(s,patch,'첫 수선','진청색 데님 위에 손바느질로 덧댄 노란 천. 오른쪽 아래에 실이 남아 있다.');
 t(s,'제목','기운 자리',[118,151,1044,273],197,ink,'center',-1.2);
 t(s,'부제','누디진의 수선 기록     2023-2025',[139,418,1002,72],32,ink,'center',-1.2);
 say(s,1,[describe,...sources,drawing,'공개 자료를 바탕으로 별도로 만든 독립 세미나다.']);
}
// The first stitch stands for a decrease, the second makes a plus sign.
// The number remains editable and the captions clarify the direction of change.
const header=layout('두 개의 7',{
 Title:[box(578,117,680,97),face(43,white),'title'],
 Subtitle:[box(579,516,678,68),face(30,white),'subTitle']
});
function sign(k){
 const arr=k?averages:totals;
 const s=header(ink,{Title:k?'자체 매장당 평균':'전체 수선량',
   Subtitle:count(arr[0])+'벌에서 '+count(arr[1])+'벌로'});
 bg(s,k?plus:minus,'노란 실',k?'세로 한 땀이 더해져 증가 기호가 됐다. 매장당 평균은 늘었다.':'청바지에 노란 실을 가로로 한 땀 떴다. 전체 수선량의 감소 기호다.');
 t(s,'연도','2024',[62,26,372,78],37);
 t(s,'표시 기준','전년 대비     누디진 보고서 표기',[460,25,751,70],21,white,'right');
 t(s,'공시 비율','7%',[568,149,699,364],331,yellow);
 t(s,'집계 범위',k?'제휴점과 이동 행사 제외':'제휴점과 이동 행사를 포함한 합계',[581,588,687,65],24,white);
 say(s,k+2,[sources[0],sources[1],k?row2:row1,
   k?'2024년 보고서의 증가율 표기는 7%다. 1,968 ÷ 1,830으로 다시 계산하면 약 7.54% 증가했다.':'2024년 보고서의 감소율 표기는 7%다. 68,342 ÷ 73,368로 다시 계산하면 약 6.85% 감소했다.',drawing]);
}
function grid(s,values,x,y,cols,hs,painter){
 const sum=a=>a.reduce((u,v)=>u+v,0);
 const table=s.tables.add({rows:hs.length,columns:cols.length,values,...box(x,y,sum(cols),sum(hs)),columnWidths:cols});
 table.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 for(const [r,line] of values.entries()){
  table.rows[r].height=hs[r];
  for(const [c] of line.entries()){
   const cell=table.getCell(r,c);
   cell.anchor='center';
   cell.margins={left:0,right:0,top:0,bottom:0};
   cell.borders={top:quiet,right:quiet,bottom:quiet,left:quiet};
   painter(cell,r,c);
  }
 }
 return table;
}
const linen=await art('foot');
function rates(n){
 const s=L(white),first=n===1;
 bg(s,linen,'원단과 노루발','재봉틀이 노란 실로 진청색 데님과 밝은 면을 이어 놓았다.');
 // The four digits run along the seam. The table repeats both years upright.
 t(s,'비교 연도',years[n],[4,239,330,233],148,yellow,'center',-90);
 t(s,'중심 문장',first?'보고서 속 두 개의 7%':'이듬해엔 둘 다 줄었습니다',[442,39,821,131],first?50:46,ink);
 const rows=[['수선 연도','전체 수선량','자체 매장당 평균'],
  ...[n-1,n].map(i=>[years[i],count(totals[i])+'벌',count(averages[i])+'벌']),
  ['전년 대비',percent(totals,n),percent(averages,n)]];
 grid(s,rows,443,181,[213,252,302],[61,81,81,123],(cell,i,j)=>{
  cell.fill='none';
  const rule={style:'solid',width:1.75,fill:ink};
  cell.borders={left:quiet,right:quiet,top:i===1||i===3?rule:quiet,bottom:i===0||i===2?rule:quiet};
  cell.text.style=face(i===0?21:j===0?25:i===3?52:32,ink,j?'right':'left');
 });
 t(s,'산출 방법',first?'보고서에 나온 벌수로 두 비율을 다시 계산했습니다':'그해 새 매장이 8곳 생겼습니다',[445,519,772,61],21,ink);
 t(s,'범위',first?'제휴점과 이동 행사는 전체에만 포함됩니다':'기존 매장만의 변화는 알 수 없습니다',[444,588,803,75],27,ink);
 say(s,3+n,[sources[n-1],sources[n],row1,row2,rateNote,drawing,...(first?[
  '2024년 보고서는 7% 감소와 7% 증가로 적었다. 공개된 두 해의 수치로 계산하면 약 6.85% 감소와 7.54% 증가다. 표기 차이의 원인은 단정하지 않는다.'
 ]:['2025년 보고서는 3% 감소와 16% 감소로 적었다. 신규 출점이 평균에 영향을 줄 수 있다고 적었지만 물량이 감소한 원인을 확정하지 않았다.'])]);
}

function threads(s,r,ground,a=yellow,b=white){
 const axis={typeface:font,fontSize:'18pt',fill:b};
 chart(s,'line',{
  position:box(...r),categories:years,hasLegend:false,titlePlacement:'none',
  series:[
   {name:'전체 수선량',values:index(totals),valuesFormatCode:'0.0',line:{style:'solid',width:10,fill:a},fill:a,marker:{symbol:'circle',size:14,fill:a},smooth:false},
   {name:'자체 매장당 평균',values:index(averages),valuesFormatCode:'0.0',line:{style:'dashed',width:8,fill:b},fill:b,marker:{symbol:'square',size:10,fill:b},smooth:false}
  ],
  lineOptions:{grouping:'standard',smooth:false,varyColors:false},chartFill:ground,plotAreaFill:ground,chartLine:quiet,plotAreaLine:quiet,
  xAxis:{position:'bottom',visible:true,tickLabelPosition:'low',line:quiet,majorGridlines:null,minorGridlines:null,textStyle:axis},
  yAxis:{position:'left',visible:true,min:85,max:110,majorUnit:5,tickLabelPosition:'low',numberFormatCode:'0',textStyle:axis,line:quiet,
   majorGridlines:{style:'solid',fill:ground===white?'#CDCABB':'#3C5269',width:1},minorGridlines:null},
 });
}
const charts={'ppt/slides/charts/chart1.xml':indexSource};
function meet(){
 const s=L(ink);
 bg(s,minus,'원단 전체','축과 두 선 뒤로 남색 원단의 결이 보인다.',[0,0,1280,720],[787,112,884]);
 t(s,'제목','2년 새 둘 다 약 9% 줄었습니다',[46,14,1205,115],60,yellow);
 t(s,'비교 기준','2023년 수선량을 각각 100으로 놓고 비교',[50,117,1204,70],25,white);
 threads(s,[30,194,841,487],'none');
 t(s,'연도','2025',[896,189,300,66],30);
 for(let i=0;i<2;i++){
  const c=i?white:yellow;
  t(s,'대상'+i,i?'자체 매장당 평균  점선':'전체 수선량  실선',[897,271+i*192,368,52],21,c);
  t(s,'지수'+i,(i?index(averages,1)[2]:index(totals,1)[2]).toFixed(1),[882,315+i*192,383,125],84,c);
 }
 say(s,6,[indexSource,row1,row2,...sources,drawing]);
}
function walking(){
 const s=L(ink);
 bg(s,street,'계단','노란 천을 덧댄 청바지와 흰 운동화를 신은 사람이 계단을 오르고 있다.');
 t(s,'질문','고친 뒤에',[65,101,526,101],73,ink);
 t(s,'질문 둘','며칠 더',[65,204,530,101],73,ink);
 t(s,'질문 셋','입었을까?',[65,307,523,106],73,ink);
 t(s,'장면 안내','AI로 그린 착용 예시',[66,619,360,50],16,ink);
 say(s,7,[drawing,'세 해의 수선량만으로 제품 내구성이나 수선 뒤 착용 횟수는 알 수 없다.',sources[2]]);
}
function againTitle(){
 const s=L(ink);
 bg(s,again,'두 번째 수선','덧댄 천 위에 주홍색 천을 한번 더 기웠다. 흰 실이 노란 천에 닿는다.');
 t(s,'새 한마디','또',[125,174,244,243],160,white,'center',8.5);
 t(s,'제목','기운 자리',[437,182,714,210],139,ink,'center',-1.2);
 t(s,'제안','다음엔 다시 입은 날도 세어 봅시다',[425,390,738,68],29,ink,'center',-1.2);
 say(s,8,[drawing,'발표자가 제안하는 후속 질문이다. 특정 제품의 수선 이력이나 기업의 시행 계획을 나타내지 않는다.']);
}
if(edition==='talk'){
 cover();sign(0);sign(1);rates(1);rates(2);meet();walking();againTitle();
 await save(8,{tables:[4,5],charts:[6],chartSources:charts});
}

function digest(){
 const s=L(white),ocean='#005AC1';
 bg(s,minus,'기간','가로 실밥이 첫해와 마지막 해를 잇는다.',[0,0,1280,124],[0,383,1672]).flipHorizontal=true;
 t(s,'제목','누디진의 수선 기록',[43,9,736,104],49,yellow);
 t(s,'첫해','2023',[567,22,158,78],24,white,'right');
 t(s,'마지막 해','2025',[1183,22,95,78],24);
 t(s,'발견','2024년에 엇갈린 두 지표가 2025년에는 함께 내려갔습니다',[45,137,1197,82],33,ink);
 t(s,'선 안내','2023년 각각 100',[46,224,407,57],21,ink);
 t(s,'선 설명','전체  실선',[308,224,146,57],17.5,ocean);
 t(s,'다른 선','매장당  점선',[454,224,164,57],17.5,ink);
 threads(s,[34,281,548,283],white,ocean,ink);
 const rows=[['수선 연도','2023','2024','2025']];
 for(const [i,a] of [totals,averages].entries()){
  rows.push([i?'매장당 평균':'전체 수선량',...a.map(v=>count(v)+'벌')],['전년 대비','',percent(a,1),percent(a,2)]);
 }
 grid(s,rows,607,222,[169,156,156,156],[61,73,62,73,62],(cell,i,j)=>{
  cell.fill=white;
  const rule={style:'solid',width:1.2,fill:ink};
  cell.borders={left:quiet,right:quiet,top:i%2?rule:quiet,bottom:i%2?quiet:rule};
  cell.text.style=face(!i||i%2===0?16:j?20:17.5,i===1||i===2?ocean:ink,j?'right':'left');
 });
 t(s,'범위','제휴점과 이동 행사도 전체에 포함됩니다. 2023년은 세부 구성을 확인하기 어렵습니다. 평균은 자체 매장 기준입니다.',[46,571,1204,50],16.5,ink);
 t(s,'재계산','누디진 지속가능성 보고서 2023년 73쪽, 2024년 80쪽, 2025년 78쪽의 벌수로 증감률과 지수를 계산했습니다.',[46,632,1204,47],15.5,ink);
 notes(s,[],[indexSource,row1,row2,rateNote,...sources,drawing]);
}
if(edition==='sheet'){
 digest();await save(1,{tables:[1],charts:[1],chartSources:charts,coverRole:'none'});
}

function diary(fill){
 const s=L(white);
 bg(s,linen,'한 벌의 기록지','청바지와 천이 만나는 경계를 재봉틀이 지나는 모습.');
 t(s,'대상','한 벌의',[43,133,302,108],67,yellow);
 t(s,'기간','4주',[34,228,306,164],113,yellow);
 t(s,'유형',fill?'가상 기록':'기록 방법',[46,427,276,62],28,white);
 t(s,'원칙',fill?'하루에 여러 번':'하루에 한 칸씩',[47,509,285,62],24,white);
 t(s,'단위',fill?'입어도 하루':'1번부터 표시',[47,555,286,62],24,white);
 t(s,'질문','수선 뒤 며칠 입었을까?',[441,32,796,106],50,ink);
 t(s,'시작',fill?'6월 12일에 돌려받은 옷    6월 13일이 첫 칸':'돌려받은 다음 날이 1번 칸    첫날      월      일',[446,140,799,58],21,ink);
 const sample=['OXOOXOX','OXX?OOX','XXXXXOO','OXXOOXO'];
 const matrix=Array.from({length:4},(_,i)=>[i+1+'주',...Array.from({length:7},(_,j)=>fill?sample[i][j]:String(i*7+j+1))]);
 const edge={style:'solid',fill:ink,width:1.5};
 grid(s,matrix,445,247,[83,...Array(7).fill(100)],[79,79,79,79],(cell,i,j)=>{
  cell.fill='none';
  cell.borders={left:j>0?edge:quiet,right:j<7?edge:quiet,top:edge,bottom:edge};
  cell.text.style=face(!j?20:fill?30:23,fill&&j&&matrix[i][j]==='?'?red:ink,j?'center':'left');
 });
 t(s,'기록법','입은 날 O          안 입은 날 X          기억나지 않는 날 ?',[443,188,793,48],19,ink);
 const marks=sample.join('').split('');
 const [worn,off,unknown]=['O','X','?'].map(v=>marks.filter(x=>x===v).length);
 assert.deepEqual([worn,off,unknown],[13,14,1]);
 t(s,'회수',fill?'입은 날 '+worn+'일    안 입은 날 '+off+'일    모르는 날 '+unknown+'일':'입은 날      일    안 입은 날      일    모르는 날      일',[446,591,794,76],23,ink);
 notes(s,[],[drawing,'세미나에서 제안한 개인용 기록지다. 실제 누디진 조사와 무관하다. 기입한 예시의 수치는 임의로 만들었다. 수선품을 돌려받은 다음 날이 1번이다. 이후 날짜 순서대로 숫자 한 개를 지우고 O, X 또는 ?로 바꿔 쓴다. 아직 기록할 날이 오지 않은 경우에는 숫자를 남겨 둔다. 결과는 수동으로 센다.']);
}
if(edition==='diary'||edition==='second'){
 diary(edition==='second');await save(1,{tables:[1],coverRole:'none'});
}
