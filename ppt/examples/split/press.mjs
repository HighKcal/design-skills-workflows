// From ppt/ after sourcing tools/runtime.sh, pass a fresh local output directory.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {createDeck, box, quiet, finish} from '../../tools/engine.mjs';
const [directory,variant] = process.argv.slice(2);
const dest = path.resolve(directory);
assert(dest.startsWith(path.resolve('.work')+path.sep));
assert(!variant || ['--first','--ticks'].includes(variant));
const first = variant === '--first', ticks = variant === '--ticks';

// The four frozen inputs are the only reporting materials. The two CSVs have
// no quoted fields. Keep the precision supplied by the timekeepers.
const brief = path.resolve('runs/0008/frozen/brief');
const read = file => fs.readFile(path.join(brief,file),'utf8');
async function rows(file) {
  const [names,...values] = (await read(file)).trim().split(/\r?\n/).map(line => line.split(','));
  return values.map(fields => {
    assert.equal(fields.length,names.length);
    return Object.fromEntries(names.map((name,i) => [name,fields[i]]));
  });
}
const [results,splits,report] = await Promise.all([rows('final.csv'),rows('checkpoints.csv'),read('source.md')]);
const [winner,second] = results;
const last = results.at(-1);
const checkpoints = splits.filter(r => +r.distance_m >= 40 && +r.distance_m <= 90);
const [resultURL,raceURL,photoURL,finishURL,roundURL] =
  Array.from(report.matchAll(/\]\((https:\/\/[^)]+)\)/g), m => m[1]);
assert(roundURL);
const shared = winner.official_s;
const ms = t => Math.round(Number(t) * 1000);
const margin = ((ms(second.photo_reading_s)-ms(winner.photo_reading_s))/1000).toFixed(3);
const span = ((ms(last.official_s)-ms(shared))/1000).toFixed(2);
assert.deepEqual(results.map(r => Number(r.place)),[1,2,3,4,5,6,7,8]);
assert.deepEqual([winner.name,second.name,last.name],['Noah Lyles','Kishane Thompson','Oblique Seville']);
assert.deepEqual(checkpoints.map(r=>+r.distance_m),[40,50,60,70,80,90]);
assert.deepEqual(checkpoints.map(r=>+r.Lyles_place),[8,7,3,3,3,2]);
assert(checkpoints.every(r=>r.Thompson_place==='1'));
assert.equal(ms(checkpoints.at(-1).Lyles_s)-ms(checkpoints.at(-1).Thompson_s),10);
assert.deepEqual([splits.at(-1).Lyles_place,splits.at(-1).Thompson_place],['1','2']);
assert.deepEqual([margin,span,shared,second.official_s],['0.005','0.12','9.79',shared]);
for(const runner of [winner,second]){
  assert.equal(Math.ceil(ms(runner.photo_reading_s)/10),ms(runner.official_s)/10);
}

const family = 'Nimbus Roman';
const deck = createDeck(family);
const {layout,text,style,chart,notes} = deck;
const ink = '#271521', paper = '#FFF8EB', blush = '#FFC9CD', carmine = '#C2103F';
const checked = s => { assert(!s.trim().endsWith('.')); return s; };
const face = (size,color=ink,options={}) => style(size,color,{wrap:'none',...options});
const italic = {italic:true}, display = {italic:true,bold:true}, centred = {alignment:'center'};
const type = (s,role,str,frame,size,c=ink,o={}) => {
  if(['Title','Subtitle','Panel heading'].includes(role)) checked(str);
  return text(s,role,str,frame,face(size,c,o));
};
const title = [box(52,24,1176,98),face(56,ink,display)];
const resultsSource = 'Paris 2024 Athletics Results Book, p. 3, men’s 100 m final. '+resultURL;
const raceSource = 'Paris 2024 Athletics Results Book, p. 5, race analysis. '+raceURL;
const photoSource = 'World Athletics, Paris report, photo finish readings. '+photoURL;

// 1. The two times run level. The colours identify the same men through 90 m.
{
  const cover = layout('Split cover',{
    Title:[box(40,537,1200,122),face(60,ink,{...italic,...centred})],
    Masthead:[box(400,1,480,159),face(96,ink,{...display,...centred}),'body'],
    Issue:[box(52,49,350,50),face(19,ink,{bold:true}),'body'],
    Date:[box(897,43,331,53),face(23,ink,{...italic,alignment:'right'}),'body'],
  });
  const s = cover(blush,{
    Title:checked('A dead heat in the men’s 100 m?'),
    Masthead:'Split', Issue:'PARIS 2024', Date:'4 August 2024',
  });
  for(const [r,x,c] of [[second,26,ink],[winner,654,carmine]]){
    type(s,'Athlete',r.name,box(x,181,600,61),30,c,centred);
    type(s,'Official time in seconds',r.official_s,box(x+3,164,600,333),233,c,{...display,...centred});
  }
  notes(s,[],[resultsSource,'The Olympic final took place at the Stade de France on 4 August 2024. The results list both times in seconds.']);
}

// 2. Place one runs along the top lane. The native chart stores positive
// places. Each name sits on the same row as its runner at the 40 m mark.
{
  const opening = layout('The chase',{
    Title:title,
    Subtitle:[box(54,125,1174,63),face(25)],
  });
  const s = opening(paper,{
    Title:checked('Ten metres to go'),
    Subtitle:checked(first?'Lyles climbed from eighth at 40 m to second at 90 m, just behind Thompson':
      'Eighth at 40 m, Lyles was second at 90 m, just 0.01 s behind Thompson'),
  });
  const series = (name,colour) => ({
    name:name+' (place)',values:checkpoints.map(r => +r[name+'_place']),fill:colour,
    line:{style:'solid',width:8,fill:colour},marker:{symbol:'circle',size:33,fill:colour}
  });
  const race = chart(s,'line',{
    position:box(248,196,1008,492),categories:checkpoints.map(r=>r.distance_m+' m'),
    series:[series('Thompson',ink),series('Lyles',carmine)],
    hasLegend:false,lineOptions:{grouping:'standard',smooth:false},
    chartFill:paper,plotAreaFill:paper,chartLine:quiet,plotAreaLine:quiet,
    dataLabels:{visible:true,showValue:true,position:'center',textStyle:{fontSize:'19pt',fill:paper,bold:true}},
    xAxis:{position:'bottom',tickLabelPosition:'nextTo',line:quiet,majorGridlines:null,minorGridlines:null,
      textStyle:{fontSize:'19pt',fill:ink}},
    yAxis:{min:0.5,max:8.5,majorUnit:1,tickLabelPosition:'none',line:quiet,
      majorGridlines:{style:'solid',width:1,fill:'#E8B5AC'},minorGridlines:null},
  });
  race.yAxis.orientation='maxMin';
  race.xAxis.crosses='max';
  type(s,'Leader at 40 m','Thompson',box(52,209,193,62),29,ink,display);
  type(s,'Eighth at 40 m','Lyles',box(52,596,193,62),29,carmine,display);
  notes(s,[],[raceSource,'Checkpoints at 40 through 90 m, places in the full field of eight. The lines connect observations only. The data do not identify an exact passing point.']);
}

// 3. At the page turn, the colour of the chasing line fills the whole spread.
{
  const finishPage = layout('At the line',{
    Title:[box(40,29,1200,105),face(62,paper,centred)],
  });
  const s = finishPage(carmine,{Title:checked('Noah Lyles wins gold by')});
  const gap = type(s,'Winning margin',margin+' s',box(30,42,1220,454),328,blush,{...display,...centred});
  gap.text.getRange(margin.length,2).fontSize=132*96/72;
  if(ticks){
    for(let i=0;i<=5;i++){
      const t=((ms(winner.photo_reading_s)+i)/1000).toFixed(3);
      const end= i===0||i===5;
      type(s,'Time '+i,t,box(40+202*i,494,190,64),end?37:29,end?paper:blush,
        {...centred,bold:end,verticalAlignment:'middle'});
      if(end) type(s,'Athlete '+i,i?'Thompson':'Lyles',box(40+202*i,558,190,45),23,paper,{...italic,...centred});
    }
    type(s,'Photo finish ruling','Lyles’s torso reached the near edge of the finish line first.',
      box(45,620,1190,72),28,paper,centred);
  }else{
    type(s,'Photo finish ruling',first?
      'The judge checks whose torso reached the near edge of the line first.\nThe photo put Lyles ahead at 100 m. Kishane Thompson took silver.':
      'The judge checks whose torso reached the near edge of the line first.\nAt 100 m, Lyles edged out Thompson in a photo finish.',
      box(35,540,1210,130),28,paper,centred);
  }
  notes(s,[],[resultsSource,photoSource,
    'World Athletics Technical Rules, 2024, rules 18.2 and 19.2. '+finishURL,
    'At 100 m the photo finish readings differ by '+second.photo_reading_s+' s − '+winner.photo_reading_s+' s = '+margin+' s.']);
}

// 4. Align the decimal points, then read both rows against a single result.
{
  const replay = layout('The timekeepers',{Title:title});
  const s = replay(paper,{Title:checked('Where did the gap go?')});
  type(s,'Panel heading','PHOTO FINISH (s)',box(250,166,360,44),17,ink,{bold:true,...centred});
  type(s,'Panel heading','OFFICIAL TIME FOR BOTH (s)',box(672,166,554,44),17,ink,{bold:true,...centred});
  for(const [r,y] of [[winner,182],[second,327]]){
    type(s,'Finalist',r.name.split(' ').at(-1),box(54,y+73,183,62),28,ink,italic);
    const t=type(s,'Photo reading in seconds',r.photo_reading_s,box(250,y,360,155),112,ink,centred);
    const digit=t.text.getRange(r.photo_reading_s.length-1,1);
    digit.fill=carmine; digit.bold=true;
  }
  type(s,'Shared official time in seconds',shared,box(673,170,552,295),211,carmine,{...display,...centred});
  type(s,'Rounding rule',
    'Officials round up to the next hundredth of a second unless the time\nis already an exact hundredth. Even Lyles’s 9.784 rounds up.',
    box(54,543,1172,137),29);
  notes(s,[],[photoSource,resultsSource,
    'World Athletics Technical Rules, 2024, rules 19.21 and 19.23.1. '+roundURL,
    'Each reading exceeds 9.780 s and falls short of 9.790 s. The next hundredth for both is 9.79 s.']);
}

// 5. A results sheet in the same two inks. The last comparison uses only
// published hundredths for both runners, including the winner.
{
  const record = layout('Results',{Title:title});
  const s = record(blush,{Title:checked('All eight men broke ten seconds')});
  const values = [['Place','Athlete','Team','Official time (s)'],...results.map(r=>[r.place,r.name,r.team,r.official_s])];
  const tbl = s.tables.add({rows:values.length,columns:4,left:52,top:156,width:721,height:504,
    columnWidths:[82,351,103,185],values});
  tbl.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false};
  const rule = (width,fill)=>({style:'solid',width,fill});
  for(const [i,row] of values.entries()){
    tbl.rows[i].height=56;
    const border=n=>n===1?rule(2,ink):n<1||n===values.length?quiet:rule(1,'#CB929B');
    for(const j of row.keys()) {
      const cell=tbl.getCell(i,j);
      cell.fill=blush;
      cell.margins={top:0,bottom:0,left:j===1?24:0,right:j===0?19:0};
      cell.anchor='center';
      cell.borders={top:border(i),bottom:border(i+1),left:quiet,right:quiet};
      cell.text.style=face(i===0?18:22,i===1?carmine:ink,{
        bold:i===0||i===1||j===3,alignment:j===1?'left':j===2?'center':'right',verticalAlignment:'middle'
      });
    }
  }
  const spread=type(s,'Official time difference',span+' s',box(797,252,454,201),142,carmine,{...display,...centred});
  spread.text.getRange(span.length,2).fontSize=69*96/72;
  type(s,'Comparison','The official gap between\nfirst and eighth place',box(794,466,457,133),26,ink,{...centred,...italic});
  notes(s,[],[resultsSource,
    'Official times in seconds, places 1 to 8. Oblique Seville’s '+last.official_s+' s − Noah Lyles’s '+shared+' s = '+span+' s.']);
}

await finish(deck,dest,{
  explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[5],requiredNativeChartOwnerSlides:[2],
  materializeLiteralChartWorkbooks:true,chartSources:{
    'ppt/slides/charts/chart1.xml':'Paris 2024 Athletics Results Book, p. 5. Men’s 100 m final. Places at each distance, 40–90 m. Data from checkpoints.csv, A5:C10.'
  }
});
const output=path.join(dest,'out/deck.pptx');
execFileSync('python3',['tools/render.py',output,path.join(dest,'actual')],{stdio:'inherit'});
execFileSync('python3',['tools/check_chart_data.py',output],{stdio:'inherit'});
