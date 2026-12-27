import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const {splitEvidencePanels,addPanelHeading}=await import(path.join(process.env.SKILL_DIR,'container_tools','evidence_panels.mjs'));
const [destination,evidence,utilities]=process.argv.slice(2);
assert(destination && evidence && utilities);
const input=filename=>fs.readFile(path.join(evidence,filename),'utf8');
const [csv,source,brief]=await Promise.all(['visits.csv','source.md','request.md'].map(input));
assert(brief.includes('five slides including the cover'));
assert(brief.includes('three consecutive calendar months'));
const urls=[...source.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g)];
const url=Object.fromEntries(urls.map(match=>[match[1],match[2]]));
assert(url['IRMA public visitation report'] && url['NPS counting definitions'] && url['Counting methods and estimates']);

const names={ACAD:'Acadia',ZION:'Zion',GRCA:'Grand Canyon'};
const parks=Object.keys(names), years=[2023,2024], starts=[4,5,6,7,8,9];
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const monthsShort=months.map(m=>m.slice(0,3));
const rows=csv.trim().split(/\r?\n/);
assert.equal(rows.shift(),'park_code,park_name,year,month,recreation_visits');
assert.equal(rows.length,72);
const data=new Map(),sourceRows={};
rows.forEach((row,index)=>{
  const [code,name,year,month,count]=row.split(',');
  assert.equal(names[code]+' NP',name);
  assert(years.includes(+year) && +month>=1 && +month<=12);
  assert(/^\d+$/.test(count));
  const key=[code,year,month].join('/');
  assert(!data.has(key));
  data.set(key,+count);
  (sourceRows[code+year]??=[]).push(index+2);
});
function value(park,year,month){
  const number=data.get([park,year,month].join('/'));
  assert(Number.isSafeInteger(number));
  return number;
}
const sum=list=>list.reduce((total,n)=>total+n,0);
const fmt=n=>n.toLocaleString('en-US');
const digits=(part,whole,n=1)=>(100*part/whole).toFixed(n)+'%';
const series=(p,y)=>months.map((_,i)=>value(p,y,i+1));
const annual=(p,y)=>sum(series(p,y));
const windowTotal=(p,y,m)=>sum(series(p,y).slice(m-1,m+2));
const options=parks.flatMap(p=>starts.map(m=>{
  const [early,late]=years.map(year=>windowTotal(p,year,m));
  const score=Math.min(early,late);
  const endDay=new Date(Date.UTC(2024,m+2,0)).getUTCDate();
  const dates=labels=>labels[m-1]+' 1 to '+labels[m+1]+' '+endDay;
  return {p,m,early,late,score,dates:dates(months),short:dates(monthsShort)};
})).sort((a,b)=>b.score-a.score);
const option=(p,m)=>options.find(o=>o.p===p && o.m===m);
const [top,next]=options;
const best=parks.map(p=>options.find(o=>o.p===p));
const [acadia,zion,canyon]=best;
const gap=opt=>top.score-opt.score;
const yearGap=annual('ZION',2024)-annual('ACAD',2024);
const runnerGap=gap(next);
const zionOutside=annual('ZION',2024)-zion.late;
const share=(p,y)=>digits(windowTotal(p,y,top.m),annual(p,y),0);
assert.equal(options.length,18);
assert.deepEqual([top.p,top.m,next.p,next.m],['ACAD',7,'ACAD',6]);
assert.deepEqual(best.map(({m})=>m),[7,5,5]);
assert(annual('ZION',2024)>annual('GRCA',2024) && yearGap>0);
assert.equal(top.early,top.score);
assert.equal(next.early,next.score);
assert.equal(value('ACAD',2023,9)-value('ACAD',2023,6),runnerGap);
assert.equal(share('ACAD',2023),share('ACAD',2024));
assert(parks.slice(1).every(p=>share(p,2023)==='33%' && share(p,2024)==='31%'));

const family='Noto Serif';
const {presentation,fontPolicy,layout,text,style,chart,notes}=createDeck(family);
const paper='#FFFCF4', pine='#103F37', ink='#1C3732', secondary='#365951';
const teal='#006F57', gold='#F5CC6E', mint='#DFEFE7', muted='#455F59';
const rule='#C1D1C7', light='#F1F4E9', cream='#FFF9E8', white='#FFFFFF';
const margin=56, content=1280-2*margin;
const pt=n=>n*4/3;
const bold={bold:true};
const headline=str=>{assert(!/[.]\s*$/.test(str));return str};
const cover=layout('Opening',{
  Organization:[box(68,63,1080,50),style(20,gold,bold),'body'],
  Title:[box(64,166,1160,327),style(71,cream,bold),'title'],
  Subtitle:[box(68,559,1147,91),style(25,cream,{italic:true}),'subtitle']
});
const body=layout('Workshop planning',{
  Title:[box(margin,22,content,71),style(33,pine,bold),'title'],
  Subtitle:[box(margin,99,content,45),style(17.5,secondary),'subtitle'],
  Footnote:[box(margin,651,content,52),style(11,muted,{italic:true}),'footer']
});
const sourceLine='Source data from the National Park Service’s IRMA monthly visitation report, January 2023 to December 2024.';
const limitation='NPS may count a visitor again on a different day. Parkwide visits suggest potential exposure and cannot predict workshop attendance.';
const page=(title,sub,note=limitation)=>body(paper,{
  Title:headline(title),Subtitle:headline(sub),Footnote:note+'\n'+sourceLine
});
const report='National Park Service, IRMA public visitation report, monthly RecreationVisitors for ACAD, ZION and GRCA. '+url['IRMA public visitation report'];
const definition='NPS counting definitions. '+url['NPS counting definitions'];
const methods='NPS counting methods and estimates. '+url['Counting methods and estimates'];
const rules='Field Press planning brief, request.md, paragraphs 1–3. Each run starts on the first day of April through September and lasts three full calendar months.';
const csvSource='visits.csv, A2:E73. Rows 2–25 cover Grand Canyon, 26–49 cover Zion and 50–73 cover Acadia. Column E gives estimated recreation visits.';
const notesExpected=[];
function addNotes(slide,cues,sources){
  notes(slide,cues,sources);
  notesExpected.push(['Notes',...cues,'','','Sources',...sources].join('\n'));
}
function panel(slide,frame,head,detail){
  const {heading}=addPanelHeading(slide,{
    title:headline(head),...frame,height:38,treatment:'ruled',
    textStyle:style(19,pine),ruleColor:'#709B89',ruleWidth:1.4
  });
  heading.name='Panel heading';
  text(slide,'Explanation',detail,box(frame.left,frame.top+50,frame.width,frame.height-50),style(17,ink));
}
const nativeTables=[];
function evidenceTable(slide,n,values,widths,heights,{left=[0],headerPt=16,bodyPt=18,pad=16,mark=()=>'',name}={}){
  assert.equal(sum(widths),content);
  assert.equal(heights.length,values.length);
  assert(values.every(r=>r.length===widths.length));
  const table=slide.tables.add({rows:values.length,columns:widths.length,left:margin,top:167,width:content,height:sum(heights),values,columnWidths:widths});
  table.name=name;
  table.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
  const hairline={style:'solid',width:1,fill:rule};
  const bottom={style:'solid',width:1.4,fill:'#82A698'};
  values.forEach((row,i)=>{
    table.rows[i].height=heights[i];
    row.forEach((_,j)=>{
      const cell=table.getCell(i,j);
      const role=mark(i,j);
      const header=i===0, main=role==='main', pick=role==='pick', rival=role==='rival';
      const shade=header?pine:main?teal:pick?mint:rival?'#F9E7C2':i%2?paper:light;
      cell.fill=shade;
      cell.borders={left:quiet,right:quiet,top:quiet,bottom:i===values.length-1?bottom:header?quiet:hairline};
      cell.margins={left:pad,right:pad,top:2,bottom:2};
      cell.anchor='center';
      cell.text.style=style(header?headerPt:bodyPt,header||main?white:pick?pine:rival?'#744204':ink,{
        bold:header||main||pick||rival||(!header && j===0),
        alignment:left.includes(j)?'left':'right',verticalAlignment:'middle'
      });
    });
  });
  nativeTables.push({n,values});
  return table;
}

{
  const slide=cover(pine,{
    Organization:'FIELD PRESS',
    Title:headline('Where should we take\nour print workshop?'),
    Subtitle:headline('Three months at Acadia, Zion or Grand Canyon')
  });
  addNotes(slide,[
    'Which national park should Field Press approach first for the traveling workshop, and which dates should we request?',
    'The directors can authorize an inquiry. Field Press has no agreement with any park.'
  ],[rules,'source.md, final paragraph. Field Press and its program are hypothetical.']);
}
{
  const slide=page('Ask Acadia to host from '+top.dates,
    'We ranked 18 options by the lower of their 2023 and 2024 three-month recreation visit totals');
  evidenceTable(slide,2,[
    ['Acadia dates','2023 visits','2024 visits','Lower total'],
    ...[top,next].map(o=>[o.dates,fmt(o.early),fmt(o.late),fmt(o.score)])
  ],[418,242,242,266],[58,72,72],{
    name:'Acadia’s two strongest windows',headerPt:17,bodyPt:19,pad:20,
    mark:(i,j)=>i===1?(j===3?'main':'pick'):''
  });
  const frames=splitEvidencePanels(box(margin,414,content,221),{gap:50});
  panel(slide,frames.primary,'A June start trails by '+fmt(runnerGap)+' visits',
    'June 1 ranks second, '+digits(runnerGap,top.score)+' behind July 1. Both totals were lower in 2023, when June drew '+fmt(value('ACAD',2023,6))+' visits and September drew '+fmt(value('ACAD',2023,9))+'.');
  panel(slide,frames.supporting[0],'No park has agreed to host',
    'Check dates, approvals, staffing and costs. Find out how many visitors would pass the proposed site before committing to a park.');
  addNotes(slide,[
    'July and August belong to both windows. The decision turns on whether to include June or September.',
    'September also outdrew June in 2024, by '+fmt(value('ACAD',2024,9)-value('ACAD',2024,6))+' visits. The same window leads in both years.'
  ],[
    rules,report,
    'visits.csv, Acadia, E55:E58 and E67:E70. For each window, sum the three months separately in each year. Compare the lower totals across all 18 options.',
    ...[top,next].map(o=>o.dates+'. '+years.map(y=>y+' had '+series(o.p,y).slice(o.m-1,o.m+2).map(fmt).join(' + ')+' = '+fmt(windowTotal(o.p,y,o.m))+' visits.').join(' ')),
    'Difference between the two lower totals. '+fmt(top.score)+' − '+fmt(next.score)+' = '+fmt(runnerGap)+' visits. Dividing by '+fmt(top.score)+' gives '+digits(runnerGap,top.score)+' to one decimal place.',
    'source.md, paragraphs 2–3. NPS estimates permit repeat visits on different days. The figures give no estimate of foot traffic at a workshop site.',definition
  ]);
}
const chartSources={};
{
  const slide=page('Acadia drew over half its visits in three months',
    'July to September accounted for '+share('ACAD',2023)+' of visits at Acadia each year and 31% to 33% at the other parks',
    'NPS counting methods can vary by park. Someone who visits on two different days can account for two recreation visits.');
  const frames=splitEvidencePanels(box(44,151,1192,470),{gap:28});
  const chartFace=(size,strong=false)=>({typeface:family,fontSize:pt(size),fill:pine,bold:strong});
  const seriesStyle=[
    {color:teal,marker:'circle',width:4.6,style:'solid'},
    {color:'#B6541B',marker:'diamond',width:3.1,style:'dashed'},
    {color:'#345783',marker:'square',width:2.8,style:'dotted'}
  ];
  years.forEach((year,yi)=>{
    let heading=headline('Monthly recreation visits in '+year);
    const plot=chart(slide,'line',{
      position:yi===0?frames.primary:frames.supporting[0],
      title:heading,titlePlacement:'aboveChart',titleTextStyle:chartFace(17,true),
      chartFill:paper,plotAreaFill:paper,chartLine:quiet,plotAreaLine:quiet,
      categories:monthsShort,hasLegend:true,
      lineOptions:{grouping:'standard',smooth:false,varyColors:false},
      legend:{position:'top',overlay:false,textStyle:chartFace(12),line:quiet},
      xAxis:{visible:true,position:'bottom',textStyle:chartFace(11),majorGridlines:null,minorGridlines:null,line:{style:'solid',width:1,fill:'#749388'}},
      yAxis:{visible:true,position:'left',numberFormatCode:'#,##0',min:0,max:900000,majorUnit:200000,
        majorGridlines:{style:'solid',width:1,fill:'#CED8CA'},minorGridlines:null,line:quiet,textStyle:chartFace(11)},
      series:parks.map((p,i)=>{
        const {color,marker,width,style:lineStyle}=seriesStyle[i];
        return {name:names[p],categories:monthsShort,values:series(p,year),valuesFormatCode:'#,##0',
          line:{style:lineStyle,fill:color,width},fill:color,
          marker:{symbol:marker,fill:color,size:i===0?7:6},smooth:false};
      })
    });
    plot.name=heading;
    const rowsUsed=parks.map(p=>{
      const ids=sourceRows[p+year];
      return p+' E'+ids[0]+':E'+ids.at(-1);
    });
    chartSources['ppt/slides/charts/chart'+(yi+1)+'.xml']='NPS IRMA monthly recreation visits, '+year+', January to December. visits.csv, '+rowsUsed.join(', ')+'. Unit is recreation visits.';
  });
  addNotes(slide,[
    'Acadia’s peak came in August in both years. At Zion and Grand Canyon, the monthly curves stay flatter between spring and early fall.',
    'A summer workshop can coincide with a much larger share of Acadia’s annual traffic. The comparison rule still uses visit counts.'
  ],[report,csvSource,
    'Each percentage divides July through September recreation visits by the same park’s full calendar year, rounded to the nearest whole percent.',
    ...years.map(y=>y+'. '+parks.map(p=>names[p]+' had '+fmt(windowTotal(p,y,7))+' out of '+fmt(annual(p,y))+' visits ('+share(p,y)+').').join(' ')),
    definition,methods]);
}
{
  const slide=page('Zion led in 2024, but Acadia has the best window',
    'Zion drew '+fmt(yearGap)+' more visits than Acadia over the year, including nine months outside the workshop',
    'The lower total is the smaller of the two three-month visit counts. NPS counting methods can vary among parks.');
  evidenceTable(slide,4,[
    ['Park','All of 2024','Best dates','2023 window','2024 window','Lower total'],
    ...best.map(o=>[names[o.p],fmt(annual(o.p,2024)),o.short,fmt(o.early),fmt(o.late),fmt(o.score)])
  ],[204,173,219,187,187,198],[58,66,66,66],{
    name:'Best workshop dates and annual recreation visits',left:[0,2],headerPt:16,bodyPt:17,pad:12,
    mark:(i,j)=>i===1&&j===5?'main':i===2&&j===1?'rival':i===1&&j===2?'pick':''
  });
  const frames=splitEvidencePanels(box(margin,458,content,181),{gap:50});
  panel(slide,frames.primary,'If Acadia is unavailable',
    'Ask Zion about May through July. Using the lower totals, Acadia leads Zion by '+fmt(gap(zion))+' visits and Grand Canyon by '+fmt(gap(canyon))+'.');
  panel(slide,frames.supporting[0],'Why the annual ranking changes',
    'Zion drew '+digits(zionOutside,annual('ZION',2024),0)+' of its 2024 visits outside May through July. Even in 2024 alone, Acadia’s best window led Zion’s by '+fmt(acadia.late-zion.late)+' visits.');
  addNotes(slide,[
    'The annual argument counts nine months that a three-month workshop would miss. For each park, the table uses its strongest eligible dates under the same two-year rule.'
  ],[report,csvSource,
    'For the annual ranking, sum January through December 2024. '+parks.map(p=>names[p]+' had '+fmt(annual(p,2024))+' visits.').join(' '),
    'Zion recorded '+fmt(zionOutside)+' visits outside May to July in 2024. Dividing by '+fmt(annual('ZION',2024))+' visits for the year gives '+digits(zionOutside,annual('ZION',2024),0)+' to the nearest whole percent.',
    'Annual lead. '+fmt(annual('ZION',2024))+' − '+fmt(annual('ACAD',2024))+' = '+fmt(yearGap)+'.',
    ...best.map(o=>names[o.p]+', '+o.dates+'. The lower total is '+fmt(o.score)+' from '+(o.score===o.early?2023:2024)+'. The difference from Acadia is '+fmt(gap(o))+' visits.'),
    'Comparing those dates in 2024 alone gives '+fmt(acadia.late)+' − '+fmt(zion.late)+' = '+fmt(acadia.late-zion.late)+' visits.',methods]);
}
{
  const slide=page('Field Press print workshop options by park',
    'Skip unavailable parks or dates. Choose the highest remaining count for the full three months',
    'No park has agreed to host. Confirm dates and approvals. Park counts include repeat visits on different days and cannot predict workshop turnout.');
  evidenceTable(slide,5,[
    ['Workshop dates',...parks.map(p=>names[p])],
    ...starts.map(m=>[option('ACAD',m).dates,...parks.map(p=>fmt(option(p,m).score))])
  ],[434,228,228,278],[51,51,51,51,51,51,51],{
    name:'Three-month recreation visits for all 18 options',headerPt:17,bodyPt:17.5,pad:18,
    mark:(i,j)=>i===starts.indexOf(top.m)+1&&j===parks.indexOf(top.p)+1?'main':''
  });
  text(slide,'How to read the counts',
    'Each count is the lower of the 2023 and 2024 recreation visit totals for that park and window.',
    box(margin,549,content,45),style(17,ink));
  text(slide,'Example if July is unavailable',
    'If only the July 1 start is unavailable, ask Acadia to host from '+next.dates+' ('+fmt(next.score)+' visits).',
    box(margin,595,content,48),style(16.5,pine,{italic:true}));
  addNotes(slide,[
    'Use the table for the traveling print workshop even if several dates or parks fall through. A park must be available for the entire period.',
    'If Acadia cannot host at all, the highest remaining count belongs to Zion from '+zion.dates+'. Confirm the venue, staffing, costs and approvals before any commitment.'
  ],[rules,report,csvSource,
    'Sum three consecutive calendar months in 2023, then the same three months in 2024. Take the smaller complete sum for each cell. Compare those 18 integers before rounding.',
    ...parks.map(p=>names[p]+'. In table order, the pairs give 2023 then 2024 visits. '+starts.map(m=>{const o=option(p,m);return months[m-1]+' start, '+fmt(o.early)+' and '+fmt(o.late)+'.';}).join(' ')),
    definition,methods]);
}
const result=await finish({presentation,fontPolicy},destination,{
  explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],
  requiredNativeChartOwnerSlides:[3],requiredNativeTableOwnerSlides:[2,4,5],
  materializeLiteralChartWorkbooks:true,chartSources
});
const inventory=JSON.parse(execFileSync(process.env.RUNTIME_PYTHON,
  [path.join(utilities,'scripts','inspect_deck.py'),result.finalPath,'--json'],{encoding:'utf8'}));
const {slides}=inventory;
assert.equal(slides.length,5);
assert(slides.every(s=>!s.hidden && !s.timing && s.pictures.length===0));
slides.forEach((s,i)=>assert.equal(s.notes[0],notesExpected[i]));
for (const {n,values} of nativeTables) assert.deepEqual(slides[n-1].tables,[values]);
assert.equal(slides[2].charts.length,2);
slides[2].charts.forEach((chart,yi)=>{
  assert(chart.embedded && !chart.external && chartSources[chart.part]);
  assert.equal(chart.series.length,3);
  chart.series.forEach((s,pi)=>{
    assert.deepEqual(s.cat.map(pt=>pt[1]),monthsShort);
    assert.deepEqual(s.val.map(pt=>Number(pt[1])),series(parks[pi],years[yi]));
  });
});
console.log('Verified all five notes bodies, table cells and 72 chart values.');
