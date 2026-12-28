import path from 'node:path';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [output,source,resources]=process.argv.slice(2);
if (!output || !source || !resources) throw Error('Supply output, brief and resource directories.');
const {createDeck,finish,box,quiet}=await import(path.resolve('tools/engine.mjs'));
const read = file => fs.readFile(path.join(source,file),'utf8');
const [release,csv] = await Promise.all(['release.md','pilot.csv'].map(read));
const examples = Array.from(release.matchAll(/`{3}text\r?\n([^\r\n]+)\r?\n([^\r\n]+)\r?\n`{3}/g),m=>[m[1],m[2]]);
assert.equal(examples.length,2);
assert.equal(examples[0].join(' '),examples[1].join(' '));
const rows = csv.trim().split(/\r?\n/).slice(1).map(row=>{
  const [setting,device,n,hits]=row.split(',');
  return {setting,device,n:+n,hits:+hits};
});
function score(setting,device) {
  const group = rows.filter(d=> d.setting===setting && (!device || d.device===device));
  const n=group.reduce((s,d)=>s+d.n,0), hits=group.reduce((s,d)=>s+d.hits,0);
  return {hits,n,pct:100*hits/n};
}
const tableData = ['Phone','TV',null].map(device=>({device:device??'Overall',flow:score('Flow',device),cue:score('Cue',device)}));
const [phone,tv,both]=tableData;
const forecast=75, minimum=80, target=2;
const adjusted=(s,p)=> (p*phone[s].pct+(100-p)*tv[s].pct)/100;
const gap=p=>adjusted('cue',p)-adjusted('flow',p);
const threshold=(target-gap(0))*100/(gap(100)-gap(0));
const recommended=p=> Math.min(phone.cue.pct,tv.cue.pct)>=minimum && gap(p)>=target;
assert.deepEqual([adjusted('flow',25), adjusted('cue',25)], [92,92]);
assert.deepEqual([gap(0),gap(100),gap(forecast),threshold],[-2,6,4,50]);
assert.ok(!recommended(49.99) && recommended(threshold) && recommended(forecast));
assert.deepEqual([both.flow.pct,both.cue.pct,tv.flow.n/both.flow.n,tv.cue.n/both.cue.n],[92.8,87.6,0.8,0.2]);
const font='Noto Serif Display';
const deck=createDeck(font);
const {layout,text,style,chart,notes}=deck;
const blue='#160F38',cream='#FFF5D9',pink='#FFA4B8',gold='#FFDC5A',wine='#8F1944',paper='#FFF5DF',rose='#FFD8DC';
const bold={bold:true}, display={italic:true,bold:true},right={alignment:'right'};
const set=(slide,name,contents,frame,pt,ink,opts={})=>text(slide,name,contents,box(...frame),style(pt,ink,{wrap:'none',...opts}));
const italicWord=(shape,word,ink)=>{
  const span=shape.text.get(word);
  span.italic=true;
  span.color=ink;
};
const scene=layout('Subtitle programme',{
  Title:[box(56,24,580,94),style(41,cream,display)],
  Section:[box(680,52,540,34),style(13,cream,{...right,...bold}),'body'],
  Setting:[box(53,513,407,192),style(104,gold,display),'body'],
});
const evidence=layout('Council evidence',{
  Title:[box(55,24,919,98),style(43,blue,bold)],
  Section:[box(974,53,246,40),style(13,blue,{...right,...bold}),'body'],
  Context:[box(57,124,1167,88),style(20,blue,{lineSpacing:1.05}),'body'],
});
const firstSource='Second Line, release.md, “What changes”. The examples illustrate the settings and do not transcribe the test scene.';
const observationSource='Second Line, pilot.csv, rows 2–5. Each rate divides correct answers by the number of viewers in that group.';
const pilotSource='Second Line, release.md, “Pilot rule”. The forecast applies to both settings.';
for (const [i,pair] of examples.entries()) {
  const old=i===0;
  const setting=old?'Flow':'Cue';
  const slide=scene(blue,{Title:'Second Line',Section:'ENGLISH SUBTITLE PILOT',Setting:setting});
  // The indent reserves the exact width of the moving word. The remaining phrases stay in place across the page turn.
  const sample=set(slide,setting+' example',[{runs:[pair[0]]},{marginLeft:old?271*9525:0,runs:[pair[1]]}],
    [53,183,1170,293],75,cream,{lineSpacing:0.97});
  italicWord(sample,'when',pink);
  set(slide,'Setting description',old?'Our current setting balances line lengths.':'Use Cue on phones and TVs for the next pilot.',
    [465,546,755,46],20.5,cream,{...right,...bold});
  set(slide,'Reading note',old?'Follow “when” to the next page.':'Cue keeps “when” with the rest of its clause.',
    [465,593,755,46],20,cream,right);
  set(slide,'Example scope',old?'Subtitle example from the release note':'The words, type size and time on screen stay the same.',
    [465,650,755,39],14.5,pink,{...right,italic:true});
  notes(slide,[],old?[firstSource]:[firstSource,pilotSource,observationSource,'For the forecast audience, Cue scores 88% and Flow scores 84%. Cue also exceeds 80% on each device.']);
}
{
  const slide=evidence(paper,{Title:'Flow leads in the sample',Section:'ILLUSTRATIVE DATA',
    Context:'TV viewers answered correctly more often with both settings.\nThey made up 80% of Flow’s audience and only 20% of Cue’s.'});
  italicWord(slide.placeholders.items[0],'Flow',wine);
  const vals=[['Device','Flow correct','Flow rate','Cue correct','Cue rate','Cue − Flow']];
  for(const {device,flow:f,cue:c} of tableData) {
    const delta=(c.hits*f.n-f.hits*c.n)*100/(c.n*f.n);
    vals.push([device,f.hits+' of '+f.n,f.pct+'%',c.hits+' of '+c.n,c.pct+'%',(delta>0?'+':'−')+Math.abs(delta)+' pp']);
  }
  const heights=[56,75,75,82],w=[158,197,166,227,166,250];
  const table=slide.tables.add({rows:4,columns:6,values:vals,...box(56,229,1164,288),columnWidths:w});
  table.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
  const rule={style:'solid',fill:blue,width:1.45};
  for (const [r,row] of vals.entries()) {
    table.rows[r].height=heights[r];
    for (const [c] of row.entries()) {
      const cell=table.getCell(r,c);
      const amount=c===2||c===4||c===5;
      const ink=r===0?blue:c===5?wine:blue;
      const pt=r===0?17:amount?24:c===0?20:18;
      cell.fill=paper;
      cell.margins={left:0,right:0,top:0,bottom:0};
      cell.anchor='center';
      cell.borders={left:quiet,right:quiet,top:r===1||r===3?rule:quiet,bottom:r===0||r===2?rule:quiet};
      cell.text.style=style(pt,ink,{alignment:c===0?'left':'right',verticalAlignment:'middle',bold:!r||r===3||amount,italic:!!(r&&c===5)});
    }
  }
  set(slide,'Unit','pp means percentage points.',[57,524,1164,31],14,blue,{...right,italic:true});
  set(slide,'Test scope','Each viewer in this convenience sample saw one scene with one setting and answered one question.\nThe results cannot establish viewer preference or show that the line break caused the gap.',
    [57,591,1165,100],17.5,blue,{wrap:'square'});
  notes(slide,[],[observationSource,'Second Line, release.md, “What we measured”. Each viewer took part once, on one device.','Flow had 400 TV viewers out of 500. Cue had 100 out of 500. The observed overall difference is 87.6% minus 92.8%, or −5.2 percentage points.']);
}
{
  const slide=evidence(rose,{Title:'Cue leads at the forecast mix',Section:'PILOT FORECAST',
    Context:'We expect 75% of viewers on phones and 25% on TV. For both settings,\nwe apply that mix and assume the observed rates on each device hold.'});
  italicWord(slide.placeholders.items[0],'Cue',wine);
  const xs=[0,25,50,75,100], f=pt=>({typeface:font,fontSize:pt+'pt',fill:blue});
  const series=[{name:'Cue minus Flow (pp)',values:xs.map(gap),line:{style:'solid',width:5.5,fill:blue},marker:{symbol:'circle',size:10,fill:blue}},
    {name:'Minimum lead (pp)',values:xs.map(()=>target),line:{style:'dashed',width:3.5,fill:wine},marker:{symbol:'none'}}];
  chart(slide,'line',{
    position:box(43,233,632,343),categories:xs.map(p=>p+'%'),series,
    chartFill:rose,plotAreaFill:rose,chartLine:quiet,plotAreaLine:quiet,
    hasLegend:true,legend:{position:'top',overlay:false,textStyle:{...f(14),bold:true}},
    lineOptions:{smooth:false,grouping:'standard'},
    xAxis:{visible:true,tickLabelPosition:'low',labelOffsetPercent:145,textStyle:f(14),majorGridlines:null,line:quiet},
    yAxis:{visible:true,min:-2,max:6,majorUnit:2,tickLabelPosition:'low',textStyle:f(14),numberFormatCode:'0;-0;0',line:quiet,
      majorGridlines:{style:'solid',width:1,fill:'#CA9DAF'}},
  });
  set(slide,'Shared forecast','Share of viewers on phones',[51,584,640,46],16,blue,{alignment:'center',italic:true});
  set(slide,'Panel heading','At least 80% on each device',[727,230,495,56],23,blue,display);
  set(slide,'Device test','Cue meets Rin’s minimum with 86% on\nphones and 94% on TV.',[728,292,497,81],17.5,blue);
  set(slide,'Panel heading','Cue leads by 4 percentage points',[727,390,505,56],22,blue,display);
  const calculation=(name,key,y)=>{
    set(slide,name+' name',name,[728,y,73,43],17.5,blue,bold);
    set(slide,name+' calculation','0.75 × '+phone[key].pct+'% + 0.25 × '+tv[key].pct+'%',[810,y,293,43],17.5,blue);
    set(slide,name+' forecast','= '+adjusted(key,forecast)+'%',[1106,y-4,114,50],20,wine,{...right,...bold});
  };
  calculation('Flow','flow',465);
  calculation('Cue','cue',510);
  set(slide,'Lead test','Rin requires a lead of at least 2 points.',[727,575,500,49],17,blue);
  set(slide,'Linear interpolation','For phone share p from 0 to 1, Cue’s lead is 6p − 2(1 − p) = 8p − 2 percentage points. At p = 0.25, both score 92%.',[58,647,1166,50],17,blue,{italic:true});
  notes(slide,[],[observationSource,pilotSource,'The chart shows Cue’s correct-answer rate minus Flow’s, in percentage points. Cue leads by 6 points on phones and trails by 2 on TV. At 25% phone share the two rates tie. At 50%, Cue first reaches the required 2-point lead.']);
}
{
  const close=layout('Build lock',{
    Title:[box(56,24,580,94),style(41,cream,display)],
    Section:[box(680,52,540,34),style(13,cream,{...right,...bold}),'body'],
  });
  const slide=close(blue,{Title:'Second Line',Section:'PILOT BUILD LOCK'});
  const final=set(slide,'Pilot decision','Choose Cue\nwhen at least half watch on phones.',[53,181,1171,274],50,cream,{lineSpacing:1.03});
  final.text.get('Choose Cue').fontSize=100;
  italicWord(final,'when',pink);
  set(slide,'Release date','12 March',[50,539,509,153],77,gold,display);
  set(slide,'Build lock action','Rin will recheck the forecast at build lock.',[560,503,660,45],20,cream,{...right,...bold});
  set(slide,'Inclusive threshold','At 50%, Cue leads by exactly 2 percentage points.\nBelow 50%, keep Flow. Use unrounded rates.',[558,565,663,77],18,cream,right);
  set(slide,'Approval scope','One setting covers both devices for this pilot only.',[558,650,663,39],14.5,pink,{...right,italic:true});
  notes(slide,[],[pilotSource,observationSource,'With both device rates above the minimum, solve 8p − 2 ≥ 2. At p = 0.50, Cue scores 90% and Flow 88%. For any phone share below 50%, Cue misses the required lead.']);
}
await finish(deck,output,{
  explicitTotalSlideCount:5,
  requiredNativeTableOwnerSlides:[3],
  requiredNativeChartOwnerSlides:[4],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Second Line, pilot.csv rows 2–5 and release.md, Pilot rule. Categories show phone share. Values show Cue minus Flow and the required lead in percentage points.'},
});
execFileSync('python3',['tools/render.py',path.join(output,'out','deck.pptx'),path.join(output,'actual')],{stdio:'inherit'});
