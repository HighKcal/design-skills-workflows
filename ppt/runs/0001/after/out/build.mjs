import path from 'node:path';
import assert from 'node:assert/strict';
const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const dest=process.argv[2];
assert(dest,'Specify a new local output directory.');
const source=[
  {place:'느티광장',applied:216,received:179,completed:161,room:'확보'},
  {place:'달빛시장',applied:154,received:130,completed:117,room:'승인 필요'},
  {place:'솔밭공원',applied:108,received:75,completed:72,room:'확보'},
];
const records=source.map(d=>({...d,rate:d.completed/d.received,
  eligible:10*d.completed>=9*d.received, minimum:Math.ceil(9*d.received/10)}));
const candidates=records.filter(d=>d.eligible).sort((a,b)=>b.completed-a.completed);
const preferred=candidates[0], backup=candidates.find(d=>d.room==='확보');
const [excluded]=records.filter(d=>!d.eligible);
const delta=preferred.completed-backup.completed;
const pct=d=>(d.rate*100).toFixed(2)+'%';
assert.deepEqual([preferred.place,backup.place,excluded.place,delta,excluded.minimum],
 ['달빛시장','솔밭공원','느티광장',45,162]);
const font='Noto Sans CJK KR';
const deck=createDeck(font);
const {layout,text,style,chart,notes}=deck;
const c={paper:'#FFFFFF',ink:'#112E37',body:'#233E45',muted:'#425960',accent:'#006A60',
  pale:'#E3F2EE',faint:'#F2F5F5',line:'#BACDCE',bar:'#305869',other:'#596E77'};
const left=72,w=1136;
const face=(pt,ink=c.ink,heavy=false,options={})=>style(pt,ink,{bold:heavy,...options});
const footer='자료  수선 협동조합 「4월 현장 집계」와 「5월 운영 규칙」     (교육용 가상 사례)';
const refA='수선 협동조합 「4월 현장 집계」, 장소별 신청 건수와 현장 접수·완료 건수.';
const refB='수선 협동조합 「5월 운영 규칙」, 완료율 기준과 방문지 선정 순서, 실내 공간 승인 기한.';
const cover=layout('표지',{
  Title:[box(left,243,w,140),face(65,c.ink,true)],
  Audience:[box(left,196,w,45),face(18,c.accent,true),'body'],
  Subtitle:[box(left,395,w,72),face(22,c.body)],
  Footer:[box(left,638,w,49),face(15,c.muted),'footer'],
});
const body=layout('방문지 선정 근거',{
  Title:[box(left,46,w,77),face(34,c.ink,true)],
  Subtitle:[box(left,129,w,64),face(18,c.body)],
  Footer:[box(left,661,w,34),face(11,c.muted,false,{italic:true}),'footer'],
});
function page(Title,Subtitle){
  assert(!/[.。]$/.test(Title)&&!/[.。]$/.test(Subtitle));
  return body(c.paper,{Title,Subtitle,Footer:footer});
}
const put=(s,key,value,rect,...args)=>text(s,key,value,box(...rect),face(...args));
{
 const s=cover(c.paper,{
   Audience:'수선 협동조합 운영진 회의 자료',
   Title:'이동 수선소의 5월 방문지',
   Subtitle:'5월에는 실내 공간 한 곳에서 수선소를 네 차례 엽니다',
   Footer:'모든 이름과 수치는 교육용 가상 사례입니다.',
 });
 notes(s,['5월에 네 번 찾아갈 장소 한 곳과, 실내 공간을 쓰지 못할 때의 대안을 함께 정합니다.'],
  [refB,'이동 수선소의 5월 방문지, 교육용 가상 사례 안내.']);
}
{
 const s=page('5월 방문지로 달빛시장을 추천합니다',
   '조합 운영팀이 4월 25일까지 달빛시장 실내 공간 사용 승인을 받아야 합니다');
 const branches=[
  [left,preferred,'기한 안에 승인받으면',c.accent,'솔밭공원보다 '+delta+'건 많습니다.'],
  [665,backup,'기한 안에 승인받지 못하면',c.ink,'이미 실내 공간을 확보했습니다.'],
 ];
 for(const [x,row,when,color,why] of branches){
   put(s,'Panel heading',when,[x,238,535,53],19,c.ink,true);
   put(s,row.place+' 방문',row.place,[x,295,535,105],49,color,true);
   put(s,row.place+' 선정 근거','4월 현장 완료 '+row.completed+'건(완료율 '+Math.round(row.rate*100)+'%)\n'+why,
     [x,416,535,109],20,c.body);
 }
 put(s,'방문지 선정 순서',
  '4월 현장 완료율이 90% 이상인 곳 중 현장 완료 건수가 가장 많은 곳을 우선합니다.',
  [left,565,w,61],19,c.accent,true);
 notes(s,['기한까지 사용 승인을 받았는지 조합 운영팀과 확인합니다. 신청만 한 상태라면 승인 여부를 다시 확인해야 합니다.',
  '달빛시장을 쓸 수 없을 때 실내 공간을 확보한 두 장소 중 완료율 기준을 충족한 곳은 솔밭공원뿐입니다.'],
  [refA,refB,'두 후보의 완료 건수 차이는 '+preferred.completed+'건에서 '+backup.completed+'건을 뺀 '+delta+'건입니다.']);
}
{
 const s=page('달빛시장과 솔밭공원이 90% 기준을 충족합니다',
   '현장 완료율은 접수한 물건 중 그날 현장에서 수선을 마친 물건의 비율입니다');
 put(s,'Panel heading','4월 현장 완료율',[left,221,635,53],20,c.ink,true);
 chart(s,'bar',{
   position:box(left-5,273,655,295),hasLegend:false,
   chartFill:c.paper,chartLine:quiet,plotAreaFill:c.paper,plotAreaLine:quiet,
   categories:records.map(d=>d.place),
   series:[{name:'4월 현장 완료율 (%)',values:records.map(d=>Number(d.rate.toPrecision(15))),valuesFormatCode:'0.00%',
     fill:c.accent,line:quiet,points:records.map((d,idx)=>({idx,fill:d.eligible?c.accent:c.other,line:quiet}))}],
   barOptions:{direction:'bar',grouping:'clustered',gapWidth:65,varyColors:false},
   xAxis:{visible:true,textStyle:{typeface:font,fontSize:'17pt',fill:c.ink,bold:true},line:quiet,
      majorGridlines:null,minorGridlines:null,tickLabelPosition:'nextTo'},
   yAxis:{visible:true,min:0,max:1,majorUnit:0.25,numberFormatCode:'0%',
     tickLabelPosition:'nextTo',line:quiet,majorGridlines:{style:'solid',fill:'#D6E0E0',width:1},
     minorGridlines:null,textStyle:{typeface:font,fontSize:'12pt',fill:c.muted}},
   dataLabels:{visible:true,position:'inEnd',showValue:true,showCategoryName:false,showSeriesName:false,
     showLegendKey:false,showPercent:false,showBubbleSize:false,numberFormatCode:'0.00%',
     numberFormatSourceLinked:false,textStyle:{typeface:font,fontSize:'18pt',fill:c.paper,bold:true}},
 });
 put(s,'Panel heading','느티광장은 한 건이 부족했습니다',[775,221,440,55],20,c.ink,true);
 put(s,'느티광장 완료율 계산',excluded.completed+' ÷ '+excluded.received+' ≈ '+pct(excluded),
     [775,304,435,74],28,c.accent,true);
 put(s,'느티광장 최소 완료 건수',
  '느티광장에서는 세 곳 중 가장 많은\n161건을 수선했습니다. 접수한 179건의\n90%를 채우려면 최소 162건을\n마쳐야 합니다.',
  [775,394,440,155],18,c.body);
 put(s,'판정 방법','현장 완료율(%) = 현장 완료 건수 ÷ 현장 접수 건수 × 100. 반올림 전 값으로 후보를 가립니다.',
     [left,591,w,49],17,c.body);
 notes(s,['달빛시장은 130건 중 117건을 마쳐 기준인 90%와 정확히 일치합니다. 솔밭공원은 75건 중 72건을 마쳤습니다.',
   '느티광장의 완료율을 정수로 반올림하면 90%로 보입니다. 접수 179건의 90%는 161.1건이므로 최소 162건이 필요합니다.'],
  [refA,refB,'현장 완료율(%) = 당일 현장 완료 건수 ÷ 현장 접수 건수 × 100. 그래프에는 소수 둘째 자리까지 표시했습니다.']);
}
{
 const s=page('달빛시장에서 솔밭공원보다 45건 더 수선했습니다',
  '4월에는 장소마다 4회씩 운영했고, 한 사람이 맡긴 여러 물건도 각각 한 건으로 셌습니다');
 const widths=[186,145,195,198,209,203];
 const heights=[67,78,78,78];
 const values=[['장소','신청 건수','현장 접수 건수','현장 완료 건수','현장 완료율','5월 실내 공간'],
   ...records.map(d=>[d.place,String(d.applied),String(d.received),String(d.completed),pct(d),d.room])];
 const table=s.tables.add({rows:4,columns:6,values,left,top:219,width:w,height:301,columnWidths:widths});
 table.styleOptions={headerRow:true,firstColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 const edge={style:'solid',width:1,fill:c.line};
 for(let r=0;r<values.length;r++){
   table.rows[r].height=heights[r];
   for(let j=0;j<values[r].length;j++){
     const cell=table.getCell(r,j),header=r===0,focus=r===2,numeric=j>0&&j<5;
     cell.fill=header?c.ink:focus?c.pale:c.paper;
     cell.anchor='center';
     cell.margins={left:16,right:16,top:2,bottom:2};
     cell.borders={top:header?quiet:edge,bottom:header?quiet:edge,left:quiet,right:quiet};
     cell.text.style={typeface:font,fontSize:header?'16pt':'19pt',bold:header||focus,
       color:header?c.paper:focus?c.accent:c.ink,alignment:numeric?'right':j===5?'center':'left',
       verticalAlignment:'middle',autoFit:'none'};
   }
 }
 put(s,'신청과 접수의 차이','신청한 뒤 물건을 가져오지 않은 경우가 있어 현장 접수 건수가 신청 건수보다 적습니다.',
   [left,554,w,71],18,c.body);
 notes(s,['솔밭공원의 완료율이 가장 높지만, 두 후보의 우선순위는 완료 건수로 정합니다.',
   '느티광장은 실내 공간을 확보했고 161건을 마쳤어도 완료율이 90%에 미치지 못해 후보에서 빠집니다.'],
   [refA,refB,'표의 건수는 장소별 4회 합계입니다. 현장 완료율은 현장 완료 건수를 현장 접수 건수로 나눠 백분율로 표시했습니다.']);
}
await finish(deck,dest,{
 explicitTotalSlideCount:4,layoutArgs:['--cover-role','cover'],
 requiredNativeTableOwnerSlides:[4],requiredNativeChartOwnerSlides:[3],
 materializeLiteralChartWorkbooks:true,
 chartSources:{'ppt/slides/charts/chart1.xml':'수선 협동조합 「4월 현장 집계」. 각 장소의 당일 현장 완료 건수 ÷ 현장 접수 건수. 교육용 가상 사례.'}
});
