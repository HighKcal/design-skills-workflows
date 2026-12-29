import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { box, photographicDeck } from './photographs.mjs';
import { quiet } from '../tools/engine.mjs';

const dest = process.argv[2];
const family = 'Instrument Serif';
const { layout, notes, style, text, photo, save } = await photographicDeck(family, dest);
const brief = 'runs/0026/frozen/brief';
const silk = { w:1024, h:1536, contentType:'image/png', blob:await fs.readFile(brief + '/cape.png') };
const cream = '#F9F1DF', black = '#100E0D', gold = '#FFBE73', oxblood = '#470D0B', red = '#922A14';
const center = {alignment:'center'}, right = {alignment:'right'}, italic = {italic:true};
const slot = (x,y,w,h,size,ink=black,extra={},kind) => [box(x,y,w,h), style(size,ink,extra), kind];
const put = (s,name,value,x,y,w,h,size,ink=black,extra={}) =>
  text(s,name,value,box(x,y,w,h),style(size,ink,extra));
const cloth = (s,name,alt,frame,crop) => photo(s,silk,name,alt,frame,crop);
const object = 'Sole, 1962. Object file and supplied cape.png. The image is an AI studio view of a fictional black silk opera cape.';
const light = 'Registrar’s sheet. The 5,000 lux hours include 600 already used for tests, the full portrait booking and one public run. This fictional allocation is for scheduling only.';
const schedule = 'Programme desk. Each forecast is for a complete public run at its scheduled hours and light level.';

const record = await fs.readFile(brief + '/request.md', 'utf8');
const cap=5000, tests=600, booking=300;
const print = n => n.toLocaleString('en-US');
const runs = Array.from(record.matchAll(/^\| (\w+) \| (\d+) \| (\d+) \| (\d+) \| ([\d,]+) \|$/gm),
  ([,name,d,h,l,v]) => {
    const run=d*h*l, total=run+tests+booking;
    return {name,days:+d,hours:+h,lux:+l,visits:+v.replaceAll(',',''),run,total,
      left:cap-total, max:cap-tests-run};
  }).sort((a,b) => b.visits-a.visits);
assert([tests,booking,cap].every(n=>record.includes(print(n)+' lux hours')));
assert.deepEqual(runs.map(r=>[r.name,r.visits,r.total,r.max]),
  [['Prima',2460,5016,284],['Matinee',2150,4950,350],['Encore',1820,4740,560]]);
const [first, ,last] = runs;
const note = 'Each run costs its number of days times daily lit hours times lux. Reserve the complete run with the highest forecast visits that fits.';

const sum = a => a.reduce((x,y)=>x+y,0);
function ledger(s,name,x,y,widths,heights,values,options={}) {
  const {bg=cream, ink=black, rule='#CDBDA6', focus, label=19, body=23, item=0} = options;
  const table=s.tables.add({rows:heights.length, columns:widths.length, left:x, top:y, width:sum(widths),
    height:sum(heights),columnWidths:widths,values});
  table.name=name;
  table.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false,lastColumn:false,totalRow:false};
  const line=(c,w)=>({style:'solid',width:w,fill:c});
  for (const [r,h] of heights.entries()) {
    table.rows[r].height=h;
    for (const c of widths.keys()) {
      const cell=table.getCell(r,c);
      cell.fill=r===focus ? oxblood : bg;
      cell.margins={left:c===0&&focus?14:5,right:c===widths.length-1&&focus?14:5,top:0,bottom:0};
      cell.anchor='center';
      cell.text.style={typeface:family,fontSize:(r===0?label:body)+'pt',color:r===focus?cream:ink,
        italic:r===0 ? focus===undefined : c===item,alignment:c===0?'left':'right',verticalAlignment:'middle'};
      cell.borders={
        top:r===0?quiet:r===1?line(ink,1.1):line(rule,0.75),
        bottom:r===heights.length-1?quiet:r===0?line(ink,1.1):line(rule,0.75),left:quiet,right:quiet};
    }
  }
  return table;
}

{
  const playbill = layout('First light',{
    Title:slot(75,36,313,67,28,cream,italic),
    Subtitle:slot(731,36,474,67,28,gold,{...italic,...right})
  });
  const s = playbill(black,{Title:'Sole, 1962',Subtitle:'A season in the light'});
  // The central sun serves as the O. The complete name remains editable in Title.
  cloth(s,'First light','The embroidered sun forms the O between S and LE. The black cape falls beyond the page.',
    box(214,0,626,720),[0,43,1024]);
  put(s,'First letter','S',30,37,270,624,398,cream,center);
  put(s,'Final letters','LE',715,37,535,624,398,cream,center);
  notes(s,[],[object]);
}

{
  const decision = layout('The public run',{
    Title:slot(565,76,674,144,80,oxblood,italic),
    Subtitle:slot(570,230,641,120,27)
  });
  const s = decision(cream,{
    Title:'Reserve Matinee',
    Subtitle:'With 300 lux hours for the portrait and 600 for tests, Matinee brings the total to 4,950 of 5,000 lux hours'
  });
  s.placeholders.items.find(item=>item.name==='Subtitle').text.get('4,950 of 5,000 lux hours').color=red;
  cloth(s,'Back view','The full silhouette of the black silk opera cape. Gold rays run from the sun on the back to the hem.',
    box(57,28,440,660),[0,0,1024]);
  put(s,'Recommendation','That leaves 50 lux hours. We expect 2,150 visits over 18 days, 330 more than Encore.',570,364,627,120,23);
  put(s,'Alternative','Prima leads with 2,460 forecast visits. It would put us 16 lux hours over the limit.',570,489,631,102,23);
  put(s,'Object label','Sole, 1962. Black silk opera cape',570,635,364,48,18,red,italic);
  put(s,'Commission','A fictional commission',948,635,259,48,18,red,{...right,...italic});
  notes(s,[],[object,light,schedule,note,'Subtract the 600 already used for tests and the provisional 300 for the portrait from 5,000. Matinee uses 4,050 lux hours. Encore fits with 1,820 forecast visits.']);
}

{
  const comparison = layout('A different portrait booking',{
    Title:slot(63,14,1154,79,42,cream,center),
    Subtitle:slot(55,98,1170,53,24,cream,{...italic,...center})
  });
  const s = comparison(black,{Title:'If the portrait booking changes',
    Subtitle:'Cutting the current 300 lux hours by 16 would let Prima open'});
  cloth(s,'The bookings','A fan of gold threads hangs from the collar between the two portrait bookings. The sun rises from the foot of the page.',
    box(222,164,897,556),[0,0,1024]);
  for (let i=0;i<2;i++) {
    const x = 9+852*i;
    const amount=put(s,'Portrait booking '+(i+1),String(first.max+i)+'\nlux hours for the portrait',x,132,410,288,152,gold,center);
    amount.text.get('lux hours for the portrait').fontSize=24*96/72;
    put(s,'Programme '+(i+1),'Reserve '+runs[i].name,x,533,410,88,38,cream,{...italic,...center});
    put(s,'Forecast '+(i+1),print(runs[i].visits)+' forecast visits',x,618,410,64,24,cream,center);
    put(s,'Prima calculation '+(i+1),i ? 'With Prima we reach\n5,001 lux hours, one over.' : 'With Prima we reach\nexactly 5,000 lux hours.',x+48,436,314,96,21,cream,center);
  }
  notes(s,[],[light,schedule,object,note,'At the lower booking, 600 + 284 + 4,116 = 5,000. At 285, only Matinee and Encore fit. Matinee has the higher forecast.']);
}

{
  const totals = layout('Light account',{
    Title:slot(62,241,1158,92,44,oxblood),
    Subtitle:slot(64,331,1152,56,22)
  });
  const s = totals(cream,{Title:'Matinee leaves 50 lux hours to spare',
    Subtitle:'Of 5,000 lux hours, 600 went to tests and 300 are for the portrait. That leaves 4,100 for a full run'});
  cloth(s,'Downstage','A close view of the lower edge of the sun. Individual stitches flash red and orange against the pleated silk.',
    box(0,0,1280,216),[203,816,488]);
  const rows=runs.map(r=>[r.name,print(r.visits),[r.days,r.hours,r.lux].join(' × '),print(r.run),print(r.total),
    Math.abs(r.left)+(r.left<0?' over':' left')]);
  ledger(s,'Totals with the provisional portrait booking',64,388,[143,158,289,171,184,207],[56,74,75,74],
    [['Full run','Forecast visits','Days × lit hours/day × lux','Run (lux hours)','Total (lux hours)','Balance (lux hours)'],...rows],
    {focus:2,body:27,label:19});
  notes(s,[],[light,schedule,object,note,'Add 900 lux hours to the public run and subtract that total from 5,000 for the balance.']);
}

{
  const call = layout('On confirmation',{
    Title:slot(63,42,775,98,46,gold,italic),
    Subtitle:slot(64,138,745,96,23,cream)
  });
  const s = call(black,{Title:'When the portrait team calls',
    Subtitle:'For Sole, replace the provisional 300 with the full portrait booking in whole lux hours. Include both ends of each range'});
  cloth(s,'A turn','The folded hem lifts to reveal the red lining of Sole. Gold threads follow the folds down.',
    box(827,0,453,720),[620,924,372]);
  const rows=runs.map((r,i)=>[(i?runs[i-1].max+1:0)+'–'+r.max,r.name,print(r.visits)]);
  ledger(s,'The registrar’s final decision',64,238,[226,285,216],[56,65,65,65,65],
    [['Portrait (lux hours)','Public run to reserve','Forecast visits'],...rows,[last.max+1+' or more','No public run','—']],
    {bg:black,ink:cream,rule:'#57514D',body:25,item:1});
  put(s,'Decision rule','The 5,000 lux hours cover tests (600), the portrait and one public run. Of the full runs that fit, the registrar reserves the one with the most forecast visits.',64,602,727,107,18.5,cream);
  notes(s,[],[object,light,schedule,note,'Read both ends of each interval as inclusive. Subtract the tests and the run from 5,000 for each maximum. At 561 lux hours, even Encore would take the total over the limit.']);
}

await save(5,{tables:[4,5]});
