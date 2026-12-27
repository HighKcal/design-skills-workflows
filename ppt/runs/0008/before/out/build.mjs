import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const [output, sourcePath, methodPath] = process.argv.slice(2);
const dest = path.resolve(output);
const { box, createDeck, finish, quiet } = await import(path.resolve('tools/engine.mjs'));
const family = 'Liberation Sans';
const deck = createDeck(family);
const { layout, text, style, chart, notes } = deck;
const { ink, grape, lilac, acid, ivory } = { ink:'#111121', grape:'#3921CD', lilac:'#A498FF', acid:'#DEFF30', ivory:'#FAF9F1' };
const heading = (size, color, options={}) => style(size,color,{bold:true,italic:true,wrap:'none',...options});
const face = (size, color, options={}) => style(size,color,{bold:true,wrap:'none',...options});
const right = {alignment:'right'};
const mid = {alignment:'center'};
const raw = async f => fs.readFile(path.join(sourcePath,f),'utf8');
const list = async f => (await raw(f)).trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
const results = await list('final.csv');
const marks = (await list('checkpoints.csv')).map(row=>row.map(Number));
const [resultsPage,splitPage,photoPage,torsoPage,timesPage] = Array.from((await raw('source.md')).matchAll(/\]\((https:\/\/[^)]+)\)/g), m=>m[1]);
const [gold,silver] = results;
const difference = (a, b, places) => ((Math.round(Number(a)*10**places)-Math.round(Number(b)*10**places))/10**places).toFixed(places);
const winningGap = difference(silver[4],gold[4],3);
const fieldGap = difference(results.at(-1)[3],gold[3],2);
const source = {
  results:'Paris 2024 Athletics Results Book, men’s 100 m final, Results, p. 3. '+resultsPage,
  race:'Paris 2024 Athletics Results Book, men’s 100 m final, Race Analysis, p. 5. '+splitPage,
  camera:'World Athletics, Paris 2024 day four report, men’s 100 m photo finish. '+photoPage,
  bodies:'World Athletics Technical Rules, 2024 edition, rules 18.2 and 19.2. '+torsoPage,
  times:'World Athletics Technical Rules, 2024 edition, rules 19.21 and 19.23.1. '+timesPage
};
const number = (s,name,value,x,y,w,h,points,tone,opts={})=>text(s,name,value,box(x,y,w,h),heading(points,tone,opts));
const block = (s,name,value,x,y,w,h,points,tone,opts={})=>text(s,name,value,box(x,y,w,h),style(points,tone,opts));
const at = distance => marks.find(d=>d[0]===distance);
const statement = 'Two sprinters clocked 9.79 seconds. Why did only one win gold?';

function opener(){
  const bg=grape, inkColor=ivory, front=acid, back=ink, offset=48;
  const cover = layout('Season opener',{
    Title:[box(36,611,1208,80),face(26,inkColor,mid)],
    Magazine:[box(58,14,342,107),heading(65,inkColor),'body'],
    Issue:[box(352,58,450,44),face(17,inkColor),'body'],
    Event:[box(760,32,458,85),face(21,inkColor,right),'body'],
  });
  const s = cover(bg, {Title:statement, Magazine:'SPLIT', Issue:'SEASON OPENER', Event:'PARIS 2024\nMen’s 100 m final'});
  // One editable impression per athlete, deliberately overprinted as a single figure.
  number(s,'Thompson’s official time',silver[3],0,10,1260-offset,600,414,back,mid);
  number(s,'Lyles’s official time',gold[3],offset,10,1260-offset,600,414,front,mid);
  notes(s,[],[source.results]);
}

const head = (color=ink, options={})=>[box(55,25,1170,109),heading(51,color,options)];
const cText = (pt,tone,opts={})=>({typeface:family,fontSize:pt+'pt',fill:tone,...opts});
const feature = layout('Race report',{Title:head()});
const timing = layout('Photo readings',{Title:head(ivory)});
function chase(){
  const s = feature(ivory,{Title:'Lyles gained six places in 50 m'});
  const points = marks.slice(0,-1);
  const categories = points.map(([d])=>d+' m');
  const behind = points.map(([,p])=>results.length - p);
  const label = {showValue:true,showSeriesName:false,showCategoryName:false,showPercent:false,
    showBubbleSize:false,showLegendKey:false,position:'outEnd',textStyle:cText(30,ink,{bold:true,italic:true})};
  chart(s,'bar',{
    position:box(43,124,1194,534),
    titlePlacement:'none',hasLegend:false,
    chartFill:ivory,plotAreaFill:ivory,chartLine:quiet,plotAreaLine:quiet,
    categories,series:[{name:'Runners behind Noah Lyles',values:behind,fill:lilac,line:quiet,
      points:[{idx:8,fill:grape}]}],
    barOptions:{direction:'column',grouping:'clustered',gapWidth:12},
    dataLabels:label,
    yAxis:{visible:false,min:0,max:7.5,majorUnit:1,majorGridlines:null,minorGridlines:null,line:quiet,tickLabelPosition:'none'},
    xAxis:{visible:true,tickLabelPosition:'low',line:{style:'solid',fill:ink,width:1.5},
      majorGridlines:null,minorGridlines:null,textStyle:cText(17,ink,{bold:true})},
  });
  // The four zero columns reserve space for the running account above their labels.
  const rise = block(s,'Checkpoint story','Noah Lyles was eighth at 40 m.\nHe moved up to seventh by 50 m\nand third by 60 m.',
    59,157,583,146,24,ink);
  rise.text.get('eighth at 40 m').bold = true;
  const runnerUp = block(s,'Leader at 90 m','Lyles was second at 90 m.\nKishane Thompson led by just a\nhundredth of a second, 8.92 to 8.93.',
    59,308,596,168,24,ink);
  runnerUp.text.get('second at 90 m').bold = true;
  block(s,'Panel heading','RUNNERS BEHIND LYLES',60,517,500,36,17,grape,{bold:true});
  notes(s,[],[source.race,
    'checkpoints.csv, rows 2–10. Each column counts the athletes behind Lyles among the eight finalists, calculated as eight minus his place. Checkpoint times start at the gun. The data do not show the exact metre of a pass.']);
}
function readings(){
  const s = timing(ink,{Title:'Why the results show 9.79 twice'});
  block(s,'Rounding rule','An exact hundredth of a second stands. Otherwise, officials round up to\nthe next hundredth. Even 9.784 becomes 9.79, though it’s closer to 9.78.',
    60,130,1145,106,22.5,ivory);
  const addHead = (label,x,w,align)=>block(s,'Panel heading',label,x,273,w,35,15,ivory,{bold:true,alignment:align});
  addHead('RUNNER',61,260,'left');
  addHead('PHOTO FINISH (s)',330,365,'center');
  addHead('OFFICIAL TIME FOR BOTH (s)',740,484,'center');
  for(const [i, result] of [gold,silver].entries()){
    block(s,result[1],result[1].split(' ').at(-1),59,346+155*i,260,64,30,ivory,{bold:true});
    block(s,'Medal',i?'SILVER':'GOLD',61,401+155*i,254,40,16,i?lilac:acid,{bold:true});
    const reading = number(s,result[1]+' photo reading',result[4],300,291+155*i,425,194,113,ivory,mid);
    reading.text.getRange(4,1).color = i? lilac:acid;
  }
  number(s,'Common official time',gold[3],696,310,549,348,180,acid,mid);
  notes(s,[],[source.results,source.camera,source.times,
    'Both photo readings lie after 9.78 seconds and before 9.79. The official time therefore advances to 9.79 seconds in each case.']);
}

function verdict(){
  const s = feature(acid,{Title:'Lyles edged Thompson for gold'});
  // A brief return to the double impression, now on the actual margin.
  const legend = winningGap+' s';
  for (const [name,dx,tone] of [['Margin overprint',0,lilac],['Winning margin',26,ink]]){
    number(s,name,legend,dx,90,1240,388,250,tone,mid);
  }
  block(s,'The winning torso','Thompson led with 10 m to go.\nLyles finished first by five\nthousandths of a second.',
    59,493,574,187,23,ink,{bold:true});
  block(s,'What counts','The photo finish judge checks whose torso reaches the vertical plane at the near edge of the line first. Heads and limbs don’t count.',
    656,493,566,187,21,ink);
  notes(s,[],[source.race,source.results,source.camera,source.bodies,source.times,
    'Photo readings, final.csv, E2:E3. '+silver[4]+' s minus '+gold[4]+' s equals '+winningGap+' s.']);
}

function field(){
  const s = feature(ivory,{Title:'All eight finalists broke 10 seconds'});
  const rows = [['Place','Athlete','Team','Official (s)'],...results.map(r=>r.slice(0,4))];
  const cols = [93,376,96,164];
  const table = s.tables.add({rows:rows.length,columns:4,values:rows,...box(60,160,729,486),columnWidths:cols});
  table.styleOptions = { headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false };
  const rowRule = {style:'solid',fill:'#BDBBCE',width:1};
  for (let r=0;r<rows.length;r++){
    table.rows[r].height = 54;
    for(let c=0;c<4;c++){
      const cell = table.getCell(r,c);
      const shared = c===3 && r>=1 && r<=2;
      cell.fill = !r?ink:shared?grape:ivory;
      cell.borders = {left:quiet,right:quiet,top:r>1?rowRule:quiet,bottom:r?rowRule:quiet};
      cell.anchor='center';
      cell.margins = {left:c===1?17:7,right:c===0?20:12,top:0,bottom:0};
      cell.text.style=style(r?19:16,!r||shared?ivory:ink,{bold:!r || c===3,
        alignment:c===1?'left':c===2?'center':'right',verticalAlignment:'middle',wrap:'none'});
    }
  }
  block(s,'Panel heading','FIRST TO EIGHTH',820,237,423,46,17,ink,{bold:true,...mid});
  number(s,'Gap on published times',fieldGap+' s',825,267,411,170,103,grape,mid);
  block(s,'Official spread','The published times put Lyles\nand Seville just twelve\nhundredths of a second apart.',
    819,451,425,175,21,ink,mid);
  notes(s,[],[source.results,'final.csv, A2:D9. Using the official times, '+results.at(-1)[3]+' s minus '+gold[3]+' s equals '+fieldGap+' s.']);
}

assert.equal(results.length,8);
assert.equal(gold[3],silver[3]);
assert.deepEqual([gold[4],silver[4]],['9.784','9.789']);
assert.ok([resultsPage,splitPage,photoPage,torsoPage,timesPage].every(Boolean));
for (const [,,,published,photo] of results){
  if (photo) assert.equal((Math.ceil(Math.round(Number(photo)*1000)/10)/100).toFixed(2),published);
}
assert.equal(fieldGap,'0.12');
assert.equal(winningGap,'0.005');
assert.deepEqual([40,50,60,90,100].map(d=>at(d)[1]),[8,7,3,2,1]);
assert.deepEqual(at(90).slice(2),[1,8.93,8.92]);
opener(); chase(); verdict(); readings(); field();

await finish(deck,dest,{
  explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[5],requiredNativeChartOwnerSlides:[2],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Paris 2024 Athletics Results Book, p. 5, Race Analysis. Checkpoints from 10 to 90 metres in checkpoints.csv, A2:B10. Runners behind Noah Lyles = 8 minus his place.'},
});
const pptx = path.join(dest,'out','deck.pptx');
execFileSync('python3',['tools/render.py',pptx,path.join(dest,'actual')],{stdio:'inherit'});
const inventory=JSON.parse(execFileSync('python3',[path.resolve(methodPath,'scripts/inspect_deck.py'),pptx,'--json'],{encoding:'utf8'}));
const slides=inventory.slides;
assert.equal(slides.length,5);
assert.ok(slides.every(s=> !s.hidden && s.notes[0]?.includes('Sources') && s.notes[0]?.includes('https://')));
assert.deepEqual(slides[4].tables[0].slice(1),results.map(r=>r.slice(0,4)));
const series=slides[1].charts[0];
assert.ok(series.embedded && !series.external);
assert.deepEqual(series.series[0].val.map(pt=>Number(pt[1])),marks.slice(0,-1).map(row=>8-row[1]));
await fs.writeFile(path.join(dest,'private','inventory.json'),JSON.stringify(inventory,null,2));
