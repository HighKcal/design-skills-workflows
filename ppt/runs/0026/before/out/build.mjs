import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const [dest, brief, resources] = process.argv.slice(2);
assert.ok(dest && brief && resources);
const {createDeck, finish, box, quiet} = await import(path.resolve('tools/engine.mjs'));
const [art, records] = await Promise.all([
  fs.readFile(path.join(brief, 'cape.png')),
  fs.readFile(path.join(brief, 'request.md'), 'utf8')
]);
const deck = createDeck('Noto Serif Display');
const {style, text, notes, layout} = deck;
const paper = '#F6F0E4', ink = '#21180F', garnet = '#4A0D0E', copper = '#9B3115';
const dark = '#100D0C', gold = '#F9C58B', white = '#FFF6E6';
const italic = {italic: true};
const fmt = n => n.toLocaleString('en-US');
const [cap, tests, photo] = [5000, 600, 300];
const runs = [...records.matchAll(/^\| (\w+) \| (\d+) \| (\d+) \| (\d+) \| ([0-9,]+) \|/gm)]
  .map(([,name,d,h,l,v]) => {
    const visits = Number(v.replaceAll(',', '')), cost = d*h*l, total = cost+tests+photo;
    return {name, d,h,l,visits,cost,total, margin:cap-total, ceiling:cap-tests-cost};
  }).sort((a,b) => b.visits-a.visits);
assert.deepEqual(runs.map(r=>[r.name,r.total,r.ceiling]), [
  ['Prima',5016,284],['Matinee',4950,350],['Encore',4740,560]
]);
const [a,b,c] = runs;
const choose = n => runs.find(r=>r.ceiling>=n)?.name ?? 'No public run';
assert.deepEqual([0,284,285,300,350,351,560,561,4400,4401].map(choose),
  ['Prima','Prima','Matinee','Matinee','Matinee','Encore','Encore','No public run','No public run','No public run']);

function page(name, background, heading, frame, pt, color, options={}, sub) {
  const roles = {Title:[box(...frame), style(pt,color,options)]};
  const values = {Title:heading};
  if (sub) {
    roles.Subtitle=[box(...sub.frame),style(sub.pt,sub.color,sub.options??{})];
    values.Subtitle=sub.value;
  }
  for (const v of Object.values(values)) assert(!v.endsWith('.'));
  return layout(name, roles)(background,values);
}
function image(slide, alt, rect, origin=[0,0,1024]) {
  const [x,y,w] = origin, h=w*rect[3]/rect[2];
  assert(x>=0&&y>=0&&x+w<=1024&&y+h<=1536);
  // Keep the original studio view behind every picture frame. No image pixels change.
  const crop = {left:x/1024,top:y/1536,right:1-(x+w)/1024,bottom:1-(y+h)/1536};
  return slide.images.add({blob:art,contentType:'image/png',alt,position:box(...rect),crop});
}
function copy(slide,name,words,frame,pt,color,options={}) {
  return text(slide,name,words,box(...frame),style(pt,color,options));
}
function table(slide,values,x,y,widths,heights,palette) {
  const rows=heights.length, columns=widths.length;
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const t=slide.tables.add({rows,columns,values,columnWidths:widths,
    ...box(x,y,sum(widths),sum(heights))});
  t.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false,
    lastColumn:false,totalRow:false};
  for(let i=0;i<rows;i++) {
    t.rows[i].height=heights[i];
    for(let j=0;j<columns;j++) {
      const cell=t.getCell(i,j);
      const {bg,fg,pt,align,italics=false,bold=false,rule}=palette(i,j);
      cell.fill=bg;
      cell.anchor='center';
      cell.margins={left:j===0?0:6,right:j===columns-1?0:6,top:0,bottom:0};
      cell.text.style=style(pt,fg,{italic:italics,bold,alignment:align,verticalAlignment:'middle'});
      const edge={style:'solid',width:1,fill:rule};
      cell.borders={left:quiet,right:quiet,top:i?edge:quiet,bottom:i===rows-1?quiet:edge};
    }
  }
  return t;
}
const object = 'Object file. Sole, 1962, black silk opera cape. The archive supplied cape.png, an AI studio view for this fictional commission.';
const allocation = 'Registrar’s sheet. The 5,000 lux hours cover installation tests (600), one portrait session (provisionally 300) and one complete public run.';
const desk = 'Programme desk. Full schedules, light levels and visit forecasts for Prima, Matinee and Encore.';
{
  const s=page('Frontispiece',garnet,'Sole',[56,116,547,314],193,white,italic,
    {frame:[82,417,509,79],pt:28,color:gold,value:'A season in the light'});
  image(s,'The edge of the embroidered sun and fine gold rays on black silk, detail.',[624,0,656,720],[57,267,476]);
  copy(s,'Archive','THEATRE ARCHIVE',[82,60,490,38],14,white);
  copy(s,'Commission','A fictional commission',[82,622,490,45],15,white,italic);
  notes(s,[],[object]);
}
{
  const s=page('The full cape',paper,'Hold Matinee',[550,121,698,134],63,garnet,italic);
  image(s,'Sole in full, from the black collar to the red lining at the hem. The embroidered sun spans the back.',[58,42,424,636]);
  copy(s,'Provisional booking',
    'With '+fmt(photo)+' lux hours for portraits, the '+b.d+'-day Matinee\nrun leaves '+b.margin+' of the '+fmt(cap)+' lux hours unused.',
    [558,286,686,94],19,ink);
  copy(s,'Attendance comparison',
    'Matinee has the highest forecast of the runs that fit.\nWe expect '+fmt(b.visits)+' visits, '+fmt(b.visits-c.visits)+' more than for Encore.',
    [558,389,686,95],19,ink);
  copy(s,'Decision point','Use the final page when the portrait team confirms its booking.',
    [558,504,667,88],16,copper,italic);
  copy(s,'Object caption','Sole, 1962. Black silk opera cape with an embroidered sun.',[558,631,656,48],14,ink,italic);
  notes(s,[],[allocation,desk,'Matinee uses '+fmt(b.cost)+' lux hours. The exhibition total is '+fmt(b.total)+' lux hours, leaving '+b.margin+'.',object]);
}
{
  const s=page('Embroidery',dark,fmt(-a.margin)+' lux hours over',[57,544,594,103],49,gold,italic);
  image(s,'A close view of the embroidered sun. Orange stitches turn red in the folds, and gold rays continue into the black silk.',
    [0,0,1280,448],[156,748,704]);
  copy(s,'Prima at the limit',
    'Prima leads with '+fmt(a.visits)+' forecast visits but brings\nthe total to '+fmt(a.total)+' lux hours. It fits exactly if the\nportrait booking falls from '+photo+' to '+a.ceiling+' lux hours.',
    [675,541,567,150],18,white);
  notes(s,[],[allocation,desk,'At the current booking, Prima needs '+fmt(a.total)+' lux hours. The highest portrait booking that allows Prima is 5,000 − 600 − '+fmt(a.cost)+' = '+a.ceiling+' lux hours.',object]);
}
{
  const s=page('Programme ledger',paper,'Matinee and Encore each fit the limit',[57,32,1173,85],39,garnet,italic,
   {value:'Each total includes 600 lux hours for installation tests and the current 300 for portraits',frame:[62,122,1160,54],pt:18,color:ink});
  const values=[['Full run','Forecast visits','Days × lit hours/day × lux','Run cost','Total','Against 5,000'],
    ...runs.map(r=>[r.name,fmt(r.visits),r.d+' × '+r.h+' × '+r.l,fmt(r.cost),fmt(r.total),
      r.margin<0?fmt(-r.margin)+' over':fmt(r.margin)+' left'])];
  table(s,values,62,204,[154,174,281,155,166,226],[60,76,76,76],(i,j)=>({
    bg:paper,fg:i===2?copper:ink,pt:i?18:14.5,align:j?'right':'left',
    italics:!i||j===0,bold:i===2,rule:'#BFAE97'
  }));
  copy(s,'Units','Run costs, totals and differences are in lux hours.',[62,510,1130,45],15,ink,italic);
  image(s,'Detail below the sun. Threads of gold run down the folds of black silk.',[0,578,1280,142],[156,994.4,704]);
  notes(s,[],[allocation,desk,...runs.map(r=>r.name+'. '+r.d+' days × '+r.h+' lit hours per day × '+r.l+' lux = '+fmt(r.cost)+' lux hours. With tests and portraits, the total is '+fmt(r.total)+'.'),object]);
}
{
  const s=page('Booking guide',garnet,'When the portrait team calls',[59,38,785,92],36,white,italic);
  image(s,'The hem of Sole, with angled gold rays and a glimpse of red lining, detail.',[869,0,411,720],[641,876,375]);
  copy(s,'Replace the provisional reservation',
    'For Sole, replace the provisional 300 lux hours with the\nfull confirmed booking. Use whole lux hours.',
    [64,148,770,89],18,white);
  const values=[['Portrait booking (lux hours)','Public run to hold'],
    ...runs.map((r,i)=>[(i?runs[i-1].ceiling+1:0)+'–'+r.ceiling,r.name]),
    [(c.ceiling+1)+' or more','No public run']];
  table(s,values,64,267,[366,361],[49,64,64,64,64],(i,j)=>({
    bg:garnet,fg:i&&j===1?gold:white,pt:!i?16:21,align:j===1?'right':'left',
    italics:!i||j===1,rule:'#97594C'
  }));
  copy(s,'Selection rule',
    'Tests used 600 of the 5,000 lux hours. Of the full runs that fit\nafter portraits, hold the one with the most forecast visits.',
    [64,606,783,91],16,white);
  notes(s,[],[allocation,desk,'The registrar makes the final call on the public run. Do not shorten, dim or combine runs. A booking above 4,400 lux hours exceeds the allocation with tests alone.',
   'For each run, subtract its cost and 600 from 5,000. Compare the full portrait booking to each ceiling in descending order of forecast visits. Equality qualifies.',object]);
}
await finish(deck,dest,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[4,5],requiredNativeChartOwnerSlides:[]});
