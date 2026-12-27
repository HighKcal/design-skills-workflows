import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {box,photographicDeck} from './photographs.mjs';
import { execFileSync } from 'node:child_process';
import {quiet} from '../tools/engine.mjs';
const [work,variant]=process.argv.slice(2);
assert(!variant || ['--rows','--band','--centre','--left'].includes(variant));
const brief = 'runs/0010/frozen/brief/';
const imageBytes = await fs.readFile(brief + 'turntable.jpg');
const raw = (await fs.readFile(brief + 'sales.csv','utf8')).trim().split(/\r?\n/);
assert.equal(raw.shift(), 'date,paid_copies,cancelled_copies');
const log = raw.map(line => {
  const [date,paid,cancelled] = line.split(',');
  return {date,paid:+paid,cancelled:+cancelled,net:+paid-+cancelled};
});
const sum = field => log.reduce((n,day) => n+day[field],0);
const n = sum('net'), usd = value => '$'+value.toLocaleString('en-US');
const offers = [{run:400,invoice:4080},{run:600,invoice:5040}];
const check = (count,{run,invoice}) => {
  const cash=count*16 - invoice, spare=run-count;
  return {run, invoice, spare, cash, percent:(100*count/run).toFixed(1)+'%',
    fits:spare>=0 && 10*count>=7*run && cash>=600};
};
const call = count => offers.find(o=>check(count,o).fits)?.run ?? 0;
const [small,big] = offers.map(o => check(n,o));
const scenarios = [60,80].map(extra => {
  const total=n+extra;
  return {extra,total,lack:total-small.run,large:check(total,big),order:call(total)};
});
const floor = q => Math.max(Math.ceil((600+q.invoice)/16),Math.ceil(q.run*7/10));
assert.deepEqual([n,sum('paid'),sum('cancelled'),floor(small),floor(big)],[342,367,25,293,420]);
assert.deepEqual([call(n),...scenarios.map(o=>o.order)],[400,0,600]);
assert.equal(scenarios[0].large.cash, small.cash);
for(let i=0;i<=601;i++) assert.equal(call(i), i>=293&&i<=400?400:i>=420&&i<=600?600:0);

const family='URW Gothic', lemon='#F8F52C', ink='#171718', paper='#F5F3EA';
const {layout,style,text,notes,chart,photo:crop,save}=await photographicDeck(family, work);
const production = 'Runout, Production desk memo, 7 February 2027, “Copies and cash.”';
const daily = 'Runout, sales.csv, A1:C8. Daily paid copies less cancellations, 1–7 February 2027.';
const photoCredit = 'Mink Mingle, Top view of a turntable, 2016, CC0. Supplied format photograph, unrelated to the fictional release. https://commons.wikimedia.org/wiki/File:Top_view_of_a_turntable_%28Unsplash%29.jpg';
const vinyl={w:4896,h:3264,blob:imageBytes};
function photo(slide,name,alt,frame,region,flip=false) {
  const picture=crop(slide,vinyl,name,alt,frame,region);
  if(flip) picture.flipVertical=true;
}
const face=(pt,color=ink,bold=true,alignment='left')=>style(pt,color,{bold,alignment,wrap:'none'});
function type(slide,id,words,frame,pt,colour=ink,bold=true,align='left') {
  if(['Title','Subtitle','Panel heading'].includes(id)) assert(!words.endsWith('.'));
  return text(slide,id,words,frame,face(pt,colour,bold,align));
}
const cover = layout('Night Ferry', {
  Title:[box(31,2,745,275),face(171,lemon)],
  'Title continuation':[box(31,422,756,287),face(181,lemon),'body'],
  'Label':[box(753,313,142,41),face(18,paper),'body'],
  'Subtitle':[box(878,313,268,41),face(18,paper,true,'right')],
});
const recommendation=layout('Pressing', {
  'Action':[box(48,27,241,95),face(50), 'body'],
  'Basis':[box(296,49,422,75),face(19,ink,true,'right'),'body'],
  Title:[box(48,50,709,440),face(309)],
  'Unit':[box(380,470,348,101),face(50,ink,true,'right'),'body'],
});
const demand=layout('Paid copies by day', {
  Title:[box(46,27,1188,94),face(50,paper)],
  Subtitle:[box(50,137,1184,59),face(21,paper,false)],
});
const comparison=(name,colour,roles={})=>layout(name, {
  Title:[box(46,27,1188,92),face(48,colour)],
  Subtitle:[box(50,129,1180,58),face(20,colour,false)],
  ...roles,
});
function table(slide,name,rows,x,y,widths,heights,fmt){
  const plus=(a,b)=>a+b;
  const grid = slide.tables.add({rows:rows.length,columns:widths.length,values:rows,
    left:x,top:y,width:widths.reduce(plus),height:heights.reduce(plus),columnWidths:widths});
  grid.name=name;
  grid.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
  for (const [r,row] of rows.entries()) {
    grid.rows[r].height=heights[r];
    for(const [c] of row.entries()) {
      const cell=grid.getCell(r,c);
      const {size,fill,align,bold,color=ink,left=0,right=0}=fmt(r,c);
      cell.fill=fill;
      cell.borders={top:quiet,bottom:quiet,left:quiet,right:quiet};
      cell.margins={top:0,bottom:0,left,right};
      cell.anchor='center';
      cell.text.style=style(size,color,{bold,alignment:align,verticalAlignment:'middle',wrap:'none'});
    }
  }
  return grid;
}

// The 400 counters on slide 2 require URW Gothic Book and Demi for a faithful rendering.
// Reflected strips are independently cropped from one unmodified source. The title
// deliberately sits on the quiet arcs and leaves the blue label unobstructed.
{
  const s=cover(ink,{Title:'NIGHT','Title continuation':'FERRY',Label:'RUNOUT',Subtitle:'SECOND PRESSING'});
  const w=4390, top=585, waterline=360, sourceEdge=top+waterline*w/1280;
  photo(s,'Upper disc and label','A silver arc of vinyl in the foreground and a soft blue record label beyond it, like a moon above water.',box(0,0,1280,waterline),[0,top,w]);
  const ends=[0,13,29,47,70,99,137,182,240,360];
  const offsets=[125,0,210,50,290,80,320,25,190];
  for(const [i,x] of offsets.entries()){
    const [a,b]=ends.slice(i,i+2);
    const detail=i<4?'the thin silver rim':i<8?'the blue label':'the dark outer grooves';
    photo(s,'Reflection '+(i+1),'Reflected strip '+(i+1)+' of 9 shifts '+detail+' sideways to suggest rippling water.',
      box(0,waterline+a,1280,b-a),[x,sourceEdge-b*w/1280,w],true);
  }
  notes(s,[],[production,photoCredit,'Runout and Night Ferry are fictional. No original album sleeve or audio was supplied.']);
}

{
  const s=recommendation(lemon,{Action:'PRESS',Basis:'IF ORDERS HOLD',Title:String(small.run),Unit:'COPIES'});
  // The two cutouts fit behind the counters of one fully editable number.
  for (const i of [0,1]) photo(s,'Blue label '+(i+1),
    i?'An inverted detail of the blue label inside the second zero.':'The blue label reappears inside the first zero.',
    box(330+i*231,185,126,246),[2650,135,1168],Boolean(i));
  type(s,'Panel heading',n+' paid copies',box(778,35,469,71),33);
  type(s,'Current orders','That covers '+small.percent+' of the run. We’d\nhave '+usd(small.cash)+' left after paying\nthe plant.',box(778,118,487,121),18.5,ink,false);
  type(s,'Shop status','The shop asked about 80 more.\nIt hasn’t ordered or paid yet.',box(778,250,497,88),18.5,ink,false);
  type(s,'Panel heading','Paid copies at cutoff',box(778,350,475,59),28);
  table(s,'Cutoff rule',[
    [floor(small)+'–400','Press 400'],['401–419','Refund all'],[floor(big)+'–600','Press 600'],['Other totals','Refund all']
  ],778,421,[209,246],[43,43,43,43],(r,c)=>({
    size:18.5,fill:lemon,bold:c===0,align:c?'right':'left'
  }));
  type(s,'Mandate','Partners, approve this rule. Production lead Mara Chen checks the ledger and confirms\nthe run or releases the slot by noon London time on 9 February 2027.',box(50,615,1180,84),18.5);
  notes(s,[],[production,daily,'For 400 copies, the cash test requires ($4,080 + $600) ÷ $16 = 292.5 copies, so 293 is the minimum. For 600, the 70% test sets the minimum at 420. The smaller qualifying run takes priority.',photoCredit]);
}

{
  const s=demand(ink,{Title:'Net additions fell from '+log[0].net+' to '+log.at(-1).net,Subtitle:'Newly paid copies minus cancellations each day, 1–7 February 2027'});
  const categories=log.map(({date})=>Number(date.slice(8))+' Feb');
  chart(s,'bar',{
    position:box(35,218,765,455),chartFill:ink,plotAreaFill:ink,chartLine:quiet,plotAreaLine:quiet,
    categories,series:[{name:'Net new paid copies',categories,values:log.map(d=>d.net),valuesFormatCode:'0',fill:lemon,line:quiet}],
    barOptions:{direction:'column',grouping:'clustered',gapWidth:15},hasLegend:false,
    dataLabels:{showValue:true,showCategoryName:false,showSeriesName:false,showLegendKey:false,
      showPercent:false,showBubbleSize:false,numberFormatCode:'0',numberFormatSourceLinked:false,
      position:'outEnd',textStyle:{typeface:family,fontSize:'23pt',bold:true,fill:paper}},
    xAxis:{position:'bottom',line:quiet,textStyle:{typeface:family,fontSize:'16pt',fill:paper},majorGridlines:null},
    yAxis:{visible:false,min:0,max:122,line:quiet,tickLabelPosition:'none',majorGridlines:null},
  });
  type(s,'Confirmed',String(n),box(863,201,385,213),154,lemon);
  type(s,'Count unit','confirmed copies',box(866,432,399,62),28,paper);
  type(s,'Net calculation','Buyers paid for '+sum('paid')+' copies\nand cancelled '+sum('cancelled')+'. A run of\n400 would leave us with\n'+small.spare+' unclaimed copies.',box(867,524,390,170),18.5,paper,false);
  notes(s,[],[daily,production,'Net paid copies at each day’s close were 104, 185, 238, 271, 297, 321 and 342. The first pressing sold out and is outside this log.']);
}

// The proposed 400 run at current orders and the hypothetical
// 600 run with 60 extra payments leave the same cash but qualify differently.
const quoteStyle = (selected,bg,fg,last)=>(r,c)=>({
  fill:r===selected?lemon:bg, size:r===0?17.5:31, color:r===selected?ink:fg,
  bold:r===0||r===selected,align:c?'right':'left',left:c===0?50:12,right:c===last?50:12,
});
{
  const quotes=comparison('Current quotes',ink,{
    'Action':[box(50,552,1180,69),face(25), 'body'],
    'Condition':[box(50,620,1180,66),face(19,ink,false),'body'],
  });
  const s=quotes(paper,{
    Title:'Pressing 600 would cost '+usd(big.invoice-small.invoice)+' more',
    Subtitle:'Both runs cover the '+n+' paid copies. At US$16 net per copy, we have '+usd(n*16),
    Action:'We need at least 70% paid and $600 or more left after the bill.',
    Condition:'600 fails both tests. For 400, the cash rule sets the minimum at 293 paid copies.',
  });
  table(s,'Current quotes in US dollars',[
    ['Run size','Plant bill','Spare copies','Paid share','Cash left'],
    ...[small,big].map(o=>[String(o.run),usd(o.invoice),String(o.spare),o.percent,usd(o.cash)])
  ],0,209,[210,244,235,312,279],[68,111,111],quoteStyle(1,paper,ink,4));
  notes(s,[],[production,daily,'342 × $16 = $5,472. Subtract $4,080 or $5,040 to get the cash that would remain after paying the plant. This excludes future sales and is not a forecast of profit.']);
}
if (variant==='--rows'||variant==='--band'){
  const band = variant==='--band';
  const shop = comparison('Shop inquiry',paper,{
    Title:[box(46,27,1188,92),face(46,band?paper:lemon)],
  });
  const s=shop(ink,{
    Title:band?'What if the shop pays?':'The shop hasn’t ordered yet',
    Subtitle:'We have to fill every order. A run of 600 needs '+floor(big)+' paid copies to reach 70%',
  });
  table(s,'Shop payment scenarios, applying the 600-copy quote',[
    ['Shop copies','Paid copies','Shortfall on 400','Net at $16 each','Share of 600','Decision'],
    ...scenarios.map(o=>[String(o.extra),String(o.total),o.lack+' copies',usd(o.total*16),o.large.percent,o.order?'Press 600':'Refund all'])
  ],0,201,[191,165,204,232,192,296],[61,97,97],(r,c)=>({
    fill:band&&r===2?lemon:ink,color:band&&r===2?ink:c===5&&r?lemon:paper,size:r===0?15:c===2?25:29,
    bold:!r||c===5||c===1,align:c?'right':'left',left:c===0?50:10,right:c===5?50:10,
  }));
  type(s,'Panel heading','At 402, pay the plant $0',box(50,492,602,62),23,paper);
  type(s,'Refund decision','We’re 18 short of 420. Release the slot.\nThe rejected quote for 600 would leave\n$1,392 after a $5,040 bill.',
    box(50,558,595,137),18.5,paper,false);
  type(s,'Panel heading','At 422, pay the plant $5,040',box(667,492,585,62),23,paper);
  type(s,'Order decision','We clear 420 by two copies. Press 600.\nWe’d have $1,712 after the plant bill\nand 178 copies left to sell.',
    box(668,558,560,137),18.5,paper,false);
  shopNote(s);
}else if(variant==='--centre'){
  const shop = comparison('Shop inquiry',paper,{
    Title:[box(46,16,1188,93),face(44,paper,true,'center')],
    Subtitle:[box(50,110,1180,54),face(19,paper,false,'center')],
  });
  const s=shop(ink,{
    Title:'What if the shop pays?',
    Subtitle:'No order yet. We must fill every order and have at least 70% of the run paid for',
  });
  const [few,all]=scenarios;
  table(s,'Two paid orders tested against the minimum for 600 copies',[
    ['If the shop buys 60','Minimum for 600','If the shop buys 80'],
    [String(few.total),String(floor(big)),String(all.total)],
    ['18 below','paid copies','2 above'],
    [few.lack+' copies short','If we press 400',all.lack+' copies short'],
    [few.large.percent,'Paid share of 600',all.large.percent],
    [usd(few.total*16),'Net at $16 per copy',usd(all.total*16)],
    [usd(few.large.cash)+' left','If we pay $5,040',usd(all.large.cash)+' left'],
    ['Refund all','Decision','Press 600'],
    ['Release the slot. Pay $0.','Plant order','Pay $5,040. Keep 178.'],
  ],23,178,[409,416,409],[43,129,48,51,47,47,47,73,50],(r,c)=>({
    fill:ink,color:(r===1&&c===1)||(r===7&&c!==1)?lemon:paper,
    size:r===1?82:r===7&&c!==1?35:r===0?21:r===8?17.5:19.5,
    bold:r===0||r===1||r===7||(c!==1&&r===2),align:'center',
  }));
  shopNote(s);
}else if(variant==='--left'){
  const shop = comparison('Shop inquiry',paper,{
    Title:[box(46,17,1188,92),face(43,paper)],
    Subtitle:[box(50,113,1180,56),face(19,paper,false)],
  });
  const s=shop(ink,{
    Title:'What if the shop pays?',
    Subtitle:'It hasn’t ordered yet. We must fill every order and have at least 70% of a run paid for',
  });
  const [few,all]=scenarios;
  table(s,'Outcomes if the shop places a paid order',[
    ['Paid copies from the shop','60 more','80 more'],
    ['Total paid copies',String(few.total),String(all.total)],
    ['Can 400 fill the orders?',few.lack+' copies short',all.lack+' copies short'],
    ['Share paid on a run of 600',few.large.percent,all.large.percent],
    ['Minimum for 600','18 below 420','2 above 420'],
    ['Net funds at $16 per copy',usd(few.total*16),usd(all.total*16)],
    ['If we paid the $5,040 bill',usd(few.large.cash)+' left',usd(all.large.cash)+' left'],
    ['Decision','Release and refund all','Press 600 copies'],
    ['Pay the plant','$0',usd(big.invoice)],
  ],50,180,[426,400,354],[46,98,48,48,46,48,46,70,50],(r,c)=>({
    fill:ink,color:c&&[1,7].includes(r)?lemon:paper,size:r===1&&c?57:r===7&&c?24:19.5,
    bold:r===0||r===1||r>=7,align:c?'right':'left',
  }));
  shopNote(s);
}else{
  const shop = comparison('Shop inquiry',paper,{
    Title:[box(46,16,1188,93),face(44,paper,true,'center')],
    Subtitle:[box(50,110,1180,54),face(19,paper,false,'center')],
  });
  const s=shop(ink,{
    Title:'The shop hasn’t ordered yet',
    Subtitle:'We must fill every order. At least 70% of the run must be paid for',
  });
  const [few,all]=scenarios;
  table(s,'Two paid orders tested against the minimum for 600 copies',[
    ['If the shop buys 60','Minimum for 600','If the shop buys 80'],
    [String(few.total),String(floor(big)),String(all.total)],
    ['18 below 420','paid copies','2 above 420'],
    ['400 leaves '+few.lack+' unfilled','Can 400 fill them all?','400 leaves '+all.lack+' unfilled'],
    [few.large.percent,'Paid share of 600',all.large.percent],
    [usd(few.total*16),'Net at $16 per copy',usd(all.total*16)],
    [usd(few.large.cash)+' if we pressed 600','After a $5,040 bill',usd(all.large.cash)+' left on 600'],
    ['Refund all','Decision','Press 600'],
    ['Cancel the slot. Pay $0.','Production','Pay $5,040. Keep 178 copies.'],
  ],23,178,[409,416,409],[42,121,49,47,44,45,47,72,46],(r,c)=>({
    fill:ink,color:(r===1&&c===1)||(r===7&&c!==1)?lemon:paper,
    size:r===1?82:r===7&&c!==1?35:r===0?21:r===8?16.5:r===6?18:19.5,
    bold:r===0||r===1||r===7||(c!==1&&r===2),align:'center',
  }));
  shopNote(s);
}
function shopNote(s){
  notes(s,[],[production,daily,'Assume only the specified extra copies come in as paid orders. With 402 paid, $6,432 less $5,040 would leave $1,392, but 402 is 18 below 420. With 422 paid, $6,752 less $5,040 would leave $1,712. Test the ratio before rounding.']);
}

const p=await save(5,{tables:[2,4,5],charts:[3],chartSources:{'ppt/slides/charts/chart1.xml':daily}});
execFileSync('python3',['tools/check_chart_data.py',p],{stdio:'inherit'});
