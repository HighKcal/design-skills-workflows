import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const [destination, source, resources] = process.argv.slice(2);
assert(destination && source && resources, 'Supply a new destination and both input directories.');
const { createDeck, finish, box, quiet } = await import(path.resolve('tools/engine.mjs'));
const read = name => fs.readFile(path.join(source, name), 'utf8');
const [release, counts] = await Promise.all([read('release.md'), read('pilot.csv')]);
const examples = Object.fromEntries([...release.matchAll(/^(Flow|Cue)\r?\n`{3}text\r?\n([^`]+?)\r?\n`{3}/gm)].map(([, key, value]) => [key, value.replace(/\r/g, '')]));
assert.equal(examples.Flow.split('\n').length, 2);
assert.equal(examples.Cue.split('\n').length, 2);
assert.equal(examples.Flow.replace('\n',' '), examples.Cue.replace('\n',' '));
const measures = counts.trim().split(/\r?\n/).slice(1).map(row => {
  const [setting, device, viewers, correct] = row.split(',');
  return { setting, device, n: Number(viewers), k: Number(correct) };
});
const get = (setting, device) => {
  const subset = measures.filter(row => row.setting === setting && (!device || row.device === device));
  const n = subset.reduce((total,r) => total + r.n, 0);
  const k = subset.reduce((total,r) => total + r.k, 0);
  return {n, k, rate: 100*k/n};
};
const flow = get('Flow','Phone'), tvFlow = get('Flow','TV');
const cue = get('Cue','Phone'), tvCue = get('Cue','TV');
const mix = Number(release.match(/(\d+)% phone viewers/)[1])/100;
const floor = Number(release.match(/at least (\d+)% on each device/)[1]);
const needed = Number(release.match(/at least (\d+) percentage points/)[1]);
const forecast = (phone, tv) => mix*phone.rate + (1-mix)*tv.rate;
const cueRate = forecast(cue,tvCue);
const flowRate = forecast(flow,tvFlow);
const advantage = cueRate - flowRate;
const phoneDelta = cue.rate - flow.rate;
const tvDelta = tvCue.rate - tvFlow.rate;
const lead = p => tvDelta + (phoneDelta-tvDelta)*p;
const threshold = (needed-tvDelta)/(phoneDelta-tvDelta);
const useCue = p => Math.min(cue.rate,tvCue.rate) >= floor && lead(p) >= needed;
assert.deepEqual([cue.rate,tvCue.rate,flow.rate,tvFlow.rate,mix,cueRate,flowRate,threshold,needed,floor],[86,94,80,96,0.75,88,84,0.5,2,80]);
assert.deepEqual([useCue(0),useCue(.49999999),useCue(.5),useCue(mix),useCue(1)],[false,false,true,true,true]);
assert.equal(tvFlow.n / get('Flow').n,.8);
assert.equal(tvCue.n / get('Cue').n,.2);

const family = 'URW Bookman';
const deck = createDeck(family);
const {presentation,layout,style,text,chart,notes} = deck;
const plum = '#340F27', pink = '#FF95C3', cream = '#FFF9E8', red = '#96133E', dim = '#754756';
const b = {bold:true}, i = {italic:true}, bi = {...b,...i};
const frame = (pt, color, opts={}) => style(pt, color, {wrap:'none', ...opts});
const put = (slide, name, value, x,y,w,h, pt, color=plum, extra={}) =>
  text(slide,name,value,box(x,y,w,h),frame(pt,color,extra));
const masthead = color => ({
  'Publication': [box(54,25,343,54), frame(26,color,bi), 'body'],
  'Programme': [box(408,38,464,37), frame(15,color,{alignment:'center'}), 'body'],
  'Section': [box(877,38,349,37), frame(15,color,{alignment:'right'}), 'body']
});
const header = section => ({Publication:'Second Line', Programme:'English subtitle pilot', Section:section});
const releaseSource = 'Second Line release note, “What changes” (release.md). The example illustrates the setting and does not transcribe the test.';
const sampleSource = 'Second Line release note, “What we measured” (release.md), and pilot.csv, rows 2–5.';
const ruleSource = 'Second Line release note, “Pilot rule” (release.md), and pilot.csv, rows 2–5.';

function programme(setting, paper, ink, accent, section, headline, copy) {
  const make = layout(setting+' example',{
    ...masthead(ink),
    Title:[box(50,540,372,176),frame(95,ink,bi)],
    'Panel heading':[box(441,551,790,49),frame(23,ink,b),'body'],
    'Programme note':[box(441,607,792,82),frame(17,ink,{lineSpacing:1.14}),'body']
  });
  const page = make(paper,{...header(section),Title:setting,'Panel heading':headline,'Programme note':copy});
  const example = put(page,'English subtitle example',examples[setting],35,202,1210,268,68,ink,
    {...b,alignment:'center',lineSpacing:0.93});
  const key = example.text.get('when');
  key.color = accent;
  key.italic = true;
  return page;
}
const first = programme('Flow',plum,cream,pink,'Current setting','Flow balances line length',
  'In this example, “when” ends the first line.\nBoth settings use the same words, type size and time on screen.');
notes(first,['The council needs one English subtitle setting for the next pilot. Look at the last word on the first line before turning the page.'],[releaseSource,'Second Line product council request (request.md), opening paragraph.']);
const second = programme('Cue',pink,plum,'#8A0738','Recommendation','Use Cue for the pilot on phones and TVs',
  'Cue moves “when” down to keep the clause together.\nWe project '+cueRate+'% correct with Cue and '+flowRate+'% with Flow.');
notes(second,['The second line now begins with “when”. How much of the pooled result comes from the audiences each setting drew?'],[releaseSource,ruleSource,'At the forecast mix, Cue projects to 88% correct and Flow to 84%. Their difference is 4 percentage points.']);
const evidence = layout('Council evidence',{
  ...masthead(plum),
  Title:[box(54,109,1176,73),frame(36,plum,b)],
  Subtitle:[box(56,188,1170,41),frame(17,plum)],
});
const third = evidence(cream,{...header('Audience test'),
  Title:'Flow leads overall, but Cue leads on phones',
  Subtitle:'TV viewers scored higher with both settings and made up 80% of Flow’s group but only 20% of Cue’s'});
const sample = d => {
  const f = get('Flow',d), c = get('Cue',d);
  const gap = Number((c.rate - f.rate).toFixed(1));
  const ratio = a => a.k+' / '+a.n+'  ('+a.rate+'%)';
  return [d || 'Overall',ratio(f),ratio(c),(gap<0?'−':'+')+Math.abs(gap)+' pp'];
};
const matrix = [['Correct / viewers','Flow','Cue','Cue minus Flow'],sample('Phone'),sample('TV'),sample()];
const table = third.tables.add({rows:4,columns:4,...box(55,251,1170,252),columnWidths:[255,322,316,277],values:matrix});
table.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
table.borders.assign(quiet);
const rule = {style:'solid',fill:plum,width:1.6}, soft = {style:'solid',fill:'#B49293',width:0.75};
for (let r=0;r<4;r++){
  table.rows[r].height=[48,68,68,68][r];
  for(let c=0;c<4;c++){
    const cell=table.getCell(r,c);
    cell.fill = r===3?'#FCD7DD':cream;
    cell.margins={left:12,right:15,top:0,bottom:0};
    cell.anchor='center';
    cell.borders = {left:quiet,right:quiet,top:r===1||r===3?rule:r===2?soft:quiet,bottom:r===0||r===2?rule:r===1?soft:quiet};
    cell.text.style=frame(r===0?15.5:19,c===3&&r===1?red:plum,{bold:r===0||r===3||c===3||c===0,
      alignment:c===0?'left':'right',verticalAlignment:'middle'});
  }
}
put(third,'Study method','Each viewer tried one setting on one device, then answered one question about the scene.',55,546,1170,40,17);
put(third,'Limits','This convenience sample can’t tell us which setting people prefer or what caused the score gap.',55,587,1170,40,17);
put(third,'Data note','Illustrative data. Each rate is the share of viewers who answered correctly. Differences are in percentage points (pp).',55,663,1160,28,11,dim,i);
notes(third,['The pooled totals give each setting its own device mix. Which audience better matches the forecast?'],[sampleSource,
  'Flow had 80 + 384 = 464 correct answers out of 500. Cue had 344 + 94 = 438 out of 500. Their TV shares were 400/500 and 100/500 respectively.',
  'Within each device, divide correct answers by viewers. Cue minus Flow was +6 percentage points on phones and −2 on TV. The pooled gap was −5.2 percentage points.']);

const fourth = evidence(cream,{...header('Pilot forecast'),
  Title:'Cue leads by '+advantage+' percentage points',
  Subtitle:'Apply the same 75% phone and 25% TV mix to both settings, assuming the device rates hold'});
const marks=[0,0.25,0.5,0.75,1];
const axis = {typeface:family,fontSize:'14pt',fill:plum};
chart(fourth,'line',{
  position:box(42,255,722,346),
  categories:marks.map(p=>100*p+'%'),
  series:[
    {name:'Cue minus Flow (pp)',values:marks.map(lead),valuesFormatCode:'0',line:{style:'solid',fill:red,width:5},
      marker:{symbol:'circle',size:10,fill:red},smooth:false},
    {name:'Required lead (pp)',values:marks.map(()=>needed),valuesFormatCode:'0',line:{style:'dashed',fill:plum,width:2.5},
      marker:{symbol:'none'},smooth:false}],
  hasLegend:true, legend:{position:'top',overlay:false,textStyle:axis},
  lineOptions:{grouping:'standard',smooth:false,varyColors:false},chartFill:cream,plotAreaFill:cream,chartLine:quiet,plotAreaLine:quiet,
  xAxis:{position:'bottom',tickLabelPosition:'low',line:quiet,majorGridlines:null,textStyle:axis},
  yAxis:{position:'left',min:-4,max:8,majorUnit:2,tickLabelPosition:'low',numberFormatCode:'+0;-0;0',
      majorGridlines:{style:'solid',fill:'#D9C5BB',width:1},line:quiet,textStyle:axis}
});
put(fourth,'Chart caption','Share of viewers on phones',43,604,728,43,16,plum,{...i,alignment:'center'});
put(fourth,'Panel heading','PROJECTED CORRECT ANSWERS',801,255,430,39,14,plum,b);
for (const [k,setting,rate,phone,television,color] of [
  [0,'Cue',cueRate,cue,tvCue,red],[1,'Flow',flowRate,flow,tvFlow,plum]
]) {
  const y=303+k*157;
  put(fourth,setting+' projection',rate+'% '+setting,795,y,446,105,54,color,bi);
  put(fourth,setting+' weighting',mix+' × '+phone.rate+'% + '+(1-mix)+' × '+television.rate+'%',804,y+105,420,39,18,plum);
}
put(fourth,'Planning model','With phone share p from 0 to 1, Cue’s lead is 6p − 2(1 − p) = 8p − 2 percentage points.',55,660,1170,38,15,plum);
notes(fourth,['A phone viewer contributes to Cue’s projected advantage, while a TV viewer reduces it. The rising line crosses the requirement at an even split.'],[ruleSource,
  'Each estimate uses the same device shares. Cue has 0.75 × 86% + 0.25 × 94% = 88%. Flow has 0.75 × 80% + 0.25 × 96% = 84%.',
  'For a phone share p, the lead in percentage points is (+6)p + (−2)(1 − p). At 0%, 25%, 50%, 75% and 100% phones the lead is −2, 0, 2, 4 and 6 points.']);
const close = layout('Build decision',{
  ...masthead(cream),
  Title:[box(54,109,1174,80),frame(36,cream,b)],
  Subtitle:[box(55,193,1174,48),frame(18,cream)]
});
const fifth = close(plum,{...header('Release decision'),Title:'Rin’s choice at build lock on 12 March',
  Subtitle:'Recheck the forecast and use unrounded rates to choose one setting for both devices'});
put(fifth,'Phone threshold',threshold*100+'%',38,294,548,278,155,pink,bi);
put(fifth,'Threshold label','of viewers on phones',54,532,491,70,26,cream,i);
put(fifth,'Panel heading','Use Cue at 50% or above',604,285,630,64,27,cream,b);
put(fifth,'Qualifying conditions','Cue clears the 80% minimum on each device with\n86% correct on phones and 94% on TV. At a 50%\nphone share, its lead reaches the required 2 pp.',605,355,635,121,17,cream,{lineSpacing:1.13});
put(fifth,'Panel heading','Keep Flow below 50%',604,498,637,62,27,cream,b);
put(fifth,'Fallback','At a 49.99% phone share, Cue leads by just 1.9992 pp.\nThe council’s approval covers only the pilot.',605,565,628,107,17,cream,{lineSpacing:1.13});
notes(fifth,['At a phone share of 49.99%, the lead would be 1.9992 percentage points. Rounding that figure to 2 would select the wrong setting.'],[ruleSource,
  'At a phone share p, the required lead is 8p − 2 ≥ 2. This is equivalent to p ≥ 0.5. Cue also meets the observed 80% minimum on both devices.']);
await finish(deck,destination,{
  explicitTotalSlideCount:5,
  requiredNativeTableOwnerSlides:[3],requiredNativeChartOwnerSlides:[4],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Second Line, pilot.csv rows 2–5 and release.md, Pilot rule. Categories give the share watching on phones. Cue minus Flow in percentage points equals 6 times that share minus 2 times the TV share. The minimum lead is 2 percentage points.'}
});
