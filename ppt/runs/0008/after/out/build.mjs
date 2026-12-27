import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const [dest, source, toolkit] = process.argv.slice(2).map(p => path.resolve(p));
const {createDeck, box, quiet, finish} = await import(path.resolve('tools/engine.mjs'));
const family='Liberation Sans';
const deck=createDeck(family);
const {layout, text, style, chart, notes}=deck;
const blue='#3316CD', acid='#DEFF59', white='#FFFEF8', ink='#171337';
const read = name => fs.readFile(path.join(source,name),'utf8');
const records = async name => {
  const [fields,...rows]=(await read(name)).trim().split(/\r?\n/).map(x=>x.split(','));
  return rows.map(row=>Object.fromEntries(fields.map((key,i)=>[key,row[i]])));
};
const race=await records('checkpoints.csv');
const results=await records('final.csv');
const [gold,silver]=results;
const last=results.at(-1);
const urls=[...(await read('source.md')).matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m=>m[1]);
const ref={
  results:'Paris 2024 Athletics Results Book, men’s 100 m final, results, p. 3. '+urls[0],
  race:'Paris 2024 Athletics Results Book, men’s 100 m final, race analysis, p. 5. '+urls[1],
  photo:'World Athletics, Paris 2024 race report, photo finish readings. '+urls[2],
  torso:'World Athletics Technical Rules, 2024 edition, rules 18.2 and 19.2. '+urls[3],
  time:'World Athletics Technical Rules, 2024 edition, rules 19.21 and 19.23.1. '+urls[4],
};
const units=(value,digits)=>Number(value.replace('.','').padEnd(digits+1,'0'));
const gap=(a,b,precision)=>((units(a,precision)-units(b,precision))/10**precision).toFixed(precision);
const margin=gap(silver.photo_reading_s,gold.photo_reading_s,3);
const field=gap(last.official_s,gold.official_s,2);
const late=gap(race[8].Lyles_s,race[8].Thompson_s,2);
assert.equal(urls.length,5);
assert.deepEqual(race.map(row=>+row.distance_m),Array.from({length:10},(_,i)=>10*(i+1)));
assert.deepEqual([3,8,9].map(i=>[+race[i].Lyles_place,+race[i].Thompson_place]),[[8,1],[2,1],[1,2]]);
assert.deepEqual(results.map(r=>+r.place),[1,2,3,4,5,6,7,8]);
assert.deepEqual([margin,late,field,gold.official_s,silver.official_s],['0.005','0.01','0.12','9.79','9.79']);
for (const r of [gold,silver]) assert.equal(Math.ceil(units(r.photo_reading_s,3)/10),units(r.official_s,2));
assert(results.every(r=>Number(r.official_s)<10));

const type=(pt,color,bold=false,italic=false,alignment='left')=>
  style(pt,color,{bold,italic,alignment,wrap:'none',verticalAlignment:'middle'});
const place=(s,name,words,frame,pt,color,bold=false,italic=false,alignment='left')=>
  text(s,name,words,box(...frame),type(pt,color,bold,italic,alignment));
const titleStyle=fg=>[box(53,18,1174,104),type(54,fg,true,true)];
const cover=layout('Opening spread',{
  Title:[box(837,558,390,105),type(43,acid,true,true,'right')],
  Masthead:[box(46,18,336,168),type(92,acid,true,true),'body'],
  Event:[box(53,202,340,102),type(22,white,true),'body'],
});
const light=layout('Daylight',{Title:titleStyle(ink)});
const dark=layout('Night',{Title:titleStyle(white)});

// The two identical published times lean into the open corners of the spread.
{
  const s=cover(blue,{Title:'A dead heat?',Masthead:'Split',Event:'PARIS 2024\nMEN’S 100 M FINAL'});
  place(s,'Gold medal time',gold.official_s,[419,3,841,336],306,acid,true,true);
  place(s,'Silver medal time',silver.official_s,[37,332,833,330],306,white,true,true);
  notes(s,[],[ref.results,'The men’s 100 m final took place on 4 August 2024 at the Stade de France. Official times in seconds come from final.csv, A2:D3.']);
}

// The horizontal grid has one line per place. Only the ten checkpoints give observations.
{
  const s=light(white,{Title:'Lyles went from last to first'});
  const axisType={fontSize:'14pt',bold:true,fill:ink,typeface:family};
  const plot=chart(s,'line',{
    position:box(31,123,1215,392),
    categories:race.map(r=>r.distance_m+' m'),
    series:[
      {name:'Kishane Thompson',values:race.map(r=>+r.Thompson_place),fill:ink,
        marker:{symbol:'diamond',size:9,fill:ink},line:{style:'solid',fill:ink,width:4}},
      {name:'Noah Lyles',values:race.map(r=>+r.Lyles_place),fill:blue,
        marker:{symbol:'circle',size:11,fill:blue},line:{style:'solid',fill:blue,width:8}},
    ],
    hasLegend:true,legend:{position:'top',overlay:false,textStyle:{...axisType,fontSize:'15pt'}},
    chartFill:white,plotAreaFill:white,chartLine:quiet,plotAreaLine:quiet,
    lineOptions:{smooth:false,grouping:'standard'},
    xAxis:{position:'bottom',tickLabelPosition:'high',line:quiet,majorGridlines:null,
      labelOffsetPercent:210,textStyle:axisType},
    yAxis:{position:'left',tickLabelPosition:'low',min:1,max:8.5,majorUnit:1,line:quiet,
      title:{text:'Place',textStyle:axisType},
      majorGridlines:{style:'solid',fill:'#C9C3E9',width:1.25},textStyle:axisType},
  });
  plot.yAxis.orientation='maxMin';
  const lead=place(s,'Race story','Noah Lyles was eighth at 40 m. By 90 m he was second, '+late+' s behind Kishane Thompson.',[55,537,1170,47],20,ink);
  lead.text.get('eighth at 40 m').bold=true;
  lead.text.get('second').bold=true;
  const result=place(s,'Finish','Lyles won by '+margin+' s. Rounding up to hundredths gave both men an official time of 9.79 s.',[55,582,1170,47],20,ink);
  result.text.get('Lyles won by '+margin+' s.').bold=true;
  result.text.get('Lyles won by '+margin+' s.').color=blue;
  place(s,'Checkpoint precision','The markers show places every 10 m. The splits can’t tell us exactly where Lyles took the lead.',[55,642,1170,38],15,ink,false,true);
  notes(s,[],[ref.race,
    'checkpoints.csv, A2:C11. Places at 10 m intervals follow the race analysis. The lines connect observations and do not identify an exact passing point.',
    'At 90 m the published cumulative times differ by '+race[8].Lyles_s+' s − '+race[8].Thompson_s+' s = '+late+' s (checkpoints.csv, D10:E10).',
    ref.photo,'final.csv, E2:E3. '+silver.photo_reading_s+' s − '+gold.photo_reading_s+' s = '+margin+' s.',ref.time]);
}

{
  const s=dark(ink,{Title:'Lyles’s torso crossed first'});
  const clock=place(s,'Winning margin',margin+' s',[36,122,1225,360],298,acid,true,true);
  clock.text.get(' s').fontSize=150*4/3;
  place(s,'Photo finish','The photo finish judge looks for the first torso to reach the vertical plane at the\nnear edge of the finish line. A runner’s head, neck and limbs don’t count.',
    [56,497,1168,102],22,white);
  place(s,'Gold and silver','Five milliseconds separated gold from silver.',[56,602,1168,61],24,acid,true,true);
  notes(s,[],[ref.torso,ref.time,ref.photo,
    'final.csv, E2:E3. The photo readings differ by '+silver.photo_reading_s+' s − '+gold.photo_reading_s+' s = '+margin+' s.']);
}

// Register the decimal points, then accent the thousandths in the same text runs.
{
  const s=light(acid,{Title:'Why both times read 9.79 s'});
  for(const [i,r] of [gold,silver].entries()){
    const time=place(s,'Photo reading for '+r.name,r.photo_reading_s,
      [45,121+221*i,714,214],205,ink,true,true);
    time.text.getRange(r.photo_reading_s.length-1,1).color=blue;
    place(s,'Finalist '+r.place,r.name,[814,184+i*221,418,63],29,ink,true,true);
    place(s,'Medal '+r.place,(i===0?'Gold':'Silver')+' in '+r.official_s+' s',[815,242+i*221,410,55],21,ink);
  }
  place(s,'Timing rule','Officials round photo readings up to the next hundredth. Exact hundredths stay put.\nEven 9.784 s goes up to 9.79 s, though it’s closer to 9.78 s.',
    [56,570,1185,109],21,ink);
  notes(s,[],[ref.photo,ref.time,ref.results,
    'final.csv, D2:E3. The two readings, 9.784 s and 9.789 s, are both above 9.78 s and below 9.79 s. Each advances to that same hundredth.']);
}

{
  const s=dark(blue,{Title:'All eight broke 10 seconds'});
  const values=[['Place','Athlete','Team','Official (s)'],...results.map(r=>[r.place,r.name,r.team,r.official_s])];
  const table=s.tables.add({rows:values.length,columns:4,values,
    ...box(51,153,706,503),columnWidths:[80,337,106,183]});
  table.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
  table.borders.assign(quiet);
  const rule={style:'solid',fill:'#7762EB',width:1};
  for(const [r,row] of values.entries()){
    table.rows[r].height=r===0?47:57;
    for(const [c,value] of row.entries()){
      const cell=table.getCell(r,c);
      cell.fill=blue;
      cell.borders={left:quiet,right:quiet,top:r>0?rule:quiet,bottom:rule};
      cell.margins={left:c===1?16:5,right:6,top:0,bottom:0};
      cell.anchor='center';
      cell.text.style=type(r===0?15:20,r===1?acid:white,r===0||r===1||c===3,r===0,c===0||c===3?'right':'left');
    }
  }
  const gapText=place(s,'Published margin',field+' s',[805,226,430,195],129,acid,true,true);
  gapText.text.get(' s').fontSize=67*4/3;
  place(s,'First to eighth','That’s the gap between\nfirst and eighth on the\nofficial results sheet.',[817,424,410,140],23,white);
  notes(s,[],[ref.results,'final.csv, A2:D9. The difference between the first and eighth official times was '+last.official_s+' s − '+gold.official_s+' s = '+field+' s.']);
}

await finish(deck,dest,{
  explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[5],requiredNativeChartOwnerSlides:[2],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Paris 2024 Athletics Results Book, race analysis, p. 5. Men’s 100 m final. Place at each checkpoint in metres. Source data from checkpoints.csv, A2:C11.'},
});
const pptx=path.join(dest,'out','deck.pptx');
execFileSync('python3',['tools/render.py',pptx,path.join(dest,'actual')],{stdio:'inherit'});
execFileSync('python3',[path.join(toolkit,'scripts','check_chart_data.py'),pptx],{stdio:'inherit'});

