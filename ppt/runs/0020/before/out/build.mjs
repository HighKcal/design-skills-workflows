import fs from 'node:fs/promises';
import path from 'node:path';
const {createDeck, box, quiet, finish} = await import(path.resolve('tools/engine.mjs'));
const [dest, brief, resources] = process.argv.slice(2);
if (!dest || !brief || !resources) throw Error('Provide output, brief and resource directories.');

// All readings use the same clock. Derive each interval before comparing riders.
const copy = await fs.readFile(path.join(brief,'request.md'),'utf8');
const riders = await Promise.all(['orange.png','blue.png'].map(async (file,i)=>{
  const name = ['윤슬','다온'][i];
  const row = copy.split('\n').find(s=>s.includes('| '+name+' |'));
  const [start, half, end] = [...row.matchAll(/(\d+)초/g)].map(m=>Number(m[1]));
  const first = half-start, second = end-half, total = end-start;
  if (!(first>0 && second>0 && first+second===total)) throw Error(name);
  const blob = await fs.readFile(path.join(brief,file));
  return {name,file,blob,start,half,end,first,second,total};
}));
const [y,d] = riders;
const earlier = d.end-y.end, lead = d.first-y.first, gain = y.second-d.second, win = y.total-d.total;
if (gain-lead!==win || d.start-y.start-earlier!==win || [earlier,lead,gain,win].join()!=='6,3,7,4')
  throw Error('Recheck spoken times and captions after a timing change.');
const sec = n=>n+'초';
const deck = createDeck('Noto Sans CJK KR');
const {layout,text,style,notes} = deck;
const ink='#08090C', lime='#E5FF26', white='#FFFFFF', orange='#FF713D', blue='#063BDD';
const dark = '#101114';
const type = (size,color,italic=false,alignment='left',other={})=>
  style(size,color,{bold:true,alignment,verticalAlignment:'middle',wrap:'none',italic,...other});
const heading = (x,y,w,h,size,color,italic=false,other={})=>
  [box(x,y,w,h),type(size,color,italic,'left',other)];

// The supplied portraits have transparent backgrounds. Keep the original pixels in
// independently movable pictures. All crops are nondestructive PowerPoint frames.
function rider(sl,person,left,top,width,height,sourceX,sourceY,sourceWidth,description) {
  const sourceHeight = sourceWidth*height/width;
  if (sourceX+sourceWidth>1536.01 || sourceY+sourceHeight>1024.01) throw Error('Crop');
  const photo = sl.images.add({blob:person.blob,contentType:'image/png',alt:description,
    position:box(left,top,width,height)});
  photo.crop = {left:sourceX/1536,top:sourceY/1024,right:1-(sourceX+sourceWidth)/1536,
    bottom:1-(sourceY+sourceHeight)/1024};
  return photo;
}
function score(sl,values,widths,heights,left,top,format) {
  const sum = list=>list.reduce((s,a)=>s+a,0);
  const table = sl.tables.add({...box(left,top,sum(widths),sum(heights)),
    rows:values.length,columns:widths.length,values,columnWidths:widths});
  table.styleOptions = {headerRow:false,bandedRows:false,bandedColumns:false,
    firstColumn:false,lastColumn:false,totalRow:false};
  for(let r=0;r<values.length;r++){
    table.rows[r].height=heights[r];
    for(let c=0;c<widths.length;c++){
      const cell=table.getCell(r,c);
      const [bg,tone,size,italic=false,bold=true]=format(r,c);
      cell.fill=bg;
      cell.margins={left:4,right:4,top:0,bottom:0};
      cell.borders={left:quiet,right:quiet,top:quiet,bottom:quiet};
      cell.anchor='center';
      cell.text.style=type(size,tone,italic,c?'right':'left',{bold});
    }
  }
}
const record = '바람제 계측실 가상 기록지';
const art = (...players)=>'행사용 가상 선수 삽화 '+players.map(p=>p.name+'('+p.file+')').join(', ')+'. 특정 순간의 경기 사진이 아니다.';

{
  const open = layout('바람제',{
    Title:heading(41,78,470,300,96,ink,true,{lineSpacing:0.72}),
    Subtitle:heading(60,29,520,55,23,ink)
  });
  const sl=open(lime,{Title:'오늘의\n레이스',Subtitle:'바람제 사이클 개인 기록전'});
  // The cover is a montage. The two separate pictures overlap to form a diagonal.
  rider(sl,y,70,0,1210,720,0,34,1192,'주황 유니폼의 윤슬을 크게 배치한 대회 포스터용 삽화');
  rider(sl,d,0,366,1068,354,540,0,996,'파란 유니폼의 다온을 전경에 배치한 삽화. 두 사람의 위치는 경기 기록과 무관하다.');
  notes(sl,[
    '[0:00~0:08] [두 선수의 유니폼을 위에서 아래로 짚는다]',
    '“주황은 윤슬, 파랑은 다온! 바람제 개인 기록전, 다시 달려 봅니다!”'
  ],[record+'의 대회명과 선수별 유니폼 안내.',art(y,d)]);
}
{
  const scene=layout('결승선',{
    Title:heading(764,52,480,78,32,white),
  });
  const sl=scene(ink,{Title:'윤슬이 먼저 들어옵니다'});
  // Extreme close-up of the front wheel. Its right edge remains clear of the figures.
  rider(sl,y,0,0,780,720,886,349,650,'윤슬의 핸들과 앞바퀴를 확대한 행사 삽화');
  text(sl,'결승선 통과 시각 차이',sec(earlier)+' 차',box(742,130,522,269),type(119,lime,true));
  text(sl,'Panel heading','결승선 통과 시각',box(768,440,444,51),type(22,white,false,'left',{bold:false}));
  score(sl,riders.map(p=>[p.name,sec(p.end)]),[172,257],[77,77],764,501,
    (r,c)=>[ink,white,c?34:30]);
  notes(sl,[
    '[0:08~0:22] [앞바퀴에서 오른쪽 두 시각으로 시선을 옮긴다]',
    '“윤슬을 응원하신 분들, 기억나시죠? 윤슬이 결승선을 통과합니다! 경기장 시계로 백삼십 초. 육 초 뒤에 다온이 들어옵니다.”'
  ],[record+'의 결승선 통과 시각. 다온 136초에서 윤슬 130초를 빼면 통과 시차는 6초다.',art(y)]);
}
{
  const ask=layout('관중의 선택',{
    Title:heading(58,22,1164,133,65,lime,true),
    Subtitle:heading(69,163,1144,60,26,white,false,{bold:false}),
  });
  const sl=ask(dark,{Title:'누가 이겼을까요?',Subtitle:'출발부터 완주까지 걸린 시간이 더 짧은 선수가 이깁니다'});
  score(sl,[['경기장 시계','출발','중간 지점','결승선'],
    ...riders.map(p=>[p.name,sec(p.start),sec(p.half),sec(p.end)])],
    [280,246,310,298],[77,138,138],66,274,(r,c)=>[dark,
      !r?'#CFD2D9':!c?(r===1?'#FF8446':'#80A9FF'):white,r?53:23,!!r]);
  notes(sl,[
    '[0:22~0:46] [출발 열의 두 숫자를 위에서 아래로 짚고 결승선 열로 이동한다]',
    '“경기장 시계는 하나입니다. 윤슬이 출발한 지 십 초 뒤에 다온도 출발했어요. 각자 출발해서 결승선까지 더 짧은 시간에 달린 선수는 누구일까요? 이름을 외쳐 주세요!”',
    '[6초 동안 화면을 그대로 두고 조용히 관중의 답을 듣는다]'
  ],[record+'의 판정 규칙과 두 선수의 출발, 중간 지점, 결승선 통과 시각 여섯 개.']);
}
function split(person,bg,fg,title,delta,head,startKey,endKey,totalKey,cues,source) {
  const scene=layout(head[2],{Title:heading(646,46,605,90,42,fg)});
  const sl=scene(bg,{Title:title});
  // Same camera and timing positions. Only the leader and the measured interval change.
  rider(sl,person,0,24,935,696,784,0,752,person.name+'의 헬멧과 핸들을 크게 잡은 가상 선수 삽화');
  text(sl,head[2]+' 차이',sec(delta)+' 차',box(613,124,624,250),type(139,fg,true));
  score(sl,[head,...riders.map(p=>[p.name,sec(p[endKey])+' − '+sec(p[startKey]),sec(p[totalKey])])],
    [99,284,184],[60,89,89],648,388,(r,c)=>[bg,fg,r?(c===2?38:26):18,!!r&&c===2,!!r]);
  notes(sl,cues,[record+'의 '+source,art(person)]);
}
split(y,orange,ink,'윤슬이 빨랐던 전반',lead,['선수','중간 시각 − 출발 시각','전반 기록'],'start','half','first',[
  '[0:46~1:04] [다온 행의 뺄셈에서 오른쪽 전반 기록으로 이동해 두 선수를 비교한다]',
  '“중간 지점으로 돌아갑니다. 윤슬이 육십이 초, 다온이 칠십오 초에 통과했죠. 다온은 십 초 늦게 출발했으니 전반은 육십오 초! 윤슬이 삼 초 빨랐습니다.”'
],'출발과 중간 지점. 윤슬 62 − 0 = 62초, 다온 75 − 10 = 65초. 전반 기록 차이는 65 − 62 = 3초다.');
split(d,blue,white,'다온이 빨랐던 후반',gain,['선수','결승 시각 − 중간 시각','후반 기록'],'half','end','second',[
  '[1:04~1:20] [오른쪽 표에서 두 선수의 결승 시각과 중간 시각을 짚는다]',
  '“이제 남은 절반입니다. 결승 시각에서 중간 시각을 뺍니다. 윤슬은 육십팔 초. 다온은”',
  '[1초 뜸을 들이며 다온 행 끝의 숫자를 짚는다]',
  '“육십일 초! 다온이 후반에 칠 초를 벌었습니다.”'
],'중간 지점과 결승선. 윤슬 130 − 62 = 68초, 다온 136 − 75 = 61초. 후반 기록 차이는 68 − 61 = 7초다. 구간 안의 특정 시점이나 위치는 알 수 없다.');
{
  const close=layout('개인 기록전 결과',{Title:heading(56,37,710,149,82,ink,true)});
  const sl=close(lime,{Title:'다온 우승'});
  rider(sl,d,582,137,698,698*2/3,0,0,1536,'파란 유니폼을 입고 달리는 다온의 행사 삽화');
  text(sl,'전체 기록 차이',sec(win)+' 차',box(33,178,592,211),type(127,ink,true));
  score(sl,[['선수','결승 시각 − 출발 시각','전체 기록'],
    ...riders.map(p=>[p.name,sec(p.end)+' − '+sec(p.start),sec(p.total)])],
    [86,257,181],[54,82,82],56,423,(r,c)=>[lime,ink,r?(c===2?34:24):18,!!r&&c===2,!!r]);
  notes(sl,[
    '[1:20~1:40] [다온의 이름을 힘주어 읽고 왼쪽 표의 뺄셈과 전체 기록을 차례로 짚는다]',
    '“다온, 사 초 차 우승! 후반에 번 칠 초로 전반의 삼 초 차를 뒤집었죠. 십 초 늦게 출발해 육 초 뒤에 들어왔습니다. 윤슬은 백삼십 초, 다온은 백이십육 초! 두 선수에게 박수!”',
    '[2초 박수를 이끌며 마친다]'
  ],[record+'의 전체 기록. 윤슬 130 − 0 = 130초, 다온 136 − 10 = 126초. 130 − 126 = 4초이며 후반 이득 7초에서 전반 열세 3초를 뺀 값과 같다.',art(d)]);
}
await finish(deck,dest,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[2,3,4,5,6],
  requiredNativeChartOwnerSlides:[]});
