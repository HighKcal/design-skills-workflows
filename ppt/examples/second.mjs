import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createDeck, box, quiet, finish } from '../tools/engine.mjs';

const [out]=process.argv.slice(2);
assert(out && path.resolve(out).startsWith(path.resolve('.work')+path.sep),
  'Give a new subdirectory of ppt/.work for this five-slide example.');
const font='Nimbus Sans Narrow';
const file=s=>fs.readFile('runs/0013/frozen/brief/'+s,'utf8');
const cap=Array.from((await file('release.md')).matchAll(/`{3}text\n(.*)\n(.*)\n`{3}/g),m=>[m[1],m[2]]);
assert.equal(cap.length,2);
const info=(await file('pilot.csv')).trim().split(/\r?\n/).slice(1).map(d=>{let [s,k,v,y]=d.split(',');return {s,k,v:+v,y:+y}});
const deck=createDeck(font);
const {layout,style,text,notes,chart}=deck;
const blue='#0525C5',ink='#141419',paper='#FFF4D8',white='#FFFDF6',butter='#FFF050';
const norm=(pt,c,opts={})=>style(pt,c,{wrap:'none',verticalAlignment:'middle',...opts});
const place=(s,n,v,r,pt,c,opts={})=>text(s,n,v,box(...r),norm(pt,c,opts));
const loc=(r,pt,c,o={},role='title')=>[box(...r),norm(pt,c,o),role];
const hot=(shape,str,color)=>{shape.text.get(str).color=color;};
const bold={bold:true},end={alignment:'right'};
const example='Second Line, release.md, “What changes”. The examples show two settings. The test used a short scene and a content question.';
const law='Second Line, release.md, “Pilot rule”. The council chooses one setting for the next pilot on both devices.';
const raw='Second Line, pilot.csv, rows 2–5, and release.md, “What we measured”. The viewer and correct counts are illustrative.';
const frame=layout('Second Line',{
 Title:loc([46,20,380,58],28,ink,bold),
 Edition:loc([455,22,779,55],18,ink,end,'subtitle')
});
function setFrame(s,fg){for (const p of s.placeholders.items)p.text.style={color:fg}}

// Rerun the arithmetic before using the fixed editorial text and examples below.
const rawRates=['Flow','Cue'].map(name=>{
 const group=info.filter(d=>d.s===name);
 const [p,t]=['Phone','TV'].map(device=>group.find(d=>d.k===device));
 const total=p.v+t.v,count=p.y+t.y;
 const phone=p.y*100/p.v,tv=t.y*100/t.v;
 return {name,p,t,total,count,phone,tv,actual:count*100/total,mix:p.v/total,rate:w=>phone*w+tv*(1-w)};
});
const [flow,cue]=rawRates;
const gap=r=>cue.rate(r)-flow.rate(r);
assert.deepEqual(rawRates.map(d=>[d.actual,d.rate(.75)]),[[92.8,84],[87.6,88]]);
assert.deepEqual([gap(0),gap(.25),gap(.50),gap(.75),gap(1)],[-2,0,2,4,6]);
const lab=(s,n,val,x,w,c)=>place(s,n,val,[x,343,w,48],20,c,bold);

// Keep the unit of the bars distinct from the rates in the table.
function results(model){
 const bg=model?blue:paper, fg=model?paper:ink, hi=model?butter:blue;
 const s=frame(bg,{Title:'Second Line',Edition:model?'Pilot forecast':'Illustrative test results'});
 setFrame(s,fg);
 const delta=model?gap(.75):cue.actual-flow.actual;
 place(s,'Score',delta<0?'−'+Math.abs(delta).toFixed(1):'+'+delta.toFixed(1),[33,65,471,215],148,hi,bold);
 place(s,'Score unit','percentage points',[50,261,429,51],26,hi,bold);
 place(s,'Claim',model?'Cue leads at the forecast mix':'Cue trails Flow in the raw totals',[511,95,742,92],40,fg,bold);
 place(s,'Description',model?'We expect 75% of viewers on phones and 25% on TV.\nWe use those weights for both settings.':'Phone viewers were less accurate than TV viewers.\nThey made up 20% of Flow viewers and 80% of Cue viewers.',[515,182,735,115],22,fg,{lineSpacing:1.10});
 lab(s,'Audience',model?'Phone share for both settings':'Phone share of each group',47,427,fg);
 // Category bar charts plot the first category at the bottom.
 const series=rawRates.slice().reverse();
 chart(s,'bar',{
   position:box(40,405,410,170),hasLegend:false,titlePlacement:'none',
   categories:series.map(d=>d.name),
   series:[{name:'Share watching on phones',values:series.map(d=>model ? 0.75 : d.mix),valuesFormatCode:'0%',fill:hi,line:quiet}],
   barOptions:{direction:'bar',grouping:'clustered',varyColors:false,gapWidth:50},
   chartFill:bg,chartLine:quiet,plotAreaFill:bg,plotAreaLine:quiet,
   xAxis:{visible:true,tickLabelPosition:'low',line:quiet,majorGridlines:null,minorGridlines:null,
     textStyle:{typeface:font,fontSize:'20pt',bold:true,fill:fg}},
   yAxis:{min:0,max:1,numberFormatCode:'0%',line:quiet,visible:false,tickLabelPosition:'none',
     majorGridlines:null,minorGridlines:null},
   dataLabels:{visible:true,showValue:true,position:'outEnd',showLegendKey:false,showCategoryName:false,
     showSeriesName:false,showPercent:false,showBubbleSize:false,showLeaderLines:false,
     numberFormatCode:'0%',numberFormatSourceLinked:false,textStyle:{typeface:font,fontSize:'18pt',fill:fg,bold:true}}
 });
 const rows=[[model?'Forecast':'Correct answers','Phone','TV','Overall'],...rawRates.map(d=>model?
  [d.name,'0.75 × '+d.phone+'%','+ 0.25 × '+d.tv+'%','= '+d.rate(.75)+'%']:
  [d.name,d.p.y+'/'+d.p.v+'  '+d.phone+'%',d.t.y+'/'+d.t.v+'  '+d.tv+'%',d.count+'/'+d.total+'  '+d.actual+'%'])];
 const tab=s.tables.add({rows:3,columns:4,values:rows,...box(486,337,747,241),columnWidths:[170,177,176,224]});
 tab.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
 const rule={style:'solid',fill:fg,width:1.25};
 for(const [r,line] of rows.entries()){
  tab.rows[r].height=[65,88,88][r];
  for (const [c]of line.entries()){
   const cell=tab.getCell(r,c);
   cell.fill=bg;
   cell.anchor='center';
   cell.margins={left:0,right:0,top:0,bottom:0};
   cell.borders={left:quiet,right:quiet,top:r?rule:quiet,bottom:r===2?quiet:rule};
   cell.text.style=norm(r===0?19:c===3?(model?29:20.5):19.5,c===3&&r?hi:fg,{bold:!r||c===0||c===3,alignment:c===0?'left':'right'});
  }
 }
 const bottom=model?'We assume the rates on each device hold. Cue gains 6 points on phones and loses 2 on TV.\nCue’s rates of 86% and 94% clear the 80% minimum. Its 4-point lead beats the required 2.':'Each viewer in this convenience sample saw one scene and answered one question about it.\nThe results cannot tell us what viewers prefer or whether the line break caused the gap.';
 place(s,'Reading',bottom,[48,600,1192,99],19,fg,{lineSpacing:1.09});
 notes(s,[],model?[law,raw,'Assume that within-device correct-answer rates hold for a 75% phone and 25% TV mix. Forecast rates are sums of the weighted device rates.']:[raw,'Each setting had 500 viewers. Flow had 100 phone viewers, Cue had 400.']);
}

function choice(i){
 const title=i?'Cue':'Flow',bg=i?blue:paper,hi=i?butter:blue,fg=i?white:ink;
 const s=frame(bg,{Title:'Second Line',Edition:i?'English subtitle example, pilot proposal':'English subtitle example, current setting'});
 setFrame(s,fg);
  place(s,'Setting',title,[43,82,466,138],82,hi,bold);
  place(s,'Role',i?'Use Cue on phones and TV.':'Our current setting balances line lengths.',[542,86,687,75],28,fg,bold);
  place(s,'Choice',i?'Cue keeps the time clause on one line.':'Words, type size and time on screen stay the same.',[542,156,688,50],22,fg);
  // Reserve one word's width on the second line of Flow. The two examples
  // are real paragraphs. The first indent is in EMUs at this font and size.
  const a=place(s,'Sample',[{runs:[cap[i][0]]},{marginLeft:i?0:Math.round(288.2*9525),runs:[cap[i][1]]}],[47,236,1190,340],93,fg,{...bold,lineSpacing:.94});
  hot(a,'when',hi);
  place(s,'Detail',i?'We need a 2-point gain in accuracy. That takes at least 50% of viewers on phones. We expect 75%.':'We must pick one setting for both devices. Only the line break changes in these examples.',[48,594,1192,80],21,fg);
 notes(s,[],i?[example,law,raw,'We project 88% for Cue and 84% for Flow at the 75% phone forecast.']:[example]);
}

function release(){
 const fg=paper,hi=butter,bg=ink;
 const s=frame(bg,{Title:'Second Line',Edition:'Pilot build lock on 12 March'});
 setFrame(s,fg);
 const h=place(s,'Final subtitle','Use Cue on both devices\nwhen at least half watch on phones.',[45,76,1192,236],59,fg,{bold:true,lineSpacing:1});
 hot(h,'when',hi);hot(h,'at least half',hi);
 place(s,'Threshold','50%',[28,318,510,308],200,hi,bold);
 place(s,'Threshold label','of viewers on phones',[48,606,471,69],32,hi,bold);
 place(s,'Owner','Rin checks the unrounded forecast.',[535,333,702,66],28,fg,bold);
 place(s,'Threshold test','Cue clears 80% on each device. With half on phones,\nit leads 90% to 88%, exactly the 2 points required.',[537,405,708,90],21,fg);
 place(s,'Lower condition','Below half, keep Flow for the pilot.',[535,504,704,66],28,hi,bold);
 place(s,'Counterexample','At 49%, Cue leads by just 1.92 percentage points.\nFor a phone share p from 0 to 1, its lead is 8p − 2 points.',[537,577,704,96],21,fg);
 notes(s,[],[law,raw,'Within-device rates for Cue are 86% and 94%. At the forecast phone share p, the gap in percentage points is 6p − 2(1 − p), or 8p − 2. The gap is at least 2 when p is at least 0.5. The two rates tie at p = 0.25.']);
}

choice(0);
choice(1);
results(false);
results(true);
release();

await finish(deck,out,{
  explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[3,4],requiredNativeChartOwnerSlides:[3,4],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':raw+' Phone viewers divided by all viewers for each setting.',
   'ppt/slides/charts/chart2.xml':law+' The phone forecast is 75% in both groups.'}
 });
execFileSync('python3',['tools/render.py',path.join(out,'out/deck.pptx'),path.join(out,'actual')],{stdio:'inherit'});
