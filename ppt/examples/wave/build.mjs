import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';
import {quiet} from '../../tools/engine.mjs';

const [dest,mode='stage',...rest]=process.argv.slice(2);
assert(dest && !rest.length && ['couplet','brief','speech','card','counter','slip','paper','stage','stack','slope','lots','bits'].includes(mode));
const extra=mode==='speech'||mode==='stage', current=extra||mode==='couplet'||mode==='brief';
const handout=['counter','paper','slip','card'].includes(mode);
const publish=mode==='stage', orderOnly=mode==='paper'||mode==='counter';
const earlier=['lots','bits'].includes(mode);
const D=await photographicDeck('IBM Plex Sans KR',dest);
const {text,notes,style,photo,layout}=D;
const registry={
  keep: '13dded7a0c326c36044aa8baae4e3c26de49805f91cecaea443b9c59a6e8bf8b',
  start: '6e82129624e77702e410bd47de2560362ba0bc6869383c7017e3643f3b0ebed0',
  draw: '85f7176fc1dda30a3cb5aca83d297632d45f8d28f0b0983b10ad05b8d36b6b34',
  edge: '670328bd73ad6b207bb435ae3318256154c9c1a73a5f82271097817a6686003f',
  raw: '306796d3004ec6a34d3dfc170f986334a79814d966ab390baaf34b58b31fc401',
  lots: '5779fa19184ecf3dde9a3c1bcf9e537aca231c7e601c29d5ff76608e0fe3a129',
  seal: 'a7a8730cf619fe16d63172b465b3d6dee23e8082ecd4f721359d5b957e984db7',
  bit: '1ddfe5a1acbc5d70717b8d0adfcdd9eaf1571d80515d22255a78a17d21404eb0',
  roll: '923222c504c3c822da0e29b62c5fafe46906ff5d0d49e62fd2cb21b627339d50',
  shore: 'ae26c4478c5c4e70ce7b6f7a64f38786dd7a6978764450a7383505f706855398'
};
const art={};
for(const [name,hash] of Object.entries(registry)){
 const blob=await fs.readFile(path.join(path.dirname(dest),'art',name+'.png'));
 assert.equal(createHash('sha256').update(blob).digest('hex'),hash,name);
 art[name]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
const blue='#0024A6', slab='#001E77',yellow='#FFBF00',milk='#FFF6E7',sea='#031C5D';
const board=layout('파도 한 장',{});
const page=(bg=yellow)=>board(bg,{});
let num=0;
const face=(size,color=slab,alignment='left',etc={})=>style(size,color,{alignment,verticalAlignment:'middle',wrap:'none',...etc});
function title(s,v,x,y,w,h,size,color=slab,align='left'){
 return text(s,v+' '+(++num),v,box(x,y,w,h),face(size,color,align,{bold:size>=30}));
}
// The images leave quiet paper or water for independent, editable text.
function pick(s,n,alt,region=[0,80,1536],frame=[0,0,1280,720]){
 return photo(s,art[n],n+' '+(++num),alt,box(...frame),region);
}
function paper(s,printed,x,y,w,desc) {
 // Chosen edges on the two transparent cutouts. Match the visible length, not the transparent bounding box.
 const [left,top,span,air,h]=printed?[53,145,2063,20,500]:[22,74,2129,18,614];
 const scale=w/span;
 const px=Math.min(left,15);
 return pick(s,printed?'seal':'bit',desc,[left-px,top-air,span+2*px],
  [x-px*scale,y-air*scale,w+2*px*scale,h*scale]);
}
function cover(){
 const s=page(sea);
 pick(s,'keep','노란 책의 왼편으로 삐져나온 파란 파도 두 개가 뒤쪽의 푸른 바다에 이어진다.');
 title(s,'파도',39,206,407,280,151,milk,'center');
 title(s,'한 장',744,256,370,195,95,slab,'center');
 return s;
}

// The original pair keep different cuttings on p.7. Both also have the initial, crowded table.
function leftBits(){
 const s=page(blue);
 paper(s,true,62,49,504,'온전한 18cm 책갈피에 파도가 네 번 찍혔다.');
 title(s,'18 cm',597,61,229,87,50,milk);
 for(let j=0;j<4;j++){
  paper(s,false,62,197+j*126,392,(j+1)+'번째 롤 끝에 남은 14cm.');
  title(s,'14 cm',482,203+j*126,161,84,39,milk);
 }
 title(s,'56 cm가 남아도',682,149,552,113,55,yellow);
 title(s,'두 장이 모자라요',682,254,555,106,53,milk);
 title(s,'5 m 한 롤에서 27장을 자르면',688,409,545,55,26,milk);
 title(s,'끝에 14 cm씩 남습니다.',688,462,525,55,26,milk);
 title(s,'네 롤에서 얻는 건 108장입니다.',688,542,550,62,25,milk);
 return s;
}
function broken(){
 const s=page(blue);
 title(s,'56 cm가 남아도',57,11,1148,171,86,milk);
 for(let j=0;j<4;j++){
  const x=46+j*300;
  title(s,'14 cm',x+4,198,275,72,37,yellow,'center');
  paper(s,false,x,285,284,(j+1)+'번째 롤에 남은 14 cm 조각. 다른 쪽과 이어지지 않는다.');
  title(s,[...'두장부족'][j],x+19,271,245,88,43,slab,'center');
 }
 title(s,'한 조각으로 18 cm를 채울 수 없습니다.',61,437,1160,99,43,milk);
 title(s,'5 m 한 롤에 27장씩, 네 롤이면 108장입니다.',64,574,1151,72,29,yellow);
 return s;
}

function shorter(){
 const s=page(blue);
 title(s,'5 m 한 롤에서',59,64,555,116,50,milk);
 title(s,'27장',50,189,504,221,147,yellow);
 title(s,'4 cm가 모자라서',62,473,517,87,42,milk);
 title(s,'한 장 더 못 잘라요.',62,554,532,82,40,milk);
 title(s,'18 cm',578,64,600,105,47,milk);
 paper(s,true,579,187,626,'파도를 네 번 찍은 18 cm 책갈피 한 장.');
 title(s,'14 cm',578,367,607,102,47,yellow);
 paper(s,false,579,490,626*14/18,'5 m 롤에서 27장을 자르고 남은 14 cm. 바로 위의 책갈피보다 짧다.');
 return s;
}
function chorus(){
 const s=page(blue);
 const top=270, gap=300, span=277, ref=span*18/14;

 title(s,'56 cm가 남아도',55,24,1183,155,80,milk);
 for(let i=0;i<4;i++){
  let x=52+i*gap;
  paper(s,false,x,top,span,'5 m짜리 '+(i+1)+'번째 롤의 마지막 14 cm. 종이 한 장을 만들기에는 짧다.');
  title(s,'두장부족'[i],x+11,top-13,251,83,45,slab,'center');
  title(s,'14 cm',x+2,top-91,274,68,38,yellow,'center');
 }
 paper(s,true,52,427,ref,'18 cm 완성품. 왼쪽 끝을 맞추면 위쪽 자투리보다 4 cm 더 오른쪽으로 나온다.');
 title(s,'네 조각 모두 18 cm보다 짧습니다.',460,414,775,111,35,milk);
 title(s,'5 m 한 롤에 27장씩, 네 롤이면 108장입니다.',56,565,1162,86,33,yellow);
 return s;
}

function stroke(started) {
 const s=page();
 pick(s,started?'draw':'start',started?
  '주황 손잡이를 쥔 손이 오른쪽으로 옮겨 갔고 빈 종이에 파도가 두 번 더 찍혔다.':
  '오른손이 빨간 손잡이를 쥐고 있다. 파란 롤러 왼편에 파도가 하나 찍혔다.');
 title(s,started?'파도가 옵니다':'당기면',started?438:0,19,started?812:653,147,70,slab,'center');
 return s;
}
function finish(){
 const s=page();
 pick(s,'edge','파도 네 개가 한 장에 이어진 책갈피. 종이에 이음새가 없다.');
 title(s,'18 cm',36,11,616,185,102);
 title(s,'책갈피는 종이를 잇지 않고 만듭니다.',47,538,1185,136,43);
 return s;
}
function goal(){
 const s=page();
 pick(s,'raw','손끝이 인쇄 전의 흰 종이 한쪽을 누른다.');
 title(s,'주말 판화실에 필요한 종이',81,44,1154,129,55);
 title(s,'110장',199,238,710,233,129,slab,'center');
 title(s,'한 사람에 한 장씩 100장, 다시 찍을 때 쓸 10장',88,552,1147,105,30);
 return s;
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
const order=[{roll:500,count:4,price:9000},{roll:2000,count:1,price:39000},{roll:500,count:5,price:9000}]
 .map(x=>({...x,amount:Math.floor(x.roll/18)*x.count,cost:x.price*x.count,rem:x.roll%18,metres:x.roll*x.count/100}));
const won=v=>v.toLocaleString('ko-KR')+'원';
const desc=x=>x.roll/100+' m × '+x.count+'롤';
const lines=(color,w=1.7)=>({style:'solid',width:w,fill:color});
function last(){
 const s=page(sea);
 pick(s,'shore','바닷물에 책갈피 속 네 파도를 겹쳐 들었다. 흰 포말이 종이 밖으로 부서진다.');
 return s;
}
function compareRolls(){
 const s=page(milk);
 pick(s,'lots','왼쪽에는 종이 네 롤, 오른쪽에는 더 큰 한 롤이 있다. 원의 크기는 줄자처럼 읽을 수 없다.',[0,71,1536]);
 // The two columns sit above their own rolls.
 table(s,'종이 두 묶음의 가격',142,8,[478,478],[79,58],
  [order.slice(0,2).map(x=>won(x.cost)),order.slice(0,2).map(desc)],(c,i)=>{
    c.text.style=face(i?27:48,slab,'center',{bold:!i});
  });
 title(s,'둘 다 20 m',55,605,673,103,53);
 title(s,'종이값 한도 40,000원',695,631,531,59,26,slab,'right');
 return s;
}
function buyRoll(){
 const s=page(milk);
 pick(s,'roll','둥글게 감긴 종이 한 롤. 심에는 파란 잉크가 묻어 있다.',[0,83,1245]);
 title(s,'20 m 한 롤을 주문합시다',54,35,856,117,50);
 table(s,'요청량과 예산 대조',62,202,[231,137,197,223],[61,84,84,84],
  [['주문','장수','구입액','조건 확인'],...order.map(x=>[desc(x),x.amount+'장',won(x.cost),
    x.cost>40000?'5,000원 초과':x.amount>=110?'한 장 여유':'두 장 부족'])],(c,i,j)=>{
   const rule=lines(slab);
   c.borders={left:quiet,right:quiet,top:i===1?rule:quiet,bottom:i===0?rule:quiet};
   c.text.style=face(i===0?21:26,i===2?blue:slab,j?'right':'left',{bold:i===2});
  });
 title(s,'18 cm짜리 111장을 자르면 2 cm가 남습니다.',63,562,791,85,25);
 return s;
}
function tear(t=0){
 const s=page(blue);
 paper(s,true,64,45,505,'길이 18 cm인 완성품에 파도가 네 번 이어진다.');
 title(s,'18 cm',596,55,222,97,49,milk);
 for(let j=0;j<4;j++) {
  const y=185+j*127, x=64;
  paper(s,false,x,y,505*14/18,(j+1)+'번째 5 m 롤의 마지막 14 cm 조각.');
  title(s,'14 cm',482,y+10,166,83,37,milk);
  if(t===0)title(s,'두장부족'[j],x+12,y-6,373,103,55,slab,'center');
  if(t===1)title(s,'두장부족'[j],x+6+j*97,y-6,91,103,55,slab,'center');
 }
 title(s,'자투리 네 조각',677,174,562,117,56,yellow);
 title(s,'합쳐야 56 cm',680,286,556,100,49,milk);
 title(s,'한 롤에서 27장을 자르고 나면',683,431,561,52,25,milk);
 title(s,'18 cm에 못 미치는 조각이 남습니다.',683,483,568,52,24,milk);
 title(s,'5 m 네 롤로는 108장이 한계입니다.',683,564,549,63,24,yellow);
 return s;
}
function endTable(){
 const s=page(milk);
 pick(s,'roll','종이 한 롤. 가운데 심에 파란 잉크 자국이 있다.',[0,58,1254]);
 title(s,'20 m 한 롤을 추천합니다',58,32,854,117,48);
 table(s,'18 cm로 자를 때의 수량과 예산',63,181,[218,144,206,214],[60,90,90,90],
  [['주문',publish?'최대 수량':'장수','구입액','판정'],...order.map(x=>[desc(x),x.amount+'장',won(x.cost),
    x.cost>40000?'한도 초과':x.amount>=110?(publish?'길이 확인':'한 장 여유'):'두 장 부족'])],(c,i,j)=>{
   const rule=lines(slab);
   c.borders={left:quiet,right:quiet,top:i===1?rule:quiet,bottom:i===0?rule:quiet};
   c.text.style=face(i===0?21:26,i===2?blue:slab,j?'right':'left',{bold:i===2});
  });
 title(s,publish?'주문하려면 최소 110장이 나와야 합니다.':current?'111장을 자르려면 19.98 m가 필요합니다.':'롤 전체를 이음새 없이 쓸 때의 수량입니다.',67,532,789,59,24);
 title(s,publish?'표는 이음새와 재단 손실이 없는 경우입니다.':current?'표는 재단 손실과 이음새가 없을 때의 수량입니다.':'자를 때 길이 손실은 없다고 가정합니다.',67,600,794,66,24);
 return s;
}
function window(){
 const s=page(sea);
 title(s,current?'주문 전에 쓸 수 있는 길이를 확인하세요':'주문 전에 쓸 수 있는 길이를 확인합니다',68,22,1161,131,46,milk);
 paper(s,true,146,246,981,'바다를 찍은 책갈피 한 장. 18 cm가 더 있어야 전시할 수 있다.');
 title(s,current?'꼭 필요한 체험용 110장':'체험용 110장에 필요한 길이',71,544,568,66,28,publish?yellow:milk);
 title(s,'19.80 m',71,593,591,93,52,publish?yellow:milk);
 title(s,publish?'여유가 있으면 전시용까지 111장':current?'한 장 더 전시하려면 111장':'전시용까지 111장에 필요한 길이',595,544,610,66,28,publish?milk:yellow,'right');
 title(s,'19.98 m',642,593,564,93,52,publish?milk:yellow,'right');
 return s;
}
function hand(which='roll'){
 const s=page(milk);
 if(which==='roll'){
  pick(s,'roll','겉에 한 겹이 풀린 종이 한 롤과 심에 남은 푸른 잉크 자국.',[0,81,1234]);
 }else if(which==='coast'){
  pick(s,'shore','물결과 나란히 든 파도 책갈피를 손으로 받친다.',[908,29,551],[872,0,408,720]);
 }
 title(s,'주말 판화실 책갈피 예산안',62,31,738,59,26,slab);
 title(s,'20 m 한 롤에 39,000원',57,82,820,123,50);
 if(orderOnly){
  title(s,'19.80 m 이상 쓸 수 있는지 확인한 뒤 주문하세요.',63,192,803,63,24,blue);
  title(s,'총 20 cm까지 다듬어도 18 cm씩 110장을 자를 수 있습니다.',63,250,792,51,21);
  title(s,'이음새 없이 100명분과 다시 찍을 10장을 준비합니다.',63,293,785,50,21);
 }else{
  title(s,'쓸 수 있는 길이가 19.80 m 이상이면 주문합니다.',63,197,790,63,25,blue);
  title(s,'18 cm 책갈피 110장에는 이음새가 없어야 합니다.',63,250,784,49,22);
  title(s,'100명이 한 장씩 찍고, 다시 찍을 10장을 남겨 둡니다.',63,293,783,50,22);
 }
 table(s,'종이 예산과 수량',61,363,[201,146,191,183],[48,65,65,65],
  [['주문','최대 수량','구입액','판정'],...order.map(x=>[desc(x),x.amount+'장',won(x.cost),
    x.cost>40000?'한도 초과':x.amount>=110?(orderOnly?'주문 추천':'한 장 여유'):'두 장 부족'])],(c,i,j)=>{
   const rule=lines(slab);
   c.borders={left:quiet,right:quiet,top:i===1?rule:quiet,bottom:i===0?rule:quiet};
   c.text.style=face(i===0?22:25,i===2?blue:slab,j?'right':'left',{bold:i===2});
  });
 title(s,orderOnly?'종이값 한도는 40,000원입니다. 111장은 19.98 m부터 나옵니다.':'종이값 한도는 40,000원입니다. 수량은 재단 손실이 없을 때입니다.',63,625,799,56,19);
 return s;
}
const voice=[
 '[0:00~0:10] “올여름 해안미술관에서 바다를 한 장씩 나눠 드리면 어떨까요?” [가운데 책갈피를 짚는다.]',
 '[0:10~0:17] “이 손잡이를 잡고 오른쪽으로,” [손을 움직이면서 넘긴다.]',
 '[0:17~0:23] “쭉 당기면 파도가 옵니다.” [파도 위에 검지를 멈춘다.]',
 '[0:23~0:35] “한 사람에 책갈피 한 장입니다. 종이는 이어 붙이지 않고 십팔 센티미터씩 자릅니다.” [양 끝을 짚는다.]',
 '[0:35~0:47] “백 명이 찍습니다. 다시 찍을 열 장도 필요합니다. 모두 백열 장이죠.” [검지를 종이에 댄다.]',
 '[0:47~1:08] “종이값은 사만 원까지입니다. 왼쪽은 한 롤에 구천 원. 더 싼 쪽으로 할까요?” [8초 답을 기다린다.]',
 '[1:08~1:26] “오 미터 한 롤에서 스물일곱 장을 자릅니다. 끝에 남는 십사 센티미터는 짧아요. 네 롤로 백여덟 장. 두 장이 모자랍니다.” [짧은 네 조각을 차례로 짚는다.]',
 '[1:26~1:46] “짧은 롤을 하나 더 사면 예산을 넘습니다. 삼만 구천 원에 이십 미터 한 롤을 추천합니다. 온전히 쓰면 백열한 장입니다.” [가운데 줄의 금액을 짚는다.]',
 '[1:46~2:07] “양 끝을 다듬고 십구 미터 팔십 센티미터는 남아야 주문합니다. 여기서 십팔 센티미터가 더 있으면요?” [가운데 책갈피를 짚고 넘긴다.]',
 '[2:07~2:17] “한 장은 창가에 두죠. 물결이 겹치는 자리예요.” [3초 그림을 보여 준다.]'
];
const assumption='가상의 해안미술관 여름 체험 제안. 직접 설정한 주문 조건으로 실제 가격이나 시험 결과가 아니다.';
const stock='정원 100명에 예비 10장. 18 cm로 미리 자르며 폭은 같다. 이음과 접합은 없고 칼날 손실은 없다고 가정한다. 5 m는 9,000원, 20 m는 39,000원이다. 종이 예산 40,000원. 다른 비용은 비교에서 제외한다.';
assert.deepEqual(order.map(x=>[x.amount,x.rem,x.cost]),[[108,14,36000],[111,2,39000],[135,14,45000]]);
assert.deepEqual([110,111].map(n=>(n*18/100).toFixed(2)),['19.80','19.98']);
if(handout){
 const s=hand(mode==='counter'||mode==='card'?'coast':'roll');
 notes(s,['주말 판화실의 종이 발주를 검토하는 회의 뒤에 넘기는 단독 자료.'],
  [assumption,stock,'OpenAI ImageGen으로 만든 그림. '+(mode==='counter'||mode==='card'?'shore':'roll')+'.']);
 await D.save(1,{coverRole:'none',tables:[1]});
}else{
 const pages=[cover(),stroke(false),stroke(true),finish(),goal(),compareRolls()];
 const src=['keep','start','draw','edge','raw','lots',mode==='bits'?'bit':'seal, bit','roll'];
 if(earlier){
  pages.push(mode==='bits'?broken():leftBits(),buyRoll());
  voice.splice(5,5,
   '[0:47~1:04] “종이값은 사만 원까지입니다. 왼쪽은 한 롤에 구천 원. 더 싼 쪽으로 할까요?” [4초 답을 기다린다.]',
   '[1:04~1:22] “오 미터 한 롤에서 스물일곱 장을 자릅니다. 끝에 남는 십사 센티미터는 짧아요. 네 롤로 백여덟 장. 두 장이 모자랍니다.” [짧은 네 조각을 차례로 짚는다.]',
   '[1:22~1:42] “짧은 롤을 하나 더 사면 예산을 넘습니다. 삼만 구천 원에 이십 미터 한 롤을 주문합시다. 백열한 장이 나옵니다.” [가운데 줄의 금액을 짚는다.]',
   '[1:42~1:52] “마지막 한 장은 창가에 두죠. 물결이 겹치는 자리예요.” [3초 그림을 보여 준다.]'
  );
 }else if(current){
  voice[1]='[0:10~0:17] “이 손잡이를 잡고 오른쪽으로,” [오른손을 움직이면서 왼손으로 넘긴다.]';
  voice[5]='[0:47~1:08] “종이값은 사만 원까지입니다. 어느 쪽이 끌리세요? 싼 쪽을 고르실 분만 손을 들어 주세요.” [8초 답을 기다린다.]';
  if(extra){
   pages.push(shorter(),broken());
   src.splice(7,0,'bit');
   voice.splice(6,1,
    '[1:08~1:17] “한 롤에서 스물일곱 장. 끝에 남은 조각은 사 센티미터가 짧습니다.” [두 조각의 오른쪽 끝을 짚는다.]',
    '[1:17~1:26] “네 롤이면 백여덟 장. 종이는 못 잇지만 글자는 이어 볼까요?” [네 글자를 짚는다.]');
  }else{
   pages.push(mode==='brief'?leftBits():chorus());
   voice[6]='[1:08~1:26] “오 미터에서 스물일곱 장을 자르면 십사 센티미터가 남습니다. 이걸론 짧죠. 네 롤에 백여덟 장. 두 장이 모자랍니다.” [완성품과 자투리의 길이를 비교한다.]';
  }
  pages.push(endTable(),window());
  src.push('seal');
 }else{
  pages.push(tear(mode==='slope'?1:0),endTable(),window());
  src.push('seal');
 }
 if(publish){
  voice[5]='[0:47~1:08] “종이값은 사만 원까지입니다. 어느 쪽이 끌리세요? 싼 쪽을 고르실 분만 손을 들어 주세요.” [두 가격을 짚는다.] [8초 답을 기다린다.]';
  voice[7]='[1:17~1:28] “네 롤이면 백여덟 장. 종이는 못 잇지만 글자는 이어 볼까요?” [왼쪽부터 짚는다.] [2초 대답을 기다린다.]';
  voice[8]='[1:28~1:48] “두 장 부족! 짧은 롤을 더 사면 예산을 넘습니다. 삼만 구천 원에 이십 미터 한 롤을 추천합니다. 먼저 길이를 확인하죠.” [가운데 행을 짚는다.]';
  voice[9]='[1:48~2:10] “양 끝을 다듬어도 십구 미터 팔십 센티미터가 남아야 주문합니다. 여기서 십팔 센티미터가 더 남으면요?” [왼쪽 수치에서 책갈피로 손을 옮긴다.] [3초 답을 기다린다.]';
  voice[10]='[2:10~2:20] “한 장이 더 나오면 창가에 두죠. 물결이 겹치는 자리예요.” [3초 그림을 남긴다.]';
 }
 pages.push(last());
 src.push('shore');
 assert.equal(pages.length,voice.length);
 assert.equal(src.length,pages.length);
 for(const [j,s] of pages.entries()){
  notes(s,[voice[j]],[assumption,'OpenAI ImageGen으로 제작한 장면. '+src[j]+'. 실물 촬영이 아니다.',...(j>=3&&j<pages.length-1?[stock]:[])]);
 }
 await D.save(earlier?9:extra?11:10,{tables:[6,extra?9:8]});
}
