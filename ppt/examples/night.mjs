// Night Ferry. The same reflection separates a title, then a decision.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';

const [dest,variant]=process.argv.slice(2);
assert(!variant||['--jacket','--cutoff'].includes(variant));
const family='Liberation Serif',book='runs/0010/frozen/brief/';
const {style,layout,text,notes,chart,photo,save}=await photographicDeck(family,dest);
const vinyl={w:4272,h:2848,blob:await fs.readFile(book+'grooves.jpg')};
const shot='Jack Hamilton, Spinnin’ Record, 2016. CC0. https://commons.wikimedia.org/wiki/File:Spinnin%27_Record_%28Unsplash%29.jpg';
const memo='Runout, Production desk memo, 7 February 2027. The label, album and figures in this exercise are fictional.';
const csv='Runout, sales.csv, A1:C8. Daily net additions equal newly paid copies less cancellations, 1–7 February 2027.';
const dark='#0E1918',ivory='#FFF4DC',tide='#81F3DC',amber='#FFB566',seal='#08584E';
const s0=(name,paper=ivory)=>layout(name,{})(paper,{});
const write=(s,name,copy,frame,pt,c=dark,align='left',bold=false,italic=false,leading=1)=>
  text(s,name,copy,box(...frame),style(pt,c,{
    alignment:align,bold,italic,lineSpacing:leading,wrap:'none',verticalAlignment:'middle',
  }));
const display=(s,name,copy,f,pt,c=dark,align='left')=>write(s,name,copy,f,pt,c,align,true,true);
const dollars=n=>'$'+n.toLocaleString('en-US');
const series=(await fs.readFile(book+'sales.csv','utf8')).trim().split(/\r?\n/).slice(1).map(line=>{
  const [date,paid,cancelled]=line.split(',');
  return {date,paid:+paid,cancelled:+cancelled,net:paid-cancelled};
});
const total=key=>series.reduce((v,d)=>v+d[key],0);
const paid=total('net');
const costs=new Map([[400,4080],[600,5040]]);
const cases=(qty,n)=>{
  const invoice=costs.get(n),left=qty*16-invoice,spare=n-qty;
  return {invoice,left,spare,unit:'$'+(invoice/n).toFixed(2),share:(100*qty/n).toFixed(1)+'%',
    eligible:spare>=0 && qty*100>=n*70 && left>=600};
};
const minimum=n=>Math.max(Math.ceil((costs.get(n)+600)/16),Math.ceil(n*70/100));
// This is a worked case. If an order changes, revise the recommendation and its copy too.
assert.deepEqual([minimum(400),minimum(600),total('paid'),total('cancelled'),paid],[293,420,367,25,342]);
assert.deepEqual([paid,paid+60,paid+80].map(q=>[400,600].find(n=>cases(q,n).eligible)||0),[400,0,600]);
const imageNote='The photograph shows vinyl, not a sleeve or copy of Night Ferry.';
const full=box(0,0,1280,720);
function jacket(version=0){
  const s=s0('Night Ferry '+version,dark);
  const alt='Light on a black record runs down the gap between Night and Ferry. The paper label is turquoise and orange.';
  photo(s,vinyl,'Night crossing '+version,alt,full,version===0?[500,117,3768]:version===1?[924,528,2956]:[676,811,3412]);
  if(version===0){
    display(s,'Title','Night',[19,333,548,265],157,ivory,'right');
    display(s,'Second word','Ferry',[708,333,545,265],157,ivory);
    write(s,'Label','RUNOUT',[43,608,424,73],22,ivory,'left',true);
    write(s,'Edition','SECOND PRESSING',[728,608,504,73],22,ivory,'right',true);
  } else if(version===1) {
    display(s,'Title','Night',[21,216,547,268],157,amber,'right');
    display(s,'Second word','Ferry',[717,216,544,268],157,tide);
    write(s,'Label','Runout',[42,590,397,84],25,ivory,'right',false,true);
    write(s,'Edition','Second pressing',[850,590,407,84],25,ivory,'left',false,true);
  } else {
    display(s,'Title','Night',[37,311,507,241],144,ivory,'right');
    display(s,'Second word','Ferry',[750,311,489,241],144,ivory);
    write(s,'Label','Runout',[32,565,500,90],30,tide,'right',true,false);
    write(s,'Edition','Second pressing',[756,565,498,90],30,amber,'left',true,false);
  }
  notes(s,['The first pressing sold out. The partners have one plant slot and a choice of two sizes.'],[memo,shot,imageNote]);
}
function outcomes(early=false){
  const s=s0('Shop outcomes',dark);
  photo(s,vinyl,'Split groove','A vertical reflection on the grooves divides two possible orders from the shop.',
    full,[962,1190,2938]);
  const entries=[60,80].map((d,i)=>{
    const n=paid+d,large=cases(n,600),small=cases(n,400);
    const frame=(y,h)=>[i?754:19,y,507,h];
    write(s,i?'Shop order':'Title',i?'If the shop pays for all 80':'If the shop pays for 60',frame(27,68),24.5,ivory,'center');
    display(s,'Total paid',String(n),frame(75,263),176,i?tide:amber,'center');
    write(s,'Total unit','paid copies in total',frame(314,54),21,ivory,'center');
    const accent=i?tide:amber;
    display(s,'Decision',i?'Press 600 copies':'Release the slot',
      early?frame(370,75):frame(558,79),early?34:35,early?ivory:accent,'center');
    write(s,'Action',i?'Keep '+large.spare+' copies in stock.':'Refund all. Pay the plant $0.',
      early?frame(442,51):frame(636,52),20,early&&!i?amber:ivory,'center',true);
    const a='400 would fall '+(-small.spare)+' copies short.';
    const b=n+' of 600 is '+large.share+(i?', above 70%.':', below 70%.');
    write(s,'Two tests',a+'\n'+b,early?frame(492,93):frame(365,92),19.5,ivory,'center');
    write(s,'Cash balance',i?'After pressing 600':'Rejected quote for 600',
      early?frame(579,50):frame(453,48),early?19.5:18.5,early?accent:ivory,'center',early,true);
    const calc=dollars(n*16)+' − '+dollars(large.invoice)+' = '+dollars(large.left);
    write(s,'Plant cost calculation',calc,early?frame(625,53):frame(494,52),early?20:18.5,ivory,'center');
    return [n,large.left,large.spare];
  });
  assert.deepEqual(entries,[[402,1392,198],[422,1712,178]]);
  notes(s,['Assume no further changes to the order book. Neither case fits in a run of 400. The 600-copy option requires at least 420 paid copies.'],
    [memo,csv,shot,'For 402 copies, $6,432 less a hypothetical $5,040 would leave $1,392. The run fails the 70% rule. No invoice is paid. Refund all confirmed orders. For 422 copies, $6,752 less $5,040 leaves $1,712. Test the unrounded fractions.']);
}

function demand(){
  const s=s0('Production recommendation',dark);
  display(s,'Title','Press 400 if orders hold',[41,3,1196,148],78,tide);
  write(s,'Current book',paid+' paid copies cover '+cases(paid,400).share+' of the run and would leave '+dollars(cases(paid,400).left)+' after the plant bill.',
    [49,147,1210,59],22.5,ivory);
  write(s,'Cutoff','Mara Chen must confirm or release the slot by noon in London on 9 February 2027.',
    [49,204,1210,56],21.5,ivory);
  write(s,'Daily orders','Net copies added each day',[49,293,645,70],27,ivory,'left',true);
  write(s,'Daily total','1–7 February 2027. Buyers paid for '+total('paid')+' copies and cancelled '+total('cancelled')+'.',
    [50,365,693,53],18,ivory);
  const axis={typeface:family,fill:ivory};
  chart(s,'bar',{
    position:box(26,416,696,267),hasLegend:false,titlePlacement:'none',
    categories:series.map(d=>Number(d.date.slice(-2))+' Feb'),
    series:[{name:'Net copies added',values:series.map(d=>d.net),valuesFormatCode:'0',fill:tide,line:quiet}],
    barOptions:{direction:'column',grouping:'clustered',varyColors:false,gapWidth:25},
    chartFill:dark,plotAreaFill:dark,chartLine:quiet,plotAreaLine:quiet,
    xAxis:{visible:true,tickLabelPosition:'low',textStyle:{...axis,fontSize:'16pt'},line:quiet,majorGridlines:null,minorGridlines:null},
    yAxis:{visible:false,min:0,max:136,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
    dataLabels:{visible:true,showValue:true,position:'outEnd',showLegendKey:false,showCategoryName:false,showSeriesName:false,showPercent:false,showBubbleSize:false,
      numberFormatCode:'0',numberFormatSourceLinked:false,textStyle:{...axis,fontSize:'19pt',bold:true}}
  });
  display(s,'Change of plan','The shop hasn’t paid',[765,289,479,74],28,amber);
  write(s,'Status','The shop asked about 80 copies.\nWe can fit 58 more on this run.',[765,367,498,107],20.5,ivory,'left',false,false,1.12);
  write(s,'Break','With 59–77 more (401–419 total),\nrelease the slot and refund all.',[765,469,487,102],20.5,ivory,'left',true,false,1.12);
  write(s,'Threshold','With 78–80 more (420–422 total),\npress 600 copies.',[765,578,492,103],20.5,ivory,'left',true,false,1.12);
  notes(s,['The partners approve a rule for the final paid count. Mara Chen checks the ledger by noon London time on 9 February 2027.'],
    [memo,csv,'Net orders are paid copies less cancelled copies. The shop has not paid for any of the 80 additional copies.']);
}
function quotes(){
  const s=s0('Two quotes');
  display(s,'Title','Is the lower unit price worth it?',[42,13,1205,122],60,dark);
  write(s,'Unit basis','We keep US$16 per paid copy after selling and shipping costs. Our 342 copies bring in $5,472.',
    [49,126,1191,65],21,dark);
  const q=[400,600].map(n=>cases(paid,n));
  const rows=[
    ['Copies to press','400','600'],
    ['Plant invoice',...q.map(v=>dollars(v.invoice))],
    ['Cost per copy pressed',...q.map(v=>v.unit)],
    ['Fewest paid copies to qualify','293 (cash test)','420 (70% paid)'],
    ['Copies left after filling all orders',...q.map(v=>String(v.spare))],
    ['Paid share of the run (minimum 70%)',...q.map(v=>v.share)],
    ['Cash left after the invoice (minimum $600)',...q.map(v=>dollars(v.left))]
  ];
  const heights=[96,54,54,54,54,54,64];
  const table=s.tables.add({rows:rows.length,columns:3,left:49,top:200,width:1182,
    height:heights.reduce((a,b)=>a+b),columnWidths:[612,285,285],values:rows});
  table.styleOptions={headerRow:false,totalRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false};
  table.borders.assign(quiet);
  for(let i=0;i<rows.length;i++){
    table.rows[i].height=heights[i];
    for(let j=0;j<3;j++){
      const cell=table.getCell(i,j);
      const thick=i===0||i===5;
      const border={style:'solid',width:thick?1.7:0.8,fill:thick?dark:'#A7A193'};
      const big=i===0&&j>0;
      const pt=big?59:j&&i!==3?22:i===0?23:20.5;
      cell.fill=j===1?tide:ivory;
      cell.text.style=style(pt,dark,{alignment:j?'right':'left',verticalAlignment:'middle',
        bold:i===0||j===1||i===6,italic:i===0});
      cell.anchor='center';
      cell.margins={top:0,bottom:0,left:0,right:j===1?21:3};
      cell.borders={top:quiet,bottom:i<rows.length-1?border:quiet,left:quiet,right:quiet};
    }
  }
  write(s,'Price difference','At 600 we’d save $1.80 per copy but pay $960 more. We’d miss both the 70% and $600 minimums.',
    [49,640,1186,62],19.5,seal,'left',true);
  notes(s,['Only 400 qualifies. Pressing 600 would leave $432, short of the $600 minimum. Only 57% of that run is paid for.'],
    [memo,csv,'For 400, $4,080 plus the required $600 divided by $16 rounds up to 293 copies. For 600, at least 420 of 600 copies must be paid for. Each run must cover every order, be at least 70% paid and leave at least $600.']);
}
function sign(){
  const s=s0('The agreed rule',tide);
  display(s,'Title','9 February 2027',[37,7,1208,156],93);
  write(s,'Responsible','Partners, approve the rule below. By noon in London, production lead Mara Chen will check\nthe final paid count and confirm the run or release the slot.',
    [50,175,1208,112],23,dark,'left',false,false,1.13);
  for(const [j,range,action,reason] of [
     [0,'293–400','Press 400','293 clears the cash minimum.'],
     [1,'401–419','Refund all','Too many for 400. Too few for 600.'],
     [2,'420–600','Press 600','420 covers 70% of the run.']]){
    const x=13+j*418;
    display(s,j===1?'Gap':'Rule',range,[x,322,418,120],63,dark,'center');
    write(s,'Action',action,[x,463,418,77],29,dark,'center',true);
    write(s,'Why',reason,[x,534,418,73],16.5,dark,'center');
  }
  write(s,'All declines','Release the slot and refund every order for 401–419 copies, fewer than 293 or more than 600.',
    [46,629,1190,70],19.5,dark,'center',true);
  notes(s,['Use the net paid quantity at cutoff. Choose the smaller qualifying run if both qualify.'],
    [memo,'At 292 paid copies the smaller run would leave $592. At 293 it would leave $608. No option can fill more than 600 orders.']);
}


function gap(){
  const s=s0('If neither fits',tide);
  photo(s,vinyl,'A gap in the orders','The narrow strip of reflected light separates the paid order ranges for two pressing sizes.',
    box(545,0,190,522),[2100,1080,631]);
  display(s,'Title','Press 400',[18,48,509,130],74,dark,'center');
  display(s,'Other option','Press 600',[753,48,509,130],74,dark,'center');
  for (const [j,range,test] of [[0,'293–400','At 293 we’d have $608 left.'],[1,'420–600','At 420 we’d have 70% paid.']]){
    const x=j?753:18;
    display(s,'Paid count',range,[x,177,509,158],76,dark,'center');
    write(s,'Basis','paid copies',[x,341,509,74],32,dark,'center',true);
    write(s,'Minimum',test,[x,417,509,69],21,dark,'center');
  }
  write(s,'Gap','For 401–419, fewer than 293 or more than 600, release the slot and refund every order.',
    [41,531,1198,73],22,dark,'center',true);
  write(s,'Deadline','Partners, approve this rule. By noon in London on 9 February 2027, production lead Mara Chen\nwill check the final count and confirm a pressing or release the slot.',
    [34,605,1212,96],20,dark,'center',false,false,1.15);
  notes(s,['Use the final paid count after cancellations. The smaller qualifying run takes priority.'],
    [memo,shot,'At 292 paid copies the smaller run would leave $592. At 401, neither option qualifies. At 420, the larger run clears the 70% minimum.']);
}


function reserve(){
  const s=s0('The final count',tide);
  display(s,'Title','By noon in London, 9 February 2027',[40,11,1200,132],53,dark,'center');
  write(s,'Deadline','Partners, approve this rule. Production lead Mara Chen will act on the final paid count.',
    [40,138,1200,66],21,dark,'center');
  photo(s,vinyl,'The gap','The vinyl between the two qualifying ranges shows the only gap in the middle, from 401 through 419.',
    box(448,245,384,475),[350,1156,964]);
  for (const [i,range,action,condition] of [
    [0,'293–400','Press 400','At 293 we’d have $608 left.'],
    [1,'401–419','Refund all','Release the slot.'],
    [2,'420–600','Press 600','At 420 we’d have 70% paid.']]){
    const middle=i===1,x=middle?452:i===0?4:836,w=middle?376:440,c=middle?ivory:dark;
    display(s,'Paid count',range,[x,251,w,144],63,middle?amber:dark,'center');
    write(s,'Copies','paid copies',[x,390,w,59],23,c,'center');
    display(s,'Approval',action,[x,467,w,109],44,c,'center');
    write(s,'Condition',condition,[x,557,w,76],19,c,'center');
  }
  write(s,'Below minimum','Below 293, release and refund.',[3,627,442,72],18.5,dark,'center',true);
  write(s,'Not enough','No run can fill every order\nand reach 70% paid.',[462,612,356,100],17.5,ivory,'center');
  write(s,'Above maximum','Above 600, release and refund.',[834,627,442,72],18.5,dark,'center',true);
  notes(s,['Mara Chen must confirm one pressing or release the slot by the cutoff. Count paid copies after cancellations. Choose the smaller qualifying run if both qualify.'],
    [memo,shot,'At 292 paid copies the smaller run would leave $592. At 401, neither option qualifies. At 420, the larger run clears the 70% minimum.']);
}
if(variant==='--cutoff'){
  sign(); gap(); reserve();
  await save(3);
} else if(variant==='--jacket'){
  for(let i=0;i<3;i++)jacket(i);
  outcomes(true);
  await save(4);
}else{
  jacket(1); demand(); quotes(); outcomes(); reserve();
  const p=await save(5,{tables:[3],charts:[2],chartSources:{'ppt/slides/charts/chart1.xml':csv}});
  execFileSync('python3',['tools/check_chart_data.py',p],{stdio:'inherit'});
}
