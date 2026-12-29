import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {quiet} from '../../tools/engine.mjs';
import {box,photographicDeck} from '../photographs.mjs';
import {call,cash,now,days,ledger,cutoff} from './ledger.mjs';

const [destination,mode] = process.argv.slice(2);
assert(!mode||mode==='--covers');
const family='Barlow Condensed';
const {layout,text,notes,style,photo,save,chart}=await photographicDeck(family,destination);
const art=async file=>({blob:await fs.readFile(new URL(file,import.meta.url)),w:1254,h:1254,contentType:'image/png'});
const wake = await art('wake.png'), disc=await art('disc.png');
const production='Runout, Production desk memo, 7 February 2027. Fictional label and album. All amounts in US dollars.';
const jacket='Proposed artwork for Night Ferry and a mock-up of a vinyl pressing. Original AI illustrations made for this case.';
const csv='Runout, sales.csv, A1:C8. Net paid copies are paid copies less cancellations.';
const coverAlt='A night ferry leaves a fan of silvery waves resembling the grooves on a record.';
const recordAlt='Glossy black vinyl with a vermilion paper centre.';
const ink='#101010',paper='#FFF9EB',red='#C52E08',flare='#FF5B30',signal='#F85423';
const f=(pt,c=ink,bold=false,alignment='left')=>style(pt,c,{bold,alignment,verticalAlignment:'middle',wrap:'none'});
const t=(s,n,v,xy,pt,col=ink,bold=false,align='left')=>text(s,n,v,box(...xy),f(pt,col,bold,align));
const frame=(n,c=paper)=>layout(n,{})(c,{});

function cover(variant){
 const s=frame('Night Ferry',variant===1?paper:variant===2?signal:ink);
 if(variant===0){
  photo(s,wake,'The crossing',coverAlt,box(0,0,1280,720),[0,8,1254]);
  t(s,'Title','NIGHT FERRY',[37,0,850,241],113,paper,true);
  t(s,'Subtitle','One more paid copy could cancel the run',[46,216,793,78],31,flare);
 }else if(variant===1){
  photo(s,disc,'Pressing',recordAlt,box(600,33,650,650),[0,0,1254]);
  photo(s,wake,'LP jacket',coverAlt,box(44,43,634,634),[0,0,1254]);
  t(s,'Title','NIGHT FERRY',[66,49,408,109],53,paper,true);
  t(s,'Subtitle','Second pressing',[68,141,330,58],23.5,flare);
  t(s,'Imprint','RUNOUT',[852,278,141,48],21,ink,true,'center');
 }else{
  photo(s,disc,'Shell',recordAlt,box(460,32,656,656),[0,0,1254]);
  photo(s,wake,'Art',coverAlt,box(168,48,624,624),[0,0,1254]);
  t(s,'Title','NIGHT FERRY',[193,57,396,112],52,paper,true);
  t(s,'Subtitle','Second pressing',[195,156,295,54],24,flare);
 }
 notes(s,[],[production,jacket]);
}

function demand(){
 const s=frame('Net paid copies',ink);
 t(s,'Title','At 342 paid copies, press 400',[43,4,1195,150],73,paper,true);
 t(s,'Scope','By 7 February, buyers paid for 367 copies and cancelled 25. The shop hasn’t ordered.',[47,152,1182,62],27,paper);
 t(s,'Legend','Daily increase after cancellations',[46,264,646,63],27,flare,true);
  const axis={typeface:family,fill:paper};
  chart(s,'bar',{
    position:box(27,344,652,324),hasLegend:false,titlePlacement:'none',
    categories:days.map(d=>Number(d.date.slice(-2))+' Feb'),
    series:[{name:'Net copies added',values:days.map(d=>d.net),valuesFormatCode:'0',fill:paper,line:quiet}],
    barOptions:{direction:'column',grouping:'clustered',varyColors:false,gapWidth:25},
    chartFill:ink,plotAreaFill:ink,chartLine:quiet,plotAreaLine:quiet,
    xAxis:{visible:true,tickLabelPosition:'low',textStyle:{...axis,fontSize:'17pt'},line:quiet,majorGridlines:null,minorGridlines:null},
    yAxis:{visible:false,min:0,max:130,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
    dataLabels:{visible:true,showValue:true,position:'outEnd',showLegendKey:false,showCategoryName:false,showSeriesName:false,showPercent:false,showBubbleSize:false,
      numberFormatCode:'0',numberFormatSourceLinked:false,textStyle:{...axis,fontSize:'21pt',bold:true}}
  });
 t(s,'Current','58 copies to spare',[732,254,526,77],33,paper,true);
 t(s,'Current cash','Paying for the pressing would\nleave us $1,392.',[735,339,514,114],24,paper);
 t(s,'Switch','What if we sell 59 more?',[732,480,532,80],32,flare,true);
 t(s,'Switch effect','At 401 copies, we must refund\nevery order.',[735,565,512,110],24,paper);
 notes(s,[],[production,csv,'Net paid copies at close on 7 February 2027. 342 plus 59 equals 401. These 59 are hypothetical.']);
}

function register(s,key,data,boxX,boxY,cols,rows,fmt) {
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const table=s.tables.add({rows:data.length,columns:cols.length,left:boxX,top:boxY,
  width:sum(cols),height:sum(rows),columnWidths:cols,values:data});
 table.name=key;
 table.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 for(const [r,row] of data.entries()){
  table.rows[r].height=rows[r];
  for(let c=0;c<row.length;c++){
   const {bg=paper,color=ink,size=23,bold=false,left=0,right=0,rule=quiet,alignment=c?'right':'left'}=fmt(r,c);
   const cell=table.getCell(r,c);
   cell.fill=bg;
   cell.borders={top:quiet,bottom:rule,left:quiet,right:quiet};
   cell.margins={top:0,bottom:0,left,right};
   cell.anchor='center';
   cell.text.style=f(size,color,bold,alignment);
  }
 }
 return table;
}

function costs(){
 const s=frame('Price and quantity');
 t(s,'Title','Pressing 600 would cost $960 more',[40,9,1204,118],54,ink,true);
 t(s,'Net price','Each paid copy brings in $16 after sales and shipping costs. We must fill every order.',[46,131,1196,58],25);
 const rows=[
  ['342 paid copies bring in $5,472','Press 400','Press 600'],
  ['Plant bill',...ledger.runs.map(z=>cash(z.cost))],
  ['Cost per copy pressed','$10.20','$8.40'],
  ['Unsold copies after filling all orders',...ledger.runs.map(z=>String(z.spare))],
  ['Share paid in advance, at least 70%',...ledger.runs.map(z=>z.share)],
  ['Cash left after the bill, at least $600',...ledger.runs.map(z=>cash(z.left))]
 ];
 register(s,'Two pressing sizes',rows,48,219,[595,290,299],[69,65,65,65,65,68],(r,c)=>{
  const main=c===1,bad=c===2&&r>=4;
  return {bg:main?ink:paper,color:main?paper:bad?red:ink,size:r===0?26:23,
   bold:r===0||main||bad,right:main?23:0,rule:{style:'solid',width:r===0?2:1,fill:main?'#676767':ink}};
 });
 t(s,'Floor','A 400-copy run needs 293 paid copies to clear $600. A 600-copy run needs 420 to reach 70%.',[47,628,1198,69],22,ink,true);
 notes(s,[],[production,csv,'At 292 we would have $592 left. At 293 we would have $608. At 419 the larger run has 69.8333% paid. Every order must be filled.']);
}

function lastCopies(count){
 const {order,runs:[small,large]}=call(count), ok=order!==0;
 const s=frame(count+' paid',ok?paper:signal);
 const p=(label,line,x,y,w,h,size,b=false,col=ink)=>t(s,label,line,[x,y,w,h],size,col,b);
 if(ok) photo(s,disc,'First copy '+count,recordAlt,box(231,94,535,535),[0,0,1254]);

 const deck=ok?'A record emerging from the proposed sleeve.':'The proposed sleeve stands alone. No copies can be pressed under the rule.';
 photo(s,wake,'Pressing '+count,coverAlt+' '+deck,box(37,100,520,520),[0,0,1254]);
 p('Sleeve title','NIGHT FERRY',58,105,347,74,41,true,paper);
 p('Subtitle','Second pressing',61,174,263,47,20,false,flare);
 p('Test','If the final count is',803,54,452,73,30);
 p('Title',String(count)+' paid',798,125,465,147,81,true);
 const lines=count===400?['The smaller run fills every order.','It leaves '+cash(small.left)+' after the bill.']:count===401?['The smaller run falls one short.','The larger needs 19 more sales.']:['The smaller run falls 20 short.','Exactly 70% of 600 is paid.'];
 p('Capacity',lines[0],805,291,460,77,23);
 p('Threshold',lines[1],805,355,460,77,23);
 p('Action',ok?'Press '+order:'Refund all',800,505,453,115,65,true,ok?red:ink);
 p('Outcome',ok?'Pay the plant '+cash(order===400?small.cost:large.cost)+'.':'Release the slot. Pay $0.',805,610,442,62,25);
 notes(s,[],[production,jacket,'Boundary case at cutoff, not an order currently on file.']);
}

function inquiry(){
 const s=frame('The shop inquiry');
 t(s,'Title','The shop asked about 80 copies',[43,4,1192,123],57,ink,true);
 t(s,'Base','It has ordered none. Suppose it pays for 60 or all 80, with no other changes.',[48,130,1195,57],26);
 const choices=[60,80].map(i=>call(now+i));
 const rows=[
  ['Shop order','60 more','80 more'],
  ['Total paid copies',...choices.map(x=>String(x.n))],
  ['With a run of 400',...choices.map(x=>String(-x.runs[0].spare)+' short')],
  ['Cash if we pressed 600',...choices.map(x=>cash(x.runs[1].receipts)+' − $5,040 = '+cash(x.runs[1].left))],
  ['Paid share of 600 (min. 70%)',...choices.map(x=>x.runs[1].share)],
  ['Final decision','Refund all','Press 600'],
  ['Actual plant payment','$0','$5,040']
 ];
 register(s,'Two possible orders',rows,48,206,[404,389,390],[63,56,56,67,57,77,56],(r,c)=>{
  const first=c===1,focus=r===5;
  return {bg:first?(focus?signal:paper):focus?ink:paper,
   size:focus?32:r===0?26:r===3&&c>0?21:22,color:focus&&!first?paper:r===4&&first?red:ink,
   bold:focus||r===4||r===0||r===6,right:18,left:focus&&c===0?15:0,
   rule:focus?quiet:{style:'solid',width:r===0||r===6?2:1,fill:ink}};
 });
 t(s,'No invoice','We must fill every order. At 402 we give up the slot. At 422 we have 178 copies left.',[47,642,1186,60],22.5,ink,true);
 notes(s,[],[production,csv,'The $1,392 at 402 is hypothetical. Refund all orders and release the slot because 402 is below 420. The $1,712 at 422 is after paying the plant.']);
}

function vote(){
 const s=frame('Approval at cutoff',ink);
 photo(s,wake,'Last boat',coverAlt,box(839,0,441,720),[464,3,761]);
 t(s,'Title','Approve the cutoff rule',[40,2,794,132],55,paper,true);
 t(s,'Constraint','Mara Chen confirms the run or releases the slot by',[46,135,783,54],23,paper);
 t(s,'Date','noon in London on 9 February 2027.',[46,185,775,53],25,flare,true);
 const booking = [['Paid copies less cancellations','Cutoff rule'], ...cutoff.slice(1)];
 register(s,'Final paid count',booking,0,261,[432,407],[55,61,66,66,66,61],(r,c)=>{
  const go=r===2||r===4,warn=r>0&&!go&&c===1;
  return {bg:go?paper:ink,color:go?ink:warn?'#FF7143':paper,size:r===0?21:28,
    bold:go||warn,left:46,right:44,rule:(r===0||r===5)?{style:'solid',width:1,fill:paper}:quiet};
 });
 t(s,'Refund rule','For refunds, release the slot and pay the plant $0.',[46,652,779,58],19.5,paper);
 notes(s,[],[production,jacket,'Check paid copies net of cancellations, then choose one action. If neither run can be made, refund every order.']);
}
if(mode==='--covers'){
 [0,1,2].forEach(cover);
 await save(3);
}else{
 cover(0);
 demand();
 costs();
 [400,401,420].forEach(lastCopies);
 inquiry();
 vote();
 await save(8,{tables:[3,7,8],charts:[2],chartSources:{'ppt/slides/charts/chart1.xml':csv}});
}
