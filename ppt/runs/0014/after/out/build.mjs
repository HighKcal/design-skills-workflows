import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const [destination, materials, resources] = process.argv.slice(2);
assert(destination && materials && resources);
const { createDeck, finish, box, quiet } = await import(path.resolve('tools/engine.mjs'));
const read = file => fs.readFile(path.join(materials, file), 'utf8');
const [memo, csv] = await Promise.all([read('release.md'),read('pilot.csv')]);
const samples = [...memo.matchAll(/```text\n([^`]+?)\n```/g)].map(m => m[1]);
assert.equal(samples.length, 2);
assert.equal(samples[0].replace('\n', ' '), samples[1].replace('\n', ' '));
assert(samples.every(sample => sample.split('\n').length === 2));
const [, ...data] = csv.trim().split(/\r?\n/);
const rows = data.map(line => {
  const [setting, device, viewers, correct] = line.split(',');
  return { setting, device, viewers:+viewers, correct:+correct };
});
function group(setting, device) {
  const chosen = rows.filter(d => d.setting === setting && (!device || device === d.device));
  const total = key => chosen.reduce((sum,r) => sum + r[key], 0);
  const n = total('viewers'), hit = total('correct');
  assert(n > 0 && hit <= n);
  return { n, hit, count: hit + '/' + n, rate: 100 * hit / n };
}
const devices = ['Phone', 'TV', undefined];
const [FP, FT, F] = devices.map(d=>group('Flow',d));
const [CP, CT, C] = devices.map(d=>group('Cue',d));
const phoneGap = CP.rate - FP.rate, tvGap = CT.rate - FT.rate;
const floor = 80, needed = 2, share = 0.75;
const adjusted = (phone,tv) => share * phone.rate + (1 - share) * tv.rate;
const fPlan = adjusted(FP, FT), cPlan = adjusted(CP, CT);
const gap = p => tvGap + (phoneGap - tvGap) * p;
const threshold = (needed - tvGap) / (phoneGap - tvGap);
assert.deepEqual([FP.rate, FT.rate, CP.rate, CT.rate], [80,96,86,94]);
assert.deepEqual([FT.n/F.n, CP.n/C.n, F.rate,C.rate], [.8,.8,92.8,87.6]);
assert.deepEqual([fPlan, cPlan, gap(share), threshold], [84,88,4,.5]);
assert(memo.includes('12 March') && memo.includes('75% phone viewers and 25% TV viewers'));
assert(CP.rate >= floor && CT.rate >= floor && cPlan - fPlan >= needed);
assert(gap(threshold) === needed && gap(threshold-0.00001) < needed);

const family = 'Noto Serif Display';
const deck = createDeck(family);
const { layout, text, style, notes, chart } = deck;
const grape = '#30112C', butter = '#FFEFD2', lime = '#EAFF57', berry = '#A21E53';
const single = (size, color, opts={}) => style(size, color, {wrap:'none', ...opts});
const bold = {bold:true}, right = {alignment:'right'}, italic = {italic:true}, hero = {...bold,...italic};
const put = (s, name, content, x, y, w, h, pt, color, opts) =>
  text(s, name, content, box(x,y,w,h), single(pt,color,opts));
const masthead = color => ({
  Series:[box(60,34,352,34),single(16,color,bold),'body'],
  Edition:[box(434,33,412,34),single(16,color,{...italic,alignment:'center'}),'body'],
  Audience:[box(874,34,346,34),single(16,color,right),'body'],
});
const heading = {
  Series:'SECOND LINE', Edition:'English subtitle pilot', Audience:'Product council'
};
const cinema = (name, titlePt, titleTop) => layout(name, {
  ...masthead(butter),
  Title:[box(55,titleTop,575,210),single(titlePt,lime,hero)],
  Commentary:[box(650,167,579,96),single(19,butter),'body'],
  Section:[box(60,634,330,40),single(15,lime,bold),'body'],
  Decision:[box(400,628,820,50),single(19,butter,right),'body']
});
const opening = cinema('Subtitle screening',134,61);
const choice = cinema('Build decision',88,108);
const evidence = layout('Programme notes',{
  ...masthead(grape),
  Title:[box(56,77,1170,90),single(45,grape,hero)],
  Subtitle:[box(60,173,1160,53),single(20,grape)],
  Context:[box(60,597,1166,92),single(17,grape,{lineSpacing:1.16}),'body']
});
const source = {
  subtitle:'Second Line release note, “What changes” (release.md). The example illustrates line breaks. It does not transcribe the test scene.',
  sample:'Second Line, pilot.csv, A1:D5. Correct answers divided by viewers give the rate for each setting and device.',
  method:'Second Line release note, “What we measured” (release.md). Each viewer took part once, on one device, with one setting.',
  rule:'Second Line release note, “Pilot rule” (release.md). Rin applies both conditions without rounding and checks the forecast on 12 March.',
};
function show(s, words, pt=76) {
  const line = put(s,'Two lines',words,20,319,1240,276,pt,butter,{alignment:'center',lineSpacing:.86});
  const moved=line.text.get('when');
  moved.italic=true;
  moved.color=lime;
}
{
  const s = opening(grape,{...heading,
    Title:'Flow',
    Commentary:'In this example, Flow balances line lengths.\nWatch where “when” lands.',
    Section:'CURRENT SETTING',
    Decision:'Keep Flow or switch to Cue?'
  });
  show(s,samples[0]);
  notes(s,['The product council needs one English subtitle setting for phones and TVs. Compare the break between the two lines on this page and the next.'],[source.subtitle]);
}
{
  const s = opening(grape,{...heading,
    Title:'Cue',
    Commentary:'Cue keeps this clause together.\nThe words, type size and timing stay the same.',
    Section:'PILOT RECOMMENDATION',
    Decision:'With 75% likely to watch on phones, use Cue on both devices.'
  });
  show(s,samples[1]);
  notes(s,['Cue moves “when” to the start of the second line. The pilot choice depends on the measured rates and the forecast mix.'],[source.subtitle,source.sample,source.rule]);
}
{
  const s = evidence(butter, {...heading,
    Edition:'Illustrative test results',
    Title:'Flow led overall. Cue led on phones',
    Subtitle:'Cue cleared Rin’s 80% minimum for correct answers on each device',
    Context:'Each of 1,000 viewers saw one short scene with one setting and answered one question about it.\nThis convenience sample cannot tell us what viewers prefer or whether the line break caused the gap.'
  });
  put(s,'Panel heading','CORRECT ANSWERS / VIEWERS',60,266,760,40,15,berry,bold);
  const matrix=[
    ['Device','Flow','Rate','Cue','Rate','Cue − Flow'],
    ...[[FP,CP],[FT,CT],[F,C]].map(([f,c],i) => {
      const d = Number((c.rate - f.rate).toFixed(1));
      return [['Phone','TV','All'][i],f.count,f.rate+'%',c.count,c.rate+'%',(d<0?'−':'+')+Math.abs(d)+' pts'];
    }),
  ];
  const table = s.tables.add({rows:4,columns:6,left:60,top:313,width:750,height:214,
    columnWidths:[115,125,96,125,96,193],values:matrix});
  table.styleOptions={headerRow:false,totalRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false};
  const rule = {style:'solid',width:1,fill:'#B89B87'}, strong={...rule,fill:grape,width:1.8};
  for(let r=0;r<4;r++){
    table.rows[r].height = r===0?43:57;
    for(let c=0;c<6;c++){
      const cell=table.getCell(r,c);
      cell.fill=butter;
      cell.margins={left:0,right:3,top:0,bottom:0};
      cell.anchor='center';
      cell.text.style=single(r?18:15, c===5&&r===1?berry:grape,
        {bold:r===0||c===5||c===0,alignment:c?'right':'left',verticalAlignment:'middle'});
      cell.borders={left:quiet,right:quiet,top:r===0?quiet:r===1||r===3?strong:rule,bottom:r===0||r===2||r===3?strong:rule};
    }
  }
  put(s,'Share of the sample','4 in 5',851,228,375,151,90,berry,hero);
  put(s,'Device mix','Flow viewers watched on TV,\nwhere both settings scored higher.\nIn the Cue group, 4 in 5 viewers\nwatched on phones.',859,369,387,166,17,grape);
  notes(s,['The raw totals give Flow more weight on the higher-scoring device. Compare both settings with the same forecast before deciding.'],[source.sample,source.method,source.rule,
    'Flow totals 464 correct answers from 500 people. Cue totals 438 from 500. TV viewers account for 400 of 500 in Flow and 100 of 500 in Cue.']);
}
{
  const s = evidence(butter,{...heading, Edition:'Device mix',
    Title:'The forecast puts Cue 4 points ahead',
    Subtitle:'Apply the same mix to both settings, with 75% watching on phones and 25% on TV',
    Context:'The dashed line marks Rin’s 2-point minimum. Assume rates on each device hold as the mix changes.\nIf p is the fraction watching on phones, Cue’s lead in percentage points is 6p − 2(1 − p) = 8p − 2.'
  });
  put(s,'Panel heading','CUE’S LEAD IN PERCENTAGE POINTS',60,253,750,40,15,berry,bold);
  const p = [0,.25,.5,.75,1];
  const face = size => ({typeface:family,fontSize:size+'pt',fill:grape});
  const axis = {visible:true,textStyle:face(14),line:quiet,minorGridlines:null,majorGridlines:null};
  chart(s,'line',{
    position:box(49,293,711,236),
    categories:p.map(value => (value*100)+'%'),
    series:[
      {name:'Cue minus Flow (pts)',values:p.map(gap),fill:berry,
        line:{style:'solid',fill:berry,width:5},marker:{symbol:'circle',size:9,fill:berry},smooth:false},
      {name:'Required lead (pts)',values:p.map(()=>needed),fill:grape,
        line:{style:'dashed',fill:grape,width:2.5},marker:{symbol:'none'},smooth:false}
    ],hasLegend:false,
    xAxis:{...axis,tickLabelPosition:'low'},
    yAxis:{...axis,min:-2,max:6,majorUnit:2,numberFormatCode:'+0;−0;0',majorGridlines:{style:'solid',width:1,fill:'#C6AD99'}},
    chartFill:butter,plotAreaFill:butter,chartLine:quiet,plotAreaLine:quiet,
    lineOptions:{smooth:false,grouping:'standard'}
  });
  put(s,'Forecast axis','Phone share of the pilot audience',58,532,703,44,16,grape,{...italic,alignment:'center'});
  put(s,'Panel heading','ADJUSTED CORRECT-ANSWER RATES',800,253,430,46,15,berry,bold);
  put(s,'Cue forecast','Cue    '+cPlan+'%',796,286,431,91,49,berry,hero);
  put(s,'Cue calculation','0.75 × 86% + 0.25 × 94%',801,381,422,48,18,grape);
  put(s,'Flow forecast','Flow  '+fPlan+'%',796,419,431,91,49,grape,hero);
  put(s,'Flow calculation','0.75 × 80% + 0.25 × 96%',801,514,422,48,18,grape);
  notes(s,['The horizontal line shows the two-point minimum. The rising line uses the same device mix for Flow and Cue at each point.'],[source.sample,source.rule,
    'For phone fraction p, Flow scores 96 − 16p and Cue scores 94 − 8p in percent. The difference in percentage points is 8p − 2.']);
}
{
  const s = choice(grape,{...heading, Edition:'Build lock',
    Title:'12 March',
    Commentary:'Rin rechecks the mix using unrounded rates.\nAt 50%, Cue leads by the required 2 points.',
    Section:'PILOT ONLY',
    Decision:'If fewer than half watch on phones, keep Flow on both devices.'
  });
  show(s,'Use Cue\nwhen phones reach 50%.',72);
  notes(s,['At half phones, Flow scores 88% and Cue scores 90%. Even slightly below half, the gap falls short of the requirement. One setting covers both devices.'],[source.rule,source.sample,
    'Cue clears 80% on both devices. For 0 ≤ p ≤ 1, 8p − 2 ≥ 2 gives p ≥ 0.5. The council can authorise only the next pilot.']);
}
await finish(deck, destination, {
  explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[3],requiredNativeChartOwnerSlides:[4],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Second Line, pilot.csv A1:D5 and release.md, Pilot rule. Categories show phone share. Cue minus Flow in percentage points equals 8 times the phone fraction minus 2. The pilot requires at least 2 points.'}
});
