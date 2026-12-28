import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [dest, brief, resources] = process.argv.slice(2);
assert(dest && brief && resources);
const {createDeck, box, finish, quiet} = await import(path.resolve('tools/engine.mjs'));
const family = 'Noto Sans CJK KR';
const deck = createDeck(family);
const descriptions=[];
const {layout,style,text,notes}=deck;
const entries=[['윤슬','orange',0,62,130],['다온','blue',10,75,136]];
const [a,b]=await Promise.all(entries.map(async ([name,img,start,mid,end])=>{
  const blob=await fs.readFile(path.join(brief,img+'.png'));
  assert.deepEqual([blob.readUInt32BE(16),blob.readUInt32BE(20)],[1536,1024]);
  return {name,img,blob,start,mid,end,first:mid-start,last:end-mid,time:end-start};
}));
const riders=[a,b], front=b.first-a.first, back=a.last-b.last, margin=a.time-b.time;
assert.deepEqual([a.first,a.last,a.time,b.first,b.last,b.time,front,back,margin],[62,68,130,65,61,126,3,7,4]);
assert.equal(back-front,margin);
const paper='#F7F6EE', dark='#090A0E', neon='#DAFF35', soft='#D9DDE3', white='#FCFDF8';
const sec=n=>n+'초';
const type=(pt, color=white, alignment='left',bold=true,italic=false)=>style(pt,color,{bold,alignment,italic,wrap:'none'});
const title=(caption)=>{assert(!/[.。]$/.test(caption));return caption;};
const label=(s,name,value,frame,...args)=>text(s,name,value,box(...frame),type(...args));
const picture=(s,rider,[left,top,width,height],x,y,w,detail)=>{
  const h=height/width*w;
  assert(x>=0 && y>=0 && x+w<=1536 && y+h<=1024.0001);
  const alt=(rider===a?'주황 유니폼을 입은 윤슬':'파란 유니폼을 입은 다온')+detail+' 행사에서 만든 가상 선수 삽화.';
  const pic=s.images.add({blob:rider.blob,contentType:'image/png',position:box(left,top,width,height),alt});
  pic.crop={left:x/1536,right:1-(x+w)/1536,top:y/1024,bottom:Math.max(0,1-(y+h)/1024)};
  pic.name=rider.name+' 경기 삽화';
  descriptions.push({name:pic.name,alt});
};
// Each exhibit is one editable table. The layout keeps the same riders in the same columns across the vote and reveal.
function board(s,x,y,cw,rh,values,recipe) {
  const sum=v=>v.reduce((a,b)=>a+b,0);
  const table=s.tables.add({rows:rh.length,columns:cw.length,left:x,top:y,width:sum(cw),height:sum(rh),columnWidths:cw,values});
  table.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false};
  table.borders.assign(quiet);
  rh.forEach((height,r)=>{
    table.rows[r].height=height;
    cw.forEach((_,c)=>{
      const cell=table.getCell(r,c);
      const [pt,ink,align,bold,italic,bg,rule=quiet,padding=0]=recipe(r,c);
      cell.fill=bg;
      cell.margins={left:0,top:0,right:padding,bottom:0};
      cell.borders={left:quiet,right:quiet,top:rule,bottom:quiet};
      cell.text.style={...type(pt,ink,align,bold,italic),verticalAlignment:'middle'};
      cell.anchor='middle';
    });
  });
}
const source='바람제 계측실 가상 기록지';
const art='주최 측이 제공한 인공지능 삽화 orange.png의 윤슬과 blue.png의 다온. 특정 시점의 위치를 나타내지 않는다.';
const intro=layout('여름 경기 포스터',{
  Title:[box(608,115,658,429),{...type(142,dark,'left',true,true),lineSpacing:0.92}],
});
{
  const s=intro(neon,{Title:title('오늘의\n레이스')});
  // The two portraits overlap at the shoulders like the two halves of the printed title.
  picture(s,a,[0,0,560,456],710,28,538,'의 헬멧과 고글, 앞으로 숙인 어깨. 다온의 초상 위에 배치했다.');
  picture(s,b,[0,276,670,444],602,0,670,'의 헬멧과 고글, 앞으로 숙인 어깨. 윤슬의 초상 아래에 배치했다.');
  label(s,'행사명','바람제',[632,52,565,74],35,dark,'left',true,true);
  label(s,'종목','사이클 개인 기록전',[630,593,580,77],33,dark,'left',true,false);
  notes(s,[
    '[0:00~0:10] [위아래 헬멧을 차례로 짚는다.]',
    '“바람제 여러분! 주황 유니폼 윤슬, 파란 유니폼 다온. 방금 그 승부, 다시 볼까요?”',
    '[1초 두 얼굴을 보여 준 뒤 출발 장면으로 넘긴다.]',
  ],[source+'의 선수와 경기 방식.',art]);
}
const start=layout('출발 신호',{
  Title:[box(24,24,1232,94),type(52,white,'center',true,true)],
  Subtitle:[box(24,125,1232,65),type(25,soft,'center',false)],
});
{
  const s=start(dark,{Title:title('윤슬 출발! 10초 뒤에 다온'),Subtitle:title('경기장 시계 하나로 두 선수의 통과 시각을 잽니다')});
  for(const [i,rider] of riders.entries()) {
    picture(s,rider,[41+622*i,169,576,384],0,0,1536,'의 자세와 자전거 전체. 몸을 낮춰 핸들을 잡았다.');
    label(s,'출발 선수',rider.name,[66+622*i,591,171,92],41,white,'center');
    label(s,'출발 시각',sec(rider.start),[232+622*i,557,321,156],87,neon,'right',true,true);
  }
  notes(s,[
    '[0:10~0:26] [왼쪽 윤슬에서 오른쪽 다온으로 시선을 옮긴다.]',
    '“윤슬이 출발합니다! 경기장 시계가 갑니다. 십 초 뒤 다온 출발!”',
    '[1초 두 시각을 함께 보여 준다.]',
    '“코스는 같습니다. 각자 출발한 뒤 결승까지 덜 걸린 선수가 이깁니다.”',
  ],[source+'의 출발 열과 개인 기록전 규칙. 두 출발 시각은 한 대의 경기장 시계로 쟀다.',art]);
}
const split=layout('구간 승부',{
  Title:[box(558,55,695,86),type(44,dark,'left',true,true)],
  '시간 차이':[box(546,122,699,241),type(143,dark,'left',true,true),'body'],
  '구간 설명':[box(561,382,675,70),type(22,dark,'left',true),'body'],
});
function half(isFirst) {
  const s=split(isFirst?paper:neon,{
    Title:title(isFirst?'전반은 윤슬이 우세':'다온의 역전 우승'),
    '시간 차이':sec(isFirst?front:margin)+' 차',
    '구간 설명':isFirst?'중간 통과 시각에서 출발 시각을 뺍니다.':'전반에 3초 뒤진 다온이 후반에 7초를 벌었습니다.',
  });
  const bg=isFirst?paper:neon;
  picture(s,isFirst?a:b,[0,0,565,720],825,isFirst?12:0,650,'의 얼굴과 핸들을 쥔 손, 앞바퀴 일부.');
  const data=isFirst?
    [['선수','중간 통과','출발 시각','전반 소요'],...riders.map(r=>[r.name,sec(r.mid),'− '+sec(r.start),'= '+sec(r.first)])]:
    [['선수','전반','후반','전체 소요'],...riders.map(r=>[r.name,sec(r.first),sec(r.last),sec(r.time)])];
  board(s,565,451,[94,182,164,211],[55,76,76],data,(r,c)=>[
    r===0?18:c===0?27:30,dark,c?'right':'left',r===0||c===0||c===(isFirst?3:2),r!==0&&c===0,bg,
    r===1?{style:'solid',fill:dark,width:2}:quiet
  ]);
  return s;
}
{
  const s=half(true);
  notes(s,[
    '[0:26~0:43] [중간 통과 열에서 두 선수를 차례로 짚는다.]',
    '“코스의 절반! 윤슬은 육십이 초, 다온은 칠십오 초에 통과합니다.”',
    '[각 줄의 출발 시각을 빼며 오른쪽 끝으로 이동한다.]',
    '“통과는 십삼 초 차. 다온은 칠십오 초에서 십 초를 빼서 육십오 초. 윤슬이 삼 초 빨랐죠!”',
  ],[source+'의 중간 지점과 출발 열. 윤슬은 62−0=62초, 다온은 75−10=65초. 두 통과 시각의 차이는 75−62=13초, 전반 소요 시간의 차이는 65−62=3초.','주최 측 제공 삽화 orange.png에서 윤슬을 확대했다.']);
}
const compare=layout('결승선의 두 기록',{
  Title:[box(22,17,1236,102),type(49,white,'center',true,true)],
  '주황 선수':[box(48,161,218,110),type(46,white,'left',true,true),'body'],
  '파랑 선수':[box(688,161,218,110),type(46,white,'left',true,true),'body'],
});
function outcome(revealed) {
  const data=[
    [sec(a.end),'결승 시각',sec(b.end)],
    [(revealed?'− ':'')+sec(a.start),'출발 시각',(revealed?'− ':'')+sec(b.start)],
    [revealed?sec(a.time):'?','달린 시간',revealed?sec(b.time):'?'],
  ];
  const s=compare(dark,{Title:title(revealed?'다온의 4초 차 우승!':'출발부터 결승까지 덜 걸린 선수는?'),'주황 선수':a.name,'파랑 선수':b.name});
  for (const [i,rider] of riders.entries()) {
    picture(s,rider,[640*i,114,640,224],0,i?0:29,1460,'의 얼굴과 상체, 핸들을 잡은 두 손.');
  }
  board(s,0,338,[488,304,488],[104,102,176],data,(r,c)=>{
    const end=r===2;
    return [c===1?(end?29:24):(end?71:44),end?dark:c===1?soft:white,'center',true,c!==1,end?neon:dark];
  });
  return s;
}
{
  const s=outcome(false);
  notes(s,[
    '[0:43~1:03] [두 선수의 결승 시각을 순서대로 가리킨다.]',
    '“윤슬이 백삼십 초에 결승선을 먼저 통과합니다. 육 초 뒤 다온도 들어옵니다.”',
    '[출발 시각에서 물음표로 시선을 유도한다.]',
    '“오늘의 승자는? 이름을 외쳐 주세요!”',
    '[6초 말없이 관중의 답을 기다린 뒤 다음 장을 연다.]',
  ],[source+'의 출발과 결승선 통과 열. 경기장 시계의 결승 통과 시각 차이는 136−130=6초.',art]);
}
{
  const s=outcome(true);
  notes(s,[
    '[1:03~1:20] [두 물음표가 기록으로 바뀌면 오른쪽 아래를 짚는다.]',
    '“다온입니다!”',
    '[1초 환호를 받는다.]',
    '“윤슬은 백삼십 초를 달렸죠. 다온은 백삼십육 초에서 출발 전 십 초를 빼면 백이십육 초. 다온이 사 초 빨랐습니다!”',
  ],[source+'의 전체 기록 계산. 윤슬은 130−0=130초, 다온은 136−10=126초. 전체 기록 차이는 130−126=4초.',art]);
}
{
  const s=half(false);
  notes(s,[
    '[1:20~1:40] [전반과 후반을 번갈아 짚은 뒤 전체 기록에 머문다.]',
    '“승부를 바꾼 후반, 윤슬은 육십팔 초, 다온은 육십일 초!”',
    '[1초 가운데 후반 열을 함께 본다.]',
    '“다온이 칠 초를 벌었습니다. 전반에 잃은 삼 초를 만회하고도 사 초가 남죠. 두 선수에게 박수!”',
    '[2초 박수를 받으며 마친다.]',
  ],[source+'의 전반과 후반. 윤슬은 130−62=68초, 다온은 136−75=61초가 후반에 걸렸다. 후반 7초에서 전반 3초를 빼면 4초 차이다. 62+68=130초, 65+61=126초.','주최 측 제공 삽화 blue.png에서 다온을 확대했다. 계측 사이의 위치나 역전 시점은 알 수 없다.']);
}
// Retain the individual native crops and picture descriptions despite the exporter's repeated binary parts.
await fs.mkdir(dest);
const prepared=path.join(dest,'prepared');
const sourceDeck=path.join(prepared,'out','deck.pptx');
const compact=path.join(prepared,'private','media.pptx');
const proposal=path.join(prepared,'private','pictures.json');
const candidate=path.join(dest,'candidate.pptx');
const tables=[3,4,5,6];
await finish(deck,prepared,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:tables,requiredNativeChartOwnerSlides:[]});
const run=(program,args)=>execFileSync(program,args,{encoding:'utf8'});
const describe=path.join(resources,'scripts','picture_text.py');
run('python3',['tools/compact_media.py',sourceDeck,compact]);
const review=JSON.parse(run('python3',[describe,compact]));
assert.equal(review.pictures.length,descriptions.length);
for (const [i,pic] of review.pictures.entries()) {
  assert.equal(pic.name,descriptions[i].name);
  pic.description=descriptions[i].alt;
}
await fs.writeFile(proposal,JSON.stringify(review,null,2));
run('python3',[describe,compact,'--descriptions',proposal,'--save-as',candidate]);
run(process.execPath,['tools/refinalize.mjs',dest,sourceDeck,family,'12192000,6858000','6',tables.join(','),'-']);
const output=path.join(dest,'out','deck.pptx');
assert.deepEqual(JSON.parse(run('python3',[describe,output])).pictures,review.pictures);
await fs.mkdir(path.join(dest,'private'));
await fs.rename(path.join(dest,'checks.json'),path.join(dest,'private','checks.json'));
await fs.rename(path.join(prepared,'preview'),path.join(dest,'preview'));
await fs.rename(prepared,path.join(dest,'private','prepared'));
await fs.rename(candidate,path.join(dest,'private','candidate.pptx'));
console.log('Finalized',output);
