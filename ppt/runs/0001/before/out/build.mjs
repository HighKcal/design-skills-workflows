import path from 'node:path';
import assert from 'node:assert/strict';
const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));

const dest = process.argv[2];
if (!dest) throw Error('Specify a new output directory');
const face = 'Noto Serif CJK KR';
const deck = createDeck(face);
const {text, style, layout, notes, chart} = deck;
const paper = '#FFFFFF', ink = '#1B2B2A', title = '#133B36', teal = '#006B5D';
const rust = '#984623', muted = '#475B59', rule = '#BBCDC8';
const brief = ['수선 협동조합 4월 현장 집계', '수선 협동조합 5월 운영 규칙'];
const cases = [
  ['느티광장',216,179,161,false],
  ['달빛시장',154,130,117,true],
  ['솔밭공원',108,75,72,false],
].map(([name,requests,received,done,pending]) => ({
  name, requests, received, done, pending, rate: done/received,
  eligible: done*10>=received*9, min: Math.ceil(received*9/10),
}));
const candidates = cases.filter(d=>d.eligible).sort((a,b)=>b.done-a.done);
const [first,second] = candidates;
const other = cases.find(d=>!d.eligible);
const fallback = candidates.find(d=>!d.pending);
const diff = first.done-second.done;
const pct = d => (100*d.rate).toFixed(2)+'%';
assert.deepEqual(cases.map(pct), ['89.94%','90.00%','96.00%']);
assert.deepEqual([first.name,fallback.name,other.min,diff],['달빛시장','솔밭공원',162,45]);
const src = '출처   수선 협동조합 「4월 현장 집계」, 「5월 운영 규칙」  (교육용 가상 사례)';
const heading = t => {assert(!/[.。]\s*$/.test(t));return t};
const cover = layout('회의 안건',{
  Audience:[box(72,72,1136,52), style(17,rust,{bold:true}),'body'],
  Title:[box(66,227,1150,151),style(69,title,{bold:true})],
  Subtitle:[box(72,393,1136,66),style(24,muted)],
  Notice:[box(72,614,1136,56),style(14,muted),'body'],
});
const page = layout('운영 검토',{
  Title:[box(70,42,1140,75),style(33,title,{bold:true})],
  Subtitle:[box(72,126,1136,53),style(18.5,ink)],
  Source:[box(72,654,1136,38),style(11,muted,{italic:true}),'body'],
});
const body = (t,s)=>page(paper,{Title:heading(t),Subtitle:heading(s),Source:src});

{
  const slide = cover(paper,{
    Audience:'수선 협동조합 운영진 회의 자료',
    Title:heading('이동 수선소의 5월 방문지'),
    Subtitle:heading('4월 현장 수선 실적과 5월 실내 공간 사용 조건'),
    Notice:'모든 이름과 수치는 교육용으로 만든 가상 사례에만 해당합니다.',
  });
  notes(slide,
    ['5월에 네 번 모두 같은 장소를 찾습니다. 어느 곳을 우선하고, 그곳을 쓸 수 없으면 어디로 갈지 함께 정해 주세요.'],
    [...brief,'모든 이름과 수치는 교육용 가상 사례입니다.']);
}

{
  const slide = body('5월 방문지로 '+first.name+'을 추천합니다',
    '4월 현장 완료율이 90% 이상인 곳 중 당일에 수선을 가장 많이 마친 곳을 우선합니다');
  const values = [
    ['4월 방문지','신청 건수','현장 접수 건수','현장 완료 건수','현장 완료율'],
    ...cases.map(d=>[d.name,d.requests,d.received,d.done,pct(d)].map(String)),
  ];
  const heights = [64,78,78,78];
  const table = slide.tables.add({
    ...box(72,207,1136,heights.reduce((sum,n)=>sum+n)),
    rows:4,columns:5,columnWidths:[226,185,250,250,225],values,
  });
  table.styleOptions = {headerRow:false,firstColumn:false,bandedColumns:false,bandedRows:false,totalRow:false,lastColumn:false};
  const edge = (fill,width=1)=>({style:'solid',fill,width});
  const at = i=>[edge(title,2),edge(title,1.5),edge(rule),edge(rule),edge(title,1.5)][i];
  for (let r=0;r<4;r++) {
    table.rows[r].height=heights[r];
    const selected = r>0 && cases[r-1]===first;
    for(let c=0;c<5;c++){
      const cell=table.getCell(r,c);
      cell.fill = selected?'#E3F2ED':paper;
      cell.borders={top:at(r),bottom:at(r+1),left:quiet,right:quiet};
      cell.anchor='center';
      cell.margins={left:18,right:18,top:0,bottom:0};
      cell.text.style={typeface:face,fontSize:r?'22pt':'17pt',bold:!r||selected,
        color:!r?title:selected?teal:ink,alignment:c?'right':'left',verticalAlignment:'middle'};
    }
  }
  text(slide,'집계 기준',
    '4월에는 세 곳에서 각각 4회 운영했습니다. 한 사람이 여러 물건을 맡겨도 물건마다 한 건으로 셌습니다.\n신청한 물건 중 현장에 가져온 것만 접수했습니다. 그날 현장에서 수선을 끝낸 건만 완료로 셌습니다.',
    box(72,541,1136,88), style(17,ink));
  notes(slide,
    [first.name+'에서는 '+first.received+'건을 접수해 '+first.done+'건을 당일에 마쳤습니다. '+second.name+'의 '+second.done+'건보다 '+diff+'건 많습니다.',
      '장소별 운영 횟수가 같으므로 네 번의 완료 건수를 합친 값으로 비교합니다.'],
    [brief[0]+'의 장소별 신청, 현장 접수, 현장 완료 건수. 현장 완료는 접수한 날 현장에서 수선을 끝낸 건수입니다.',
      brief[1]+' 첫 번째 항목. 후보 선정 기준은 현장 완료율 90% 이상이며, 우선순위는 현장 완료 건수로 정합니다.']);
}
{
  const slide = body(first.name+'과 '+second.name+'이 90% 기준을 충족합니다',
    '4월 현장 완료율(%) = 당일 현장에서 수선을 마친 건수 ÷ 현장 접수 건수 × 100');
  const panel = (n,fill,bold=false)=>({typeface:face,fontSize:n+'pt',fill,bold});
  const data = [...cases].sort((a,b)=>a.rate-b.rate);
  const categories = data.map(d=>d.name);
  chart(slide,'bar',{
    position:box(65,208,704,387),hasLegend:false, titlePlacement:'none',
    categories,series:[{
      name:'4월 현장 완료율 (%)',values:data.map(d=>Number(d.rate.toPrecision(15))),categories,
      fill:teal,valuesFormatCode:'0.00%',line:quiet,
      points:data.map((d,idx)=>({idx,fill:d.eligible?teal:'#667573',line:quiet})),
    }],
    chartFill:paper,chartLine:quiet,plotAreaFill:paper,plotAreaLine:quiet,
    barOptions:{direction:'bar',grouping:'clustered',gapWidth:90},
    xAxis:{textStyle:panel(18,ink,true),line:quiet,majorGridlines:null,minorGridlines:null},
    yAxis:{min:0,max:1,majorUnit:0.25,numberFormatCode:'0%',line:quiet,
      textStyle:panel(13,muted),majorGridlines:edgeLine(rule),minorGridlines:null},
    dataLabels:{visible:true,showValue:true,position:'inEnd',showLegendKey:false,showCategoryName:false,
      showSeriesName:false,showPercent:false,showBubbleSize:false,showLeaderLines:false,
      numberFormatCode:'0.00%',numberFormatSourceLinked:false,textStyle:panel(18,paper,true)},
  });
  function edgeLine(color){return {style:'solid',fill:color,width:1}}
  text(slide,'Panel heading',heading('느티광장은 한 건이 모자랐습니다'),
       box(816,236,405,58),style(20,title,{bold:true}));
  text(slide,'완료율 검토',
       '접수한 '+other.received+'건 중 적어도 '+other.min+'건을\n당일에 마쳐야 기준을 충족합니다.',
       box(816,315,401,93),style(17.5,ink));
  text(slide,'후보 제외 근거',
       '당일에 마친 수선은 '+other.done+'건입니다.\n실내 공간은 이미 확보했지만 완료율이\n'+pct(other)+'여서 후보에서 제외합니다.',
       box(816,427,401,145),style(17.5,ink));
  notes(slide,['완료율이 가장 높은 곳은 솔밭공원입니다. 두 후보의 순서를 정할 때는 당일에 마친 수선 건수를 비교합니다.'],
    [brief[0]+'의 현장 완료 건수를 현장 접수 건수로 나눴습니다.',
    ...data.map(d=>d.name+' '+d.done+' ÷ '+d.received+' × 100 '+(d===other?'≈':'=')+' '+pct(d)),
    brief[1]+'의 90% 기준은 반올림 전 비율에 적용합니다. 느티광장은 179 × 0.9 = 161.1이므로 최소 162건이 필요합니다.']);
}
{
  const slide=body('5월에는 한 곳에서 실내 수선소를 4회 엽니다',
    '조합 운영팀은 4월 25일까지 달빛시장 실내 공간 사용 승인을 받아야 합니다');
  function choice(x,condition,venue,detail,accent){
    text(slide,'Panel heading',heading(condition),box(x,244,535,52),style(19,title,{bold:true}));
    text(slide,'방문지',venue,box(x-3,303,538,113),style(51,accent,{bold:true}));
    text(slide,'선정 이유',detail,box(x,434,536,133),style(18.5,ink));
  }
  choice(72,'기한 안에 승인받으면',first.name,
    '4월에 현장에서 마친 수선은 '+first.done+'건으로,\n솔밭공원('+second.done+'건)보다 '+diff+'건 많습니다.',teal);
  choice(671,'기한 안에 승인받지 못하면',fallback.name,
    '이미 실내 공간을 확보한 두 곳 중\n솔밭공원만 완료율 기준을 충족했습니다.',rust);
  notes(slide,['운영팀이 기한까지 달빛시장 사용 승인을 받았는지 확인해 주세요. 승인 여부가 불분명한 채로 기한을 넘겨도 솔밭공원을 선택합니다.'],
    [brief[1]+' 두 번째 항목. 실내 공간을 확보한 곳은 느티광장과 솔밭공원입니다.',
      brief[0]+'의 달빛시장과 솔밭공원 현장 완료 건수 차이는 '+first.done+' − '+second.done+' = '+diff+'건입니다.']);
}

await finish(deck,dest,{
  explicitTotalSlideCount:4,
  layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[2],requiredNativeChartOwnerSlides:[3],
  materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':
    '수선 협동조합 4월 현장 집계(교육용 가상 사례). 현장 완료 건수 ÷ 현장 접수 건수.'},
});
