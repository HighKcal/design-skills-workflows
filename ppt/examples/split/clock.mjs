// Split magazine, stopwatch edition. One column per millisecond between two readings.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { box, createDeck, finish, quiet } from '../../tools/engine.mjs';

const [directory,variant] = process.argv.slice(2);
assert(!variant || ['--study','--even','--first'].includes(variant));
const study = variant === '--study';
const edited = !variant || variant === '--first';
const final = !variant;
const dest = path.resolve(directory);
assert(dest.startsWith(path.resolve('.work')+path.sep));
const read = file => fs.readFile('runs/0008/frozen/brief/'+file,'utf8');
const csv = async file => (await read(file)).trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
const field = await csv('final.csv');
const race = (await csv('checkpoints.csv')).map(row=>row.map(Number));
const [first,second] = field;
const photoTime = i => +field[i][4].replace('.','');
const official = first[3];
const delta = photoTime(1) - photoTime(0);
const gap = (delta/1000).toFixed(3);
const spread = (+field.at(-1)[3] - +official).toFixed(2);
assert.equal(delta,5);
assert.deepEqual(field.map(x=>+x[0]),[1,2,3,4,5,6,7,8]);
assert.deepEqual([official, second[3], spread], ['9.79','9.79','0.12']);
assert.deepEqual(race.slice(3).map(r=>r.slice(0,3)),[
  [40,8,1],[50,7,1],[60,3,1],[70,3,1],[80,3,1],[90,2,1],[100,1,2]
]);
assert.deepEqual(race[8].slice(3),[8.93,8.92]);
for (const i of [0,1]) assert.equal(Math.ceil(photoTime(i)/10),979);
const urls = [...(await read('source.md')).matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(x=>x[1]);
assert.equal(urls.length,5);
const sources=[
  'Paris 2024 Athletics Results Book, p. 3, men’s 100 m final. '+urls[0],
  'Paris 2024 Athletics Results Book, p. 5, race analysis. '+urls[1],
  'World Athletics, Paris 2024 evening report for 4 August. '+urls[2],
  'World Athletics Technical Rules, 2024, 18.2 and 19.2. '+urls[3],
  'World Athletics Technical Rules, 2024, 19.21 and 19.23.1. '+urls[4],
];
const face='JetBrains Mono', deck=createDeck(face);
const { layout, style, text, notes, chart }=deck;
const ink='#0B1821', orange='#FF6639', ice='#ABFFF4', white='#F7F7EF', dim='#BCD0CF';
const type=(pt,color=white,bold=false,alignment='left',more={})=>style(pt,color,{
  verticalAlignment:'middle',alignment,bold,wrap:'none',...more});
const put=(s,name,copy,rect,...args)=>text(s,name,copy,box(...rect),type(...args));
const page=(name,bg)=>layout(name,{})(bg,{});
const lean={italic:true};
const align='center';
{
  const s=page('Equality',ink);
  put(s,'Masthead','SPLIT',[40,15,511,142],92,orange,true,'left',lean);
  put(s,'Event','PARIS 2024\nMEN’S 100 M FINAL',[580,24,648,123],26,white,true,'right');
  const headline = put(s,'Title',official+'='+official,[11,134,1258,355],163,white,true,align);
  headline.text.get('=').color=orange;
  put(s,'Question','How did only one man win gold?',[38,528,1204,100],40,ice,false,align);
  notes(s,[],[sources[0],'Final on 4 August 2024 in Saint-Denis. Official times in seconds.']);
}
{
  const s=page('The chase',ink);
  put(s,'Title',final?'At 90 m, 0.01 s apart':'10 m to go',[45,15,1185,125],final?66:76,white,true);
  const checkpoints=race.slice(0,-1);
  const axis={fontSize:'15pt',bold:true,fill:white,typeface:face};
  const line = chart(s,'line',{
    position:box(32,165,1210,355),categories:checkpoints.map(r=>r[0]+' m'),
    series:[
      {name:second[1],values:checkpoints.map(r=>r[2]),fill:ice,
        marker:{symbol:'diamond',size:10,fill:ice},line:{style:'solid',fill:ice,width:4}},
      {name:first[1],values:checkpoints.map(r=>r[1]),fill:orange,
        marker:{symbol:'circle',size:12,fill:orange},line:{style:'solid',fill:orange,width:7}},
    ],
    hasLegend:true,legend:{position:'top',overlay:false,textStyle:axis},
    chartFill:ink,plotAreaFill:ink,chartLine:quiet,plotAreaLine:quiet,
    lineOptions:{smooth:false,grouping:'standard'},
    xAxis:{position:'bottom',tickLabelPosition:'high',line:quiet,majorGridlines:null,
      labelOffsetPercent:195,textStyle:axis},
    yAxis:{position:'left',tickLabelPosition:'low',min:1,max:8.5,majorUnit:1,line:quiet,
      title:{text:'Place',textStyle:axis},
      majorGridlines:{style:'solid',fill:'#374858',width:1},textStyle:axis},
  });
  line.yAxis.orientation='maxMin';
  const story=put(s,'Positions',final?
    'Noah Lyles was eighth at 40 m. By 90 m, he was second.\nKishane Thompson led at 8.92 s. Lyles clocked 8.93 s.':edited?
    'Noah Lyles was eighth at 40 m. By 90 m, he was second.\nOnly Kishane Thompson was ahead, 8.92 s to 8.93 s.':
    'At 40 m, Noah Lyles was last. By 90 m, he was second.\nOnly Kishane Thompson was ahead, 8.92 s to 8.93 s.',
    [53,547,1174,131],23,white);
  story.text.get('Noah Lyles').color=orange;
  story.text.get('Kishane Thompson').color=ice;
  notes(s,[],[sources[1],'Places at 10 m intervals up to 90 m. The two times are cumulative times at 90 m. The lines connect the recorded places.']);
}
{
  const s=page('The finish',orange);
  put(s,'Title','Lyles wins by',[53,23,final?644:1174,102],52,ink,true);
  if(final) put(s,'Event','PARIS 2024\nMEN’S 100 M FINAL',[740,18,466,100],22,ink,true,'right');
  if(edited) {
    const margin=put(s,'Margin',gap+' seconds',[35,95,1216,240],201,ink,true);
    margin.text.get(' seconds').fontSize=57*4/3;
  } else put(s,'Margin',gap+' s',[32,117,1216,246],182,ink,true);
  if(study) {
    put(s,'Reading','9.784 s',[47,354,589,100],61,ink,true);
    put(s,'Reading 2','9.789 s',[642,354,590,100],61,ink,true,'right');
    put(s,'Winner','LYLES',[54,446,540,68],24,ink);
    put(s,'Second','THOMPSON',[682,446,541,68],24,ink,false,'right');
  } else {
    // The four interior values are clock ticks, not four other finishers.
    put(s,'Time scale',edited?'The finish clock in steps of one millisecond':
      'Seconds at the line. Each step is one millisecond.',[52,351,1176,68],20,ink);
    for(let i=0;i<=delta;i++){
      const seconds=((photoTime(0)+i)/1000).toFixed(3);
      const x=39+i*202;
      const inner=edited && i!==0 && i!==delta;
      put(s,'Tick '+i,seconds,[x,inner?426:421,192,78],inner?27:39,ink,i===0||i===delta,align);
      if(i===0||i===delta) put(s,i?'Silver':'Gold',i?'THOMPSON':'LYLES',[x,489,192,50],19,ink,true,align);
    }
  }
  put(s,'Rule',final?'Whose torso reached the near edge of the line first?\nThe finish photo gave Lyles gold. Heads and limbs don’t count.':
    edited?'The judge looks for the first torso to reach the vertical plane\nat the near edge of the line. Heads and limbs don’t count.':
    'The first torso to reach the vertical plane at the near edge\nof the finish line wins. Heads, arms and legs don’t count.',
    [52,561,1180,117],21,ink,true);
  notes(s,[],[...sources.slice(2),
    'The two photo readings are 9.784 s and 9.789 s. Their difference is 0.005 s. Only the 90 m and 100 m places bound the lead change.']);
}
{
  const s=page('The ruling',ink);
  put(s,'Title','Two readings, one official time',[49,25,1182,108],44,white,true);
  for(const [i,r] of [first,second].entries()){
    const at=151+i*202;
    put(s,'Medallist '+(i+1),r[1],[56,at,614,63],22,dim);
    const time=put(s,'Photo reading '+(i+1),r[4],[42,at+46,596,160],128,white,true);
    time.text.getRange(4,1).color=final&&i===1?ice:orange;
  }
  put(s,'Official',official,[649,175,597,312],177,final?white:ice,true,'right');
  put(s,'Official unit','SECONDS FOR BOTH',[655,470,574,55],21,final?white:ice,true,'right');
  put(s,'Rule','Times between hundredths go up to the next hundredth.\nEven 9.784 s goes up to 9.79 s. Exact hundredths stay put.',
    [55,566,1180,114],22,white);
  notes(s,[],[sources[0],sources[2],sources[4],
    'Ceil the photo readings in milliseconds divided by 10. The result for each is 979 hundredths.']);
}
{
  const s=page('All eight',ice);
  put(s,'Title','From gold to eighth',[49,16,1182,116],54,ink,true);
  const values=[['Place','Runner','Team','Time (s)'],...field.map(row=>row.slice(0,4))];
  const t=s.tables.add({rows:9,columns:4,values,...box(50,154,773,509),columnWidths:[95,366,99,213]});
  t.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
  t.borders.assign(quiet);
  const rule={style:'solid',fill:'#5EADA9',width:1};
  for(let i=0;i<9;i++){
    t.rows[i].height=i?57:53;
    for(let j=0;j<4;j++){
      const c=t.getCell(i,j);
      const endpoint=(i===1||i===(edited?8:2))&&j===3;
      c.fill=endpoint?ink:ice;
      c.borders={left:quiet,right:quiet,top:i?rule:quiet,bottom:rule};
      c.margins={left:j===1?12:5,right:9,top:0,bottom:0};
      c.anchor='center';
      c.text.style=type(i?19:16,endpoint?ice:ink,i===0||j===3,j===0||j===3?'right':'left');
    }
  }
  put(s,'Gap',spread+' s',[853,211,398,162],80,ink,true);
  put(s,'Comparison','The gap between\nLyles and Seville\non the official\nresults sheet.',[856,377,379,213],22,ink);
  notes(s,[],[sources[0],'The margin compares published hundredths. '+field.at(-1)[3]+' − '+official+' = '+spread+' s. The exact photo time for eighth place is not supplied.']);
}
await finish(deck,dest,{explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[5],requiredNativeChartOwnerSlides:[2],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Paris 2024 Athletics Results Book, p. 5. Men’s 100 m final. Recorded places at checkpoints up to 90 m. checkpoints.csv, A2:C10.'}});
const output=path.join(dest,'out/deck.pptx');
execFileSync('python3',['tools/render.py',output,path.join(dest,'actual')],{stdio:'inherit'});
execFileSync('python3',['tools/check_chart_data.py',output],{stdio:'inherit'});
