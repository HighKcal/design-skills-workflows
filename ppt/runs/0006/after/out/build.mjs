import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const [destination,inputs,helpers] = process.argv.slice(2);
assert(destination && inputs && helpers, 'Provide a fresh destination, the source directory and the inspection tools directory.');
const read = filename => fs.readFile(path.join(inputs,filename),'utf8');
const [csv,source,brief] = await Promise.all(['visits.csv','source.md','request.md'].map(read));
assert.match(brief,/five slides including the cover/);
assert.match(brief,/lower of those two totals/);
const links=Object.fromEntries([...source.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map(m=>[m[1],m[2]]));
const irma=links['IRMA public visitation report'];
const definition=links['NPS counting definitions'];
const methods=links['Counting methods and estimates'];
assert(irma && definition && methods);
const month=['January','February','March','April','May','June','July','August','September','October','November','December'];
const abbr=month.map(m=>m.slice(0,3));
const days=[31,28,31,30,31,30,31,31,30,31,30,31];
const starts=[4,5,6,7,8,9], years=[2023,2024];
const parks=['Acadia','Zion','Grand Canyon'];
const key=(park,year,mo)=>[park,year,mo].join('/');
const lines=csv.trim().split(/\r?\n/);
assert.equal(lines[0],'park_code,park_name,year,month,recreation_visits');
assert.equal(lines.length,73);
const raw=new Map();
for (let i=1;i<lines.length;i++) {
  const [code,name,yr,mo,vis]=lines[i].split(',');
  const park=name.replace(/ NP$/,'');
  assert(parks.includes(park) && years.includes(+yr) && +mo>=1 && +mo<=12);
  assert.equal(({ACAD:'Acadia',ZION:'Zion',GRCA:'Grand Canyon'})[code],park);
  assert(Number.isSafeInteger(+vis) && +vis>0);
  const id=key(park,yr,mo);
  assert(!raw.has(id));
  raw.set(id,{number:+vis,row:i+1});
}
const months=(p,y,s=1,n=12)=>Array.from({length:n},(_,i)=>raw.get(key(p,y,s+i)).number);
const sum=a=>a.reduce((v,k)=>v+k,0);
const count=n=>n.toLocaleString('en-US');
const share=(n,d)=>(n*100/d).toFixed(1)+'%';
const range=(s,short=false)=>short ? abbr[s-1]+'–'+abbr[s+1] : month[s-1]+' 1–'+month[s+1]+' '+days[s+1];
const runs=parks.flatMap(park=>starts.map(start=>{
  const values=years.map(year=>sum(months(park,year,start,3)));
  const lower=Math.min(...values);
  return {park,start,values,lower,year:years[values.indexOf(lower)],dates:range(start),season:range(start,true)};
})).sort((a,b)=>b.lower-a.lower);
const [first,next]=runs;
const best=parks.map(p=>runs.find(w=>w.park===p));
const full=(p,y=2024)=>sum(months(p,y));
const annual=parks.toSorted((a,b)=>full(b)-full(a));
const gap=w=>first.lower-w.lower;
const alternative=runs.filter(w=>w.park!=='Acadia' && [7,8].includes(w.start));
const [other,secondOther]=alternative;
assert.equal(runs.length,18);
assert.deepEqual([first.park,first.start,next.park,next.start,first.year,next.year],['Acadia',7,'Acadia',6,2023,2023]);
assert.deepEqual(annual,['Zion','Grand Canyon','Acadia']);
assert.deepEqual(best.map(r=>r.start),[7,5,5]);
assert.deepEqual([other.park,other.start,secondOther.park,secondOther.start],['Grand Canyon',7,'Zion',7]);
assert.ok(runs.every((w,i)=>!i||runs[i-1].lower>w.lower));
const june=months('Acadia',2023,6,1)[0], september=months('Acadia',2023,9,1)[0];
assert.equal(september-june,gap(next));
for(const y of years) {
  for(const m of [7,8,9]) assert(parks.slice(1).every(p=>months(p,y,m,1)[0]<months('Acadia',y,m,1)[0]));
  assert.equal(months('Acadia',y).indexOf(Math.max(...months('Acadia',y))),7);
}

const family='Liberation Serif';
const deck=createDeck(family);
const {layout,style,text,notes,chart}=deck;
const pine='#103C37', ink='#17332F', muted='#425D57', ivory='#FBFAF3', cool='#DEEEE6', gold='#F6CA7C';
const headings=[];
const heading=s=>{assert(!s.trim().endsWith('.')); headings.push(s);return s};
const cover=layout('Workshop proposal',{
  'Organization':[box(76,65,1128,76),style(32,gold,{italic:true,bold:true}),'body'],
  Title:[box(72,191,1144,278),style(65,ivory,{bold:true}),'title'],
  Subtitle:[box(77,545,1126,86),style(26,'#D4E7DC',{italic:true}),'subtitle'],
});
const body=layout('Park comparisons',{
  Title:[box(56,31,1168,65),style(35,pine,{bold:true}),'title'],
  Subtitle:[box(57,102,1166,66),style(19,ink),'subtitle'],
  'Source and scope':[box(57,660,1166,43),style(11,muted,{italic:true,verticalAlignment:'bottom'}),'body']
});
function board(t,s,limit) {
  const page=body(ivory,{Title:heading(t),Subtitle:heading(s),'Source and scope':limit+'\nNational Park Service, IRMA monthly recreation visits, January 2023 through December 2024.'});
  return page;
}
function sentence(page,name,line,y,points=19,options={}) {
  const {x=57,w=1166,h=68,color=ink,bold=false,italic=false}=options;
  return text(page,name,line,box(x,y,w,h),style(points,color,{bold,italic}));
}
function table(page,name,values,{x=56,y,widths,heights,words=[0],pt=18,hp=17,emphasis=()=>false,tint=()=>false,mutedRow=()=>false,pad=15}) {
  const columnWidths=widths, rows=values.length, columns=widths.length;
  assert(values.every(row=>row.length===columns)); assert.equal(rows,heights.length);
  assert(x+sum(widths)<=1224 && y+sum(heights)<=652);
  const t=page.tables.add({...box(x,y,sum(widths),sum(heights)),columnWidths,rows,columns,values});
  t.name=name;
  t.styleOptions={headerRow:true,firstColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
  const ruling={style:'solid',fill:'#ACBFB5',width:1.15};
  for(let r=0;r<rows;r++){
    t.rows[r].height=heights[r];
    for(let c=0;c<columns;c++){
      const cell=t.getCell(r,c), strong=emphasis(r,c), label=words.includes(c);
      cell.fill=!r?pine:tint(r,c)?cool:ivory;
      cell.margins={left:pad,right:pad,top:2,bottom:2};
      cell.borders={left:quiet,right:quiet,bottom:r===0?quiet:ruling,top:r>1?ruling:quiet};
      cell.text.style=style(r?pt:hp,!r?ivory:strong?pine:mutedRow(r,c)?muted:ink,
          {bold:r===0||strong,alignment:label?'left':'right',verticalAlignment:'middle'});
      cell.anchor='ctr';
    }
  }
  return t;
}
const citations=new Map();
function record(page,cues,sources) {
  notes(page,cues,sources);
  citations.set(page,[...cues,...sources]);
}
const dataCredit='National Park Service, IRMA public visitation report. RecreationVisitors in visits.csv, columns A–E, rows 2–73. '+irma;
const countsCredit='NPS counts at most one recreational entry per person per park per day. Return visits on different days can count again. '+definition;
const estimation='NPS describes differences in counting methods across parks. '+methods;
const scope='Field Press planning brief, request.md. This hypothetical workshop has no park agreement. The park and site still require approval.';
const yearsRule='For each park and April through September start, add three consecutive calendar months in 2023 and separately in 2024. Keep the smaller sum for each of the 18 options. Compare those sums without rounding.';
const detail=r=>r.park+', '+r.dates+'. '+years.map((y,i)=>{
  const start=raw.get(key(r.park,y,r.start)).row;
  return y+' (E'+start+':E'+(start+2)+') '+months(r.park,y,r.start,3).map(count).join(' + ')+' = '+count(r.values[i]);
}).join('. ')+'. The lower total is '+count(r.lower)+' in '+r.year+'.';

{
  const page=cover(pine,{Organization:'Field Press',Title:heading('Which park should host our\ntraveling print workshop?'),
    Subtitle:heading('A proposal for three months in one U.S. national park')});
  record(page,['Which park should we approach first, and when could the workshop reach the most people? Park visits give us a rough way to compare dates.'],
    [scope,'The planning brief allows one park and three consecutive calendar months. The first day can fall in April, May, June, July, August or September.',dataCredit]);
}
{
  const page=board('Approach Acadia National Park for July 1–September 30',
    'We ranked all 18 options by the lower of the two visit totals for the same three months in 2023 and 2024',
    'Recreation visits count park entries. The same person can count on multiple days. Parks may use different estimation methods.');
  table(page,'Acadia’s two highest ranking windows',[
    ['Acadia recreation visits',first.dates,next.dates],
    ['2023',count(first.values[0]),count(next.values[0])],
    ['2024',count(first.values[1]),count(next.values[1])],
    ['Lower total',count(first.lower),count(next.lower)]
  ],{y:186,widths:[266,246,228],heights:[58,65,65,69],pt:20,hp:16.5,
     emphasis:r=>r===3,tint:r=>r===3,pad:14});
  sentence(page,'Panel heading',heading(count(gap(next))+' fewer visits'),182,28,{x:840,w:384,h:58,bold:true,color:pine});
  sentence(page,'Closest alternative','Acadia’s June 1 start ranks second, '+share(gap(next),first.lower)+' behind. Both windows use the 2023 totals. Moving up a month replaces September’s '+count(september)+' visits with June’s '+count(june)+'.',248,18.5,{x:841,w:382,h:197});
  sentence(page,'Meaning of park visits','Park visits suggest potential exposure. We cannot tell how many people would see or join the workshop.',487,20,{h:84});
  sentence(page,'Before committing','No park has agreed to host. Check site availability, approvals, staffing and costs before committing.',593,18.5,{h:59,bold:true,color:pine});
  record(page,['July and August appear in both options. Compare June with September to see why moving the opening date changes the result. Ask Acadia National Park about both dates if July is uncertain.'],
    [scope,dataCredit,yearsRule,detail(first),detail(next),'The difference is '+count(first.lower)+' − '+count(next.lower)+' = '+count(gap(next))+' visits. Divide by '+count(first.lower)+' and round to one decimal place to get '+share(gap(next),first.lower)+'. This difference measures historical park visits only.',countsCredit,estimation]);
}
{
  const page=board('Acadia led each month from July through September',
    'Acadia drew more than 750,000 recreation visits in both July and August in each year',
    'Each line shows monthly park entries for recreation. Repeat visits on different days count separately. Counting methods vary by park.');
  const strokes=[
    {color:'#006C57',mark:'circle',style:'solid',line:4.5},
    {color:'#B34421',mark:'diamond',style:'dashed',line:3.2},
    {color:'#3F5A91',mark:'square',style:'dotted',line:3.2}
  ];
  const font=(size,color=ink,bold=false)=>({typeface:family,fontSize:size+'pt',fill:color,bold});
  for(const [idx,year] of years.entries()){
    const x=56+idx*598;
    const chartTitle=heading(year+' monthly recreation visits');
    const graph=chart(page,'line',{
      position:box(x,157,570,408),
      title:chartTitle,titlePlacement:'aboveChart',titleTextStyle:font(19,pine,true),
      categories:abbr,
      series:parks.map((park,p)=>{
        const {color,mark,style,line}=strokes[p];
        return {name:park,categories:abbr,values:months(park,year),valuesFormatCode:'#,##0',
                fill:color,marker:{symbol:mark,size:6,fill:color},smooth:false,line:{style,width:line,fill:color}};
      }),
      lineOptions:{grouping:'standard',smooth:false,varyColors:false},
      hasLegend:true,legend:{position:'top',overlay:false,textStyle:font(12.5)},
      yAxis:{visible:true,tickLabelPosition:'nextTo',numberFormatCode:'#,##0',min:0,max:900000,majorUnit:200000,
        textStyle:font(12.5,muted),majorGridlines:{style:'solid',fill:'#C6D5CE',width:1.15},line:quiet},
      xAxis:{visible:true,tickLabelPosition:'low',textStyle:font(11.5,muted),
        majorGridlines:null,line:{style:'solid',fill:'#628179',width:1.1}},
      chartFill:ivory,chartLine:quiet,plotAreaFill:ivory,plotAreaLine:quiet
    });
    graph.name=chartTitle;
  }
  const fraction=parks.map(park=>share(sum(months(park,2024,7,3)),full(park)));
  sentence(page,'Summer share of annual visits','In 2024, July–September accounted for '+fraction[0]+' of visits at Acadia, '+fraction[1]+' at Zion and '+fraction[2]+' at Grand Canyon.',594,18.5,{h:55});
  record(page,['The tallest point on each Acadia line is August. Acadia also leads in September, so a July start keeps the workshop in the park throughout this stretch.'],
    [dataCredit,'Chart values are unrounded monthly counts. In visits.csv, Grand Canyon occupies rows 2–25, Zion rows 26–49 and Acadia rows 50–73. Each park’s first twelve rows cover 2023, followed by twelve for 2024.',
      ...parks.map((p,i)=>p+', 2024. July through September accounted for '+count(sum(months(p,2024,7,3)))+' of '+count(full(p))+' annual visits, or '+fraction[i]+' to one decimal place.'),
      countsCredit,estimation]);
}
{
  const page=board('Why Acadia ranks ahead of Zion for the workshop',
   'Zion led the three parks in 2024. The annual count includes nine months outside its best workshop window',
   'For each park, the best window has the highest of the six lower totals. The last three columns cover only the months in that window.');
  table(page,'Annual recreation visits and each park’s best three months',[
    ['National park','Full year 2024','Best window','2023 window','2024 window','Lower total'],
    ...best.map(({park,season,values,lower})=>[park,count(full(park)),season,count(values[0]),count(values[1]),count(lower)])
  ],{y:180,widths:[218,188,197,179,179,207],heights:[55,72,72,72],words:[0,2],pt:19,hp:16.5,pad:16,
    emphasis:(r,c)=>c===0 || (r===1 && c===5) || (r===2 && c===1),
    tint:(r,c)=>(r===1 && c===5) || (r===2 && c===1)});
  sentence(page,'Annual lead','Zion led Acadia by '+count(full('Zion')-full('Acadia'))+' visits in 2024. Of Zion’s visits, '+count(full('Zion')-best[1].values[1])+' fell outside May through July.',488,19.5,{h:80});
  sentence(page,'Difference between best windows','On the three-month measure, Acadia leads Zion by '+count(gap(best[1]))+' visits and Grand Canyon by '+count(gap(best[2]))+'.',592,18.5,{h:59,bold:true,color:pine});
  record(page,['Zion offers the strongest option outside Acadia. Grand Canyon also does best with a May start. Neither park surpasses Acadia even when each uses its strongest window.'],
    [dataCredit,yearsRule,'Annual totals use all twelve 2024 months. Zion (E38:E49) had '+count(full('Zion'))+' visits, Grand Canyon (E14:E25) '+count(full('Grand Canyon'))+' and Acadia (E62:E73) '+count(full('Acadia'))+'.',
    ...best.map(detail),
    'Zion’s annual lead over Acadia was '+count(full('Zion'))+' − '+count(full('Acadia'))+' = '+count(full('Zion')-full('Acadia'))+'. Subtract Zion’s May–July total for 2024 from its 2024 annual count to get '+count(full('Zion')-best[1].values[1])+' visits outside that window.',
    ...best.slice(1).map(r=>'Acadia’s lead over '+r.park+' equals '+count(first.lower)+' − '+count(r.lower)+' = '+count(gap(r))+' visits.'),
    'The attached source guide lists Table 4 of the NPS 2024 statistical abstract for calendar-year totals. '+links['2024'],estimation]);
}
{
  const page=board('How to choose a park and dates for Field Press',
    'Exclude unavailable parks and dates. Choose the largest remaining visit count for the print workshop',
    'Park visits can include the same person on different days. They indicate potential exposure and cannot predict workshop attendance.');
  sentence(page,'Comparison rule','Each cell shows the lower of the 2023 and 2024 recreation visit totals for that park and three-month window.',160,17.5,{h:57,color:muted});
  const matrix=starts.map(s=>[range(s),...parks.map(p=>count(runs.find(r=>r.park===p && r.start===s).lower))]);
  table(page,'Lower three-month recreation visit totals for all 18 park and date combinations',[
    ['Three-month window',...parks],...matrix
  ],{y:214,widths:[379,254,248,287],heights:[46,43,43,43,43,43,43],pt:18,hp:17,pad:18,
     emphasis:(r,c)=>r===4 && c===1,tint:(r,c)=>r===4 && c===1});
  sentence(page,'If park and date choices narrow','Suppose Acadia cannot host and only July and August starts remain.\nGrand Canyon leads for July 1–September 30 with '+count(other.lower)+' visits, '+count(other.lower-secondOther.lower)+' more than Zion for the same dates.',540,17.5,{h:67});
  sentence(page,'Availability and approvals','No park has agreed to host. Confirm a site, approvals, staffing and costs before booking.',614,17.5,{h:41,bold:true,color:pine});
  record(page,['Read across one row when only one opening date works. If a park cannot host, ignore its entire column. If no option remains, the team needs to revisit its constraints before choosing a site.'],
   [scope,dataCredit,yearsRule,
    'The example leaves four combinations. '+alternative.map(r=>r.park+' '+r.season+' has '+count(r.lower)).join(', ')+'. The top two differ by '+count(other.lower-secondOther.lower)+' visits.',
    ...parks.map(p=>p+'. '+starts.map(s=>{
      const w=runs.find(k=>k.park===p && k.start===s);
      return w.season+' had '+count(w.values[0])+' in 2023 and '+count(w.values[1])+' in 2024. Use '+count(w.lower)+'.';
    }).join(' ')),countsCredit,estimation]);
}
assert.equal(deck.presentation.slides.items.length,5);
assert.equal(citations.size,5);
assert.equal(headings.length,13);
const chartSources=Object.fromEntries(years.map((year,idx)=>['ppt/slides/charts/chart'+(idx+1)+'.xml',
  'National Park Service, IRMA. Monthly recreation visits in '+year+' from visits.csv. '+parks.map(p=>p+' E'+raw.get(key(p,year,1)).row+':E'+raw.get(key(p,year,12)).row).join(', ')+'. Each category is a month.']));
await finish(deck,destination,{
  explicitTotalSlideCount:5,
  requiredNativeTableOwnerSlides:[2,4,5],requiredNativeChartOwnerSlides:[3],
  materializeLiteralChartWorkbooks:true,chartSources,
  layoutArgs:['--cover-role','cover']
});
const pptx=path.join(destination,'out','deck.pptx');
const evidence=JSON.parse(execFileSync('python3',[path.join(helpers,'scripts','check_chart_data.py'),pptx],{encoding:'utf8'}));
assert.equal(evidence.status,'compared');
assert.equal(evidence.charts.length,2);
for(const item of evidence.charts) assert(item.matched_cells>=72 && item.slide===3);
console.log('Matched all six series and month labels against the embedded spreadsheets.');
