import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const [destination,records,resources] = process.argv.slice(2);
if (!destination || !records || !resources) throw new Error('Supply an output folder and both input folders.');
const {createDeck,finish,box,quiet}=await import(path.resolve('tools/engine.mjs'));
const family='Noto Serif Display';
const deck=createDeck(family);
const {presentation,layout,style,text,notes}=deck;
const velvet='#080706', ivory='#FFF2DB', gold='#FFCA7A';
const paper='#F9F1E4', ink='#231915', russet='#9D3512', mid='#5E4133';
const file=await fs.readFile(path.resolve(records,'request.md'),'utf8');
const blob=await fs.readFile(path.resolve(records,'cape.png'));
const [W,H]=[blob.readUInt32BE(16),blob.readUInt32BE(20)];
assert.deepEqual([W,H],[1024,1536]);
const number=v=>Number(v.replaceAll(',',''));
const n=v=>v.toLocaleString('en-US');
function measure(pattern){
  const m=file.match(pattern);
  assert(m,'Missing allocation or booking');
  return number(m[1]);
}
const limit=measure(/at most \*\*([\d,]+) lux hours/);
const tests=measure(/already used \*\*([\d,]+) lux hours/);
const portraits=measure(/provisionally reserved ([\d,]+) lux hours/);
const available=limit-tests-portraits;
const runs=[...file.matchAll(/^\| (\w+) \| (\d+) \| (\d+) \| (\d+) \| ([\d,]+) \|$/gm)].map(
  ([,name,d,h,x,f])=>{
    const [days,hours,lux,visits]=[d,h,x,f].map(number);
    const run=days*hours*lux;
    const total=tests+portraits+run;
    return {name,days,hours,lux,visits,run,total,margin:limit-total,cap:limit-tests-run};
  }).sort((a,b)=>b.visits-a.visits);
const [first,choice,last]=runs;
const fit=p=>runs.find(item=>item.cap>=p);
assert.equal(fit(portraits).name,'Matinee');
const low=i=>i===0?0:runs[i-1].cap+1;
const band=i=>n(low(i))+'–'+n(runs[i].cap);
runs.forEach((run,i)=>{
  assert.equal(fit(low(i)),run);
  assert.equal(fit(run.cap),run);
  assert.equal(fit(run.cap+1),runs[i+1]);
});
const archive='Theatre archive, Object file. Sole, 1962. Black silk opera cape with an embroidered sun. The archive supplied the AI studio view in cape.png for this fictional commission.';
const allocation='Registrar’s sheet, exhibition allocation and booking rules. The archive counts the full portrait booking and 600 lux hours for installation tests against a 5,000 lux hour limit.';
const programmes='Programme desk, full schedules and forecast visits for Prima, Matinee and Encore.';
const sourceCalculations=runs.map(r=>r.name+' uses '+r.days+' × '+r.hours+' × '+r.lux+' = '+n(r.run)+' lux hours.').join(' ');
const headings=[];
function heading(s){
  assert(!s.endsWith('.'));
  headings.push(s);
  return s;
}
const type=(pt,colour,italic=false,alignment='left')=>style(pt,colour,{italic,alignment,wrap:'none'});
function crop(slide,frame,x,y,width,alt){
  const height=width*frame.height/frame.width;
  assert(x>=0&&y>=0&&x+width<=W&&y+height<=H);
  const crop={left:x/W,top:y/H,right:(W-x-width)/W,bottom:(H-y-height)/H};
  const picture=slide.images.add({blob,contentType:'image/png',position:frame,crop,alt});
  picture.lockAspectRatio=true;
  return picture;
}
function fullPlate(x,y,width,description){
  const slide=presentation.slides.add();
  slide.background.fill=velvet;
  // Type intentionally sits over the vacant dark side of the photograph.
  // Add the image first so editable type remains in front of it.
  crop(slide,box(0,0,1280,720),x,y,width,description);
  return slide;
}
function ledger(slide,x,y,widths,heights,values,format){
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const table=slide.tables.add({rows:values.length,columns:widths.length,left:x,top:y,
    width:sum(widths),height:sum(heights),columnWidths:widths,values});
  table.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,
    firstColumn:false,lastColumn:false,totalRow:false};
  table.borders.assign(quiet);
  values.forEach((row,i)=>{
    table.rows[i].height=heights[i];
    row.forEach((value,j)=>{
      const c=table.getCell(i,j);
      const {size,colour,align,bold=false,italic=false,fill=paper}=format(i,j);
      const emphasis={style:'solid',width:1.3,fill:'#9F7660'};
      const hair={style:'solid',width:0.75,fill:'#CAB8A8'};
      c.fill=fill;
      c.margins={top:0,bottom:0,left:9,right:9};
      c.anchor='center';
      c.text.style={typeface:family,fontSize:size+'pt',color:colour,alignment:align,
                    bold,italic,wrap:'none',verticalAlignment:'middle',autoFit:'none'};
      c.borders={top:i===0?quiet:i===1?emphasis:hair,bottom:i===0?emphasis:hair,
                 left:quiet,right:quiet};
    });
  });
  return table;
}

{
  const page=fullPlate(0,136,645,'Upper edge of the embroidered sun and fine gold rays on black silk. AI studio view, detail.');
  text(page,'Title',heading('Sole'),box(73,38,530,243),type(145,ivory,true));
  text(page,'Subtitle',heading('A season in the light'),box(78,277,440,65),type(26,gold));
  text(page,'Imprint','A fictional commission',box(78,632,315,40),type(14,ivory));
  notes(page,[],[archive]);
}
{
  const decision=layout('Object and provisional hold',{
    Title:[box(562,103,690,118),type(64,ivory,true)],
    Subtitle:[box(566,232,674,66),type(22,gold)]
  });
  const page=decision(velvet,{
    Title:heading('Hold '+choice.name),
    Subtitle:heading('With '+n(portraits)+' lux hours for the portrait session')
  });
  crop(page,box(50,16,422,633),0,0,W,'Sole, 1962. Full back view of the opera cape from the gathered collar to the flared hem. AI studio view.');
  text(page,'Forecast',
    'We expect '+n(choice.visits)+' visits over '+choice.days+' days, the most of\nany run that fits. With tests and portraits, the total\ncomes to '+n(choice.total)+' lux hours, '+n(choice.margin)+' below the limit.',
    box(566,322,663,140),type(19,ivory));
  text(page,'Confirmation',
    'Keep Matinee for bookings of '+band(1)+' lux hours.\nFor any change, check the guide on page 5.',
    box(566,494,660,110),type(18,gold,true));
  text(page,'Object caption','Sole, 1962. Black silk opera cape',box(40,666,442,40),type(14,ivory,true,'center'));
  notes(page,[],[archive,allocation,programmes,
    'At the provisional booking, Prima exceeds the limit by '+n(-first.margin)+' lux hours. Matinee forecasts '+n(choice.visits-last.visits)+' more visits than Encore.']);
}
{
  const page=fullPlate(532,496,492,'Detail of the right edge of the sun. Bright orange stitches lift across the ridges and darken along the folds. Fine rays continue onto the black silk.');
  text(page,'Title',heading('A single sun'),box(748,159,454,162),{...type(48,ivory,true,'right'),wrap:'square',verticalAlignment:'bottom'});
  text(page,'Embroidery',
    'The stitches catch the light\non each ridge of the silk. In the\nfolds, the orange deepens to red.',
    box(761,354,438,143),type(18,ivory,false,'right'));
  notes(page,[],[archive,'The detail shows the embroidery on the back of the cape. The colour description refers to this view.']);
}
{
  const comparison=layout('Programme comparison',{
    Title:[box(66,37,1160,81),type(39,ink,true)],
    Subtitle:[box(69,130,1155,72),type(18,mid)]
  });
  const page=comparison(paper,{
    Title:heading('Prima exceeds the limit by '+n(-first.margin)+' lux hours'),
    Subtitle:heading('Installation tests used '+n(tests)+' lux hours. Reserving '+n(portraits)+' for portraits leaves '+n(available)+' for the public run')
  });
  const data=[['Full run','Forecast visits','Days × lit hours per day × lux','Run cost','Total cost','Limit of '+n(limit)],
    ...runs.map(r=>[r.name,n(r.visits),r.days+' × '+r.hours+' × '+r.lux,n(r.run),n(r.total),n(Math.abs(r.margin))+(r.margin<0?' over':' left')])];
  ledger(page,60,196,[141,175,328,157,158,201],[53,73,73,73],data,(i,j)=>({
    size:i===0?15:j===0?21:19,
    colour:i===0?mid:i===2?russet:ink,
    bold:i===2,italic:!i||!j,align:!j?'left':j===2?'center':'right'}));
  text(page,'Cost definition','All costs and balances are in lux hours. Total cost includes tests, portraits and one full run.',
    box(69,491,1156,53),type(16,mid));
  crop(page,box(0,560,1280,160),130,896,740,'The lower edge of the embroidered sun, with a fringe of gold stitches and narrow rays falling towards the hem.');
  notes(page,[],[allocation,programmes,sourceCalculations,
    'Add the '+n(tests+portraits)+' lux hours for tests and portraits to each run. Subtract that total from '+n(limit)+' to find the balance.',archive]);
}
{
  const guide=layout('Registrar’s booking guide',{
    Title:[box(66,37,841,90),type(39,ink,true)],
    Subtitle:[box(69,131,835,91),type(18,mid)]
  });
  const page=guide(paper,{
    Title:heading('Sole booking guide'),
    Subtitle:heading('Replace the provisional '+n(portraits)+' lux hours with the confirmed booking.\nUse whole lux hours and include both ends of each range')
  });
  const data=[['Portrait booking (lux hours)','Public run to hold','Forecast visits'],
    ...runs.map((r,i)=>[band(i),r.name,n(r.visits)]),
    [n(last.cap+1)+' or more','No public run','—']];
  ledger(page,60,230,[314,284,209],[54,63,63,63,63],data,(i,j)=>({
    size:!i?15:j===1?20:18,
    colour:!i?mid:j===1?russet:ink,italic:!i||j===1,bold:i===4&&j===1,
    align:j===2?'right':'left'}));
  text(page,'Decision rule',
    'Tests used '+n(tests)+' of '+n(limit)+' lux hours, leaving '+n(limit-tests)+' for portraits and one\ncomplete run. Of the runs that fit, the registrar confirms the one\nwith the highest forecast for visits.',
    box(69,568,853,125),type(17,ink));
  crop(page,box(933,0,347,720),493,731,378,'Gold rays trail from the lower rim of the sun towards the cape’s red lining. Detail from the AI studio view.');
  notes(page,[],[allocation,programmes,sourceCalculations,
    'The maximum portrait booking equals '+n(limit)+' minus '+n(tests)+' minus the run cost. '+runs.map(r=>r.name+' allows up to '+n(r.cap)+' lux hours.').join(' '),
    'These limits apply only to booking this exhibition. The archive gives no conservation advice.',archive]);
}
assert.equal(headings.length,9);
await finish(deck,destination,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[4,5],requiredNativeChartOwnerSlides:[]});
