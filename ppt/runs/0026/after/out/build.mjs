import fs from 'node:fs/promises';
import path from 'node:path';
const [destination, records, resources] = process.argv.slice(2);
if (!destination || !records || !resources) throw new Error('Expected output and both input directories.');
const {createDeck, finish, box, quiet} = await import(path.resolve('tools/engine.mjs'));
const source = await fs.readFile(path.join(records, 'request.md'), 'utf8');
const photo = await fs.readFile(path.join(records, 'cape.png'));
const limit = 5000, tests = 600, booking = 300;
const n = x => x.toLocaleString('en-US');
const runs = [...source.matchAll(/^\| (\w+) \| (\d+) \| (\d+) \| (\d+) \| ([\d,]+) \|$/gm)]
  .map(([,name,days,hours,lux,forecast]) => {
    const visits = Number(forecast.replaceAll(',',''));
    const run = days * hours * lux;
    const total = tests + booking + run;
    return { name, visits, days, hours, lux, run, total, margin: limit - total, maximum: limit - tests - run };
  }).sort((a,b) => b.visits - a.visits);
const [prima, matinee, encore] = runs;
if (runs.map(x=>x.name).join() !== 'Prima,Matinee,Encore' || runs.map(x=>x.maximum).join() !== '284,350,560' ||
    runs.map(x=>x.visits).join() !== '2460,2150,1820' ||
    ![n(limit),n(tests),n(booking)].every(v=>source.includes(v+' lux hours')))
  throw new Error('Review the programme, forecasts and allocation before setting the text.');
const typeface = 'Liberation Serif';
const deck = createDeck(typeface);
const {layout,notes,style,text} = deck;
const ivory='#F8F2E5', ink='#191514', glaze='#9A361B', midnight='#100F0F', silk='#FFF4DF', gold='#FFBA65';
const center={alignment:'center'}, end={alignment:'right'}, it={italic:true};
const f=(s,name,v,x,y,w,h,p,c=ink,o={})=>text(s,name,v,box(x,y,w,h),style(p,c,o));
const slot=(x,y,w,h,p,c=ink,o={},kind)=>[box(x,y,w,h),style(p,c,o),kind];
function cloth(s,pos,x,y,width,alt) {
  // Keep the complete RGBA original behind a native, proportionate crop window.
  const height=width*pos.height/pos.width;
  const crop={left:x/1024, top:y/1536, right:1-(x+width)/1024, bottom:1-(y+height)/1536};
  if (Object.values(crop).some(v=>v<0||v>=1)) throw Error('Picture crop outside the supplied view.');
  const picture=s.images.add({blob:photo,contentType:'image/png',position:pos,crop,alt});
  picture.crop=crop;
  picture.lockAspectRatio=true;
}
const visual='Object file, Sole (1962). The supplied cape.png is an AI studio view for this fictional commission.';
const sheet='Registrar’s sheet, exhibition allocation and booking rule. The 5,000 lux hours cover tests, the portrait and one public run. This is a booking exercise only.';
const desk='Programme desk, full schedules and visit forecasts for Prima, Matinee and Encore.';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function register(s,name,x,y,widths,heights,values,{body,header,emphasis,alignment,italics=[]}){
  const table=s.tables.add({rows:heights.length, columns:widths.length,left:x,top:y,width:sum(widths),
    height:sum(heights),columnWidths:widths,values});
  table.name=name;
  table.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false,lastColumn:false,totalRow:false};
  const line=(colour,px)=>({style:'solid',width:px,fill:colour});
  for (const [r,height] of heights.entries()) {
    table.rows[r].height=height;
    for (const c of widths.keys()) {
      const cell=table.getCell(r,c);
      cell.fill=ivory;
      cell.margins={left:c===0?0:8,right:c===widths.length-1?0:8,top:0,bottom:0};
      cell.anchor='center';
      cell.text.style={typeface,fontSize:(r?body:header)+'pt',color:r===emphasis?glaze:ink,
        bold:r===emphasis,italic:r?italics.includes(c):true,alignment:alignment[c],verticalAlignment:'middle'};
      const rowLine=line('#BDAF96',0.85);
      cell.borders={top:r===0?quiet:r===1?line(ink,1.1):rowLine,
        bottom:r===0?line(ink,1.1):r===heights.length-1?quiet:rowLine,left:quiet,right:quiet};
    }
  }
}
{
  const cover=layout('Frontispiece',{
    Title:slot(584,104,644,337,224),
    Subtitle:slot(602,434,610,77,40,glaze,it),
  });
  const s=cover(ivory,{Title:'Sole',Subtitle:'A season in the light'});
  cloth(s,box(58,30,440,660),0,0,1024,
    'The full back of Sole, a black silk opera cape with a single embroidered sun. Gold rays descend to the hem.');
  f(s,'Archive','THEATRE ARCHIVE',604,58,290,32,14);
  f(s,'Disclosure','A fictional commission',921,56,293,34,15,ink,{...end,...it});
  f(s,'Object label','Black silk opera cape, 1962',604,605,600,40,21);
  f(s,'Object detail','A single embroidered sun spans the back.',604,646,614,41,17,ink,it);
  notes(s,[],[visual]);
}
{
  const hold=layout('Provisional hold',{Title:slot(666,51,590,110,61,silk)});
  const s=hold(midnight,{Title:'Hold Matinee'});
  cloth(s,box(0,0,592,720),409,310,410,
    'A detail of the sun. The embroidery changes from bright orange to deep red as the silk folds into shadow.');
  f(s,'Booking','The portrait team has provisionally booked 300 lux hours. Matinee and Encore both fit. Matinee’s forecast is 330 visits higher.',671,185,526,123,21,silk);
  f(s,'Visits',n(matinee.visits),670,300,550,176,105,gold,it);
  f(s,'Forecast period','forecast visits over 18 days',673,470,539,59,25,silk,it);
  f(s,'Allowance','Including tests and the portrait, Matinee uses 4,950 of 5,000 lux hours. That leaves 50 to spare. Prima would exceed the limit by 16.',671,566,547,133,19,silk);
  notes(s,[],[sheet,desk,
    'Matinee uses 18 × 5 × 45 = 4,050 lux hours. The tests used 600 and the provisional portrait booking adds 300. The total is 4,950. Encore also fits, with 330 fewer forecast visits.',visual]);
}
{
  const split=layout('At the threshold',{
    Title:slot(12,67,498,80,35,silk,center),
    'Panel heading':slot(770,67,498,80,35,silk,center,'body')
  });
  const s=split(midnight,{Title:'Prima fits exactly','Panel heading':'Matinee takes over'});
  cloth(s,box(520,0,240,720),386,45,124,
    'Gold rays cross the folds of black silk and meet the edge of the embroidered sun.');
  for (let i=0;i<2;i++) {
    const x=i*758+14;
    f(s,'Portrait booking '+(i+1),n(prima.maximum+i),x,136,495,232,149,gold,{...it,...center});
    f(s,'Portrait units '+(i+1),'lux hours for the portrait',x,372,495,60,21,silk,{...it,...center});
  }
  f(s,'Prima','Cutting the booking by 16 lux hours brings Prima’s total to exactly 5,000. Prima leads with 2,460 forecast visits.',54,500,412,169,19,silk,center);
  f(s,'Matinee','Prima would need 5,001 lux hours. With 2,150 forecast visits, Matinee leads the two runs that fit.',814,500,412,169,19,silk,center);
  notes(s,[],[sheet,desk,'The portrait booking replaces 300. Prima needs 4,116 lux hours. Adding 600 for tests leaves exactly 284 for the portrait. At 285, Matinee uses 4,935 in total and Encore uses 4,725.',visual]);
}
const ledger=layout('Registrar’s pages',{
  Title:slot(62,40,839,90,46),
  Subtitle:slot(66,137,797,87,19)
});
{
  const s=ledger(ivory,{Title:'How the three runs compare',
    Subtitle:'The 5,000 lux hours cover 600 for installation tests, 300 for the portrait and 4,100 for the public run'});
  const rows=runs.map(r=>[r.name,n(r.visits),[r.days,r.hours,r.lux].join(' × '),n(r.run),n(r.total),
    n(Math.abs(r.margin))+(r.margin<0?' over':' left')]);
  register(s,'Current booking calculations',66,235,[148,175,282,175,191,178],[57,76,76,76],
    [['Full run','Forecast visits','Days × lit hours/day × lux','Run lux hours','Total lux hours','Against limit'],...rows],
    {body:21,header:16.5,emphasis:2,alignment:['left','right','right','right','right','right']});
  cloth(s,box(0,547,1280,173),117,992,782,
    'A lower detail of Sole. Fine gold lines cross the dark pleats beneath the sun.');
  notes(s,[],[sheet,desk,'Lit hours per day exclude the gaps between sessions. Multiply days by daily lit hours and lux. Add 600 for tests and 300 for the portrait to get each total. Subtract the total from 5,000 to find the allowance left or the excess.',visual]);
}
{
  const s=ledger(ivory,{Title:'Sole’s public run',
    Subtitle:'When the portrait team confirms, replace the provisional 300 with the full booking in whole lux hours. Both ends of each range count'});
  cloth(s,box(898,0,382,720),91,538,438,
    'A detail of the sun’s lower edge and the long rays of gold that follow the pleats.');
  const rows=runs.map((r,i)=>[(i?runs[i-1].maximum+1:0)+'–'+r.maximum,r.name,n(r.visits)]);
  register(s,'Portrait booking and final hold',66,257,[303,260,201],[47,63,63,63,63],
    [['Portrait booking (lux hours)','Run to hold','Forecast visits'],...rows,[n(encore.maximum+1)+' or more','No public run','—']],
    {body:23,header:16.5,alignment:['left','left','right'],italics:[1]});
  f(s,'Decision rule','The registrar can hold one full run at its scheduled light level. Choose the run with the most forecast visits that fits within 5,000 lux hours, including the portrait and 600 for tests.',66,583,781,118,18);
  notes(s,[],[sheet,desk,'Each maximum equals 5,000 minus 600 minus the full run. Read the thresholds in descending order of forecast visits. Only one complete run may be held. At 561 lux hours or more, even Encore exceeds the allocation.',visual]);
}
await finish(deck,destination,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[4,5],requiredNativeChartOwnerSlides:[]});
