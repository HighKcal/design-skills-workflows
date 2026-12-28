import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const [destination, input, resources] = process.argv.slice(2);
assert(destination && input && resources && process.argv.length === 5);
const { createDeck, finish, box, quiet } = await import(path.resolve('tools/engine.mjs'));
const source = await fs.readFile(path.join(input, 'request.md'), 'utf8');
const row = name => {
  const line = source.split('\n').find(s => s.startsWith('| ' + name + ' |'));
  const raw = [...line.matchAll(/(\d+)초/g)].map(m => Number(m[1]));
  assert.equal(raw.length, 3);
  const [start, middle, finish] = raw;
  return {name, start, middle, finish, first: middle - start,
    second: finish - middle, total: finish - start};
};
const y = row('윤슬');
const d = row('다온');
const racers = [y, d];
const gap = {start: d.start-y.start, finish: d.finish-y.finish, first: d.first-y.first,
  second: y.second-d.second, total: y.total-d.total};
assert.deepEqual(gap, {start:10, finish:6, first:3, second:7, total:4});
assert.deepEqual(racers.map(r=>[r.first,r.second,r.total]),[[62,68,130],[65,61,126]]);
assert.equal(gap.start-gap.finish, gap.second-gap.first);

const font = 'Noto Sans CJK KR Black';
const kit = createDeck(font);
const {layout,style,notes,text} = kit;
const acid='#D9FF2D', ink='#0D0E10', cream='#F6F6EE', muted='#BDBFBF';
const orange='#FF672D', blue='#6797FF';
const type = (pt, color, opts={}) => style(pt,color,{wrap:'none',...opts});
const sprint = (pt,color,opts={}) => type(pt,color,{italic:true,...opts});
const sec = n => n+'초';
const reference='바람제 계측실 「가상 기록지」';
const art='바람제 행사에서 AI로 만든 가상 선수 그림.';
const photo = async name => fs.readFile(path.join(input,name+'.png'));
const images = [await photo('orange'),await photo('blue')];
function athlete(s,id,position,sx,sy,sw) {
  const {width,height}=position;
  const endY=sy+height/width*sw;
  assert(sx>=0 && sy>=0 && sx+sw<=1536 && endY<=1024);
  // The full PNG is embedded. PowerPoint retains the crop on the picture.
  const athletePicture=s.images.add({blob:images[id],contentType:'image/png',position,
    alt:(id===0?'주황 유니폼의 윤슬':'파란 유니폼의 다온')+' 선수. 바람제의 가상 선수 삽화.',
    crop:{left:sx/1536,top:sy/1024,right:1-(sx+sw)/1536,bottom:1-endY/1024}});
  athletePicture.name=id?'다온 선수 그림':'윤슬 선수 그림';
}
function heading(title) {
  assert(!/[.]$/.test(title));
  return title;
}
function table(s,caption,left,top,widths,heights,values,design) {
  const sum=ns=>ns.reduce((a,b)=>a+b,0);
  const t=s.tables.add({left,top,width:sum(widths),height:sum(heights),columnWidths:widths,
    rows:values.length,columns:widths.length,values});
  t.name=caption;
  t.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,totalRow:false,
    bandedRows:false,bandedColumns:false};
  t.borders.assign(quiet);
  for(const [i,row] of values.entries()) {
    assert.equal(row.length,widths.length);
    t.rows[i].height=heights[i];
    for(let j=0;j<row.length;j++){
      const cell=t.getCell(i,j), {fill,face,edge=quiet,padding=0}=design(i,j);
      cell.fill=fill;
      cell.anchor='center';
      cell.margins={left:padding,right:padding,top:0,bottom:0};
      cell.text.style={...face,verticalAlignment:'middle'};
      cell.borders={top:quiet,left:quiet,right:quiet,bottom:edge};
    }
  }
  return t;
}
function sums(s,field,offset,measure,fill=ink) {
  const onDark=fill===ink;

  const headingRow={
    first:['선수','중간 − 출발','전반 기록'],
    second:['선수','결승 − 중간','후반 기록'],
    total:['선수','결승 − 출발','전체 기록'],
  }[measure];
  table(s,'선수별 소요 시간',54,439,[112,243,184],[61,79,79],
    [headingRow,...racers.map(r=>[r.name,sec(r[field])+' − '+sec(r[offset]),'= '+sec(r[measure])])],
    (i,j)=>({fill,face:type(i?[31,25,33][j]:21,
      !i || j===1?(onDark?muted:'#30351A'):(onDark?cream:ink),{alignment:j?'right':'left'}),
      edge:i===0?{style:'solid',width:1.5,fill:onDark?'#727275':'#778527'}:quiet}));
}
const intro=layout('바람제',{
  Title:[box(36,125,515,410),sprint(110,ink,{lineSpacing:0.77})],
  festival:[box(56,31,410,80),sprint(33,ink),'body'],
  event:[box(54,596,342,100),type(30,ink),'body'],
});
const board=layout('경기장 시계',{
  Title:[box(52,32,1177,121),sprint(61,cream)],
  Subtitle:[box(57,159,1166,66),type(26,muted)],
});
const replay=layout('구간 기록',{
  Title:[box(47,42,580,105),sprint(43,cream)],
});
const result=layout('우승 기록',{
  Title:[box(46,33,774,142),sprint(73,ink)],
});
const twoTone={type:'gradient',gradientKind:'linear',angleDeg:0,offsetScale:100000,
  stops:[{offset:0,color:ink},{offset:49999,color:ink},
    {offset:50000,color:cream},{offset:100000,color:cream}]};
{
  const s=intro(acid,{Title:heading('오늘의\n레이스'),festival:'바람제',event:'개인 기록전'});
  // The two portraits form one festival poster without a time or location.
  athlete(s,0,box(430,0,850,664),0,0,1308);
  athlete(s,1,box(327,229,953,491),0,0,1520);
  notes(s,[
    '[0:00~0:11] [주황색 유니폼에서 파란색 유니폼으로 손을 옮긴다.]',
    '“바람제 여러분! 주황 유니폼 윤슬, 파란 유니폼 다온. 다시 한번 달려 볼까요?”',
    '[1초 두 선수의 얼굴에 시선을 둔다.]',
  ],[reference+'의 개인 기록전과 참가 선수.',art+' orange.png는 윤슬, blue.png는 다온. 두 인물을 함께 배치한 포스터로 실제 경기 장면과 무관하다.']);
}
{
  const s=board(ink,{Title:heading('윤슬이 6초 먼저 들어왔습니다'),Subtitle:heading('경기장 시계에 찍힌 결승선 통과 시각')});
  for(const [i,r] of racers.entries()) {
    const col=i?blue:orange;
    const x=i?663:44;
    text(s,r.name+' 선수',r.name,box(x+12,302,315,97),sprint(52,col));
    const v=text(s,r.name+' 결승 통과 시각',sec(r.finish),box(x-7,378,575,315),sprint(153,col));
    v.text.get('초').fontSize=80*4/3;
  }
  notes(s,[
    '[0:11~0:24] [주황색 숫자를 먼저 짚고 오른쪽으로 옮긴다.]',
    '“함성이 터진 결승선입니다! 경기장 시계 백삼십 초에 윤슬이 들어옵니다. 육 초 뒤, 백삼십육 초에 다온!”',
    '[1초 두 기록을 나란히 보여 준다.]',
  ],[reference+'의 결승선 통과 열. 같은 경기장 시계에서 136초 − 130초 = 6초.']);
}
{
  const s=board(ink,{Title:heading('우승자는 누구일까요?'),Subtitle:heading('각자 출발해서 완주까지 덜 걸린 선수가 이깁니다')});
  table(s,'경기장 시계에 찍힌 시각',57,265,[260,232,323,348],[73,144,144],
    [['경기장 시계','출발','중간 지점','결승선'],...racers.map(r=>[r.name,sec(r.start),sec(r.middle),sec(r.finish)])],
    (i,j)=>({fill:ink,face:type(i===0?28:57,i===0?cream:i===1?orange:blue,
      {alignment:j===0?'left':'right',italic:i>0}),padding:6,
      edge:i===0?{style:'solid',width:2,fill:'#6B6D71'}:quiet}));
  notes(s,[
    '[0:24~0:47] [출발 열을 위에서 아래로 짚는다. 중간과 결승도 같은 시계로 읽는다.]',
    '“모두 같은 시계예요. 출발을 보세요. 다온은 십 초 늦게 떠났죠. 덜 걸린 선수가 이깁니다. 셋에 승자의 이름을 외쳐 주세요!”',
    '[5초 관중이 고를 동안 말없이 두 줄을 보여 준다.]',
    '“하나, 둘, 셋!”',
    '[2초 답을 듣고 바로 다음 장을 연다.]',
  ],[reference+'의 출발, 중간 지점 통과, 결승선 통과 두 행과 순위 규정. 윤슬이 출발할 때 경기장 시계 한 대를 0초로 맞췄다.']);
}
function section(index,headline,time,field,start,measure) {
  const s=replay(twoTone,{Title:heading(headline)});
  text(s,'구간 소요 시간 차이',sec(time),box(37,119,582,374),sprint(211,index?blue:orange));
  sums(s,field,start,measure);
  athlete(s,index,box(640,0,640,720),725,0,566);
  return s;
}
{
  const s=section(0,'전반엔 윤슬이 빨랐죠',gap.first,'middle','start','first');
  notes(s,[
    '[0:47~1:04] [왼쪽 아래 첫 줄을 읽고 곧바로 둘째 줄의 뺄셈을 짚는다.]',
    '“코스의 절반까지 되돌아가죠. 윤슬은 영 초에 출발해 육십이 초. 다온은 칠십오에서 십을 빼면 육십오 초. 윤슬이 삼 초 빨랐죠!”',
    '[1초 두 줄 끝의 소요 시간을 비교한다.]',
  ],[reference+'의 중간 지점 통과 시각에서 출발 시각을 뺀다. 윤슬 62 − 0 = 62초, 다온 75 − 10 = 65초. 65 − 62 = 3초.',art+' orange.png의 윤슬 상반신.']);
}
{
  const s=section(1,'후반엔 다온이 빨랐죠',gap.second,'finish','middle','second');
  notes(s,[
    '[1:04~1:20] [왼쪽 아래 두 줄에서 뺄셈 결과를 짚고 파란 숫자로 시선을 올린다.]',
    '“자, 후반입니다! 결승 시각에서 중간 시각을 뺍니다. 윤슬은 육십팔 초, 다온은 육십일 초! 다온이 후반에만 칠 초를 벌었어요.”',
    '[1초 후반 구간 차이를 보인다. 기록만으로 코스 위 선수들의 위치를 짐작하지 않는다.]',
  ],[reference+'의 결승선 통과 시각에서 중간 지점 통과 시각을 뺀다. 윤슬 130 − 62 = 68초, 다온 136 − 75 = 61초. 68 − 61 = 7초.',art+' blue.png의 다온 상반신.']);
}
{
  const s=result(acid,{Title:heading('다온 우승!')});
  text(s,'우승 기록 차이',sec(gap.total)+' 차',box(34,146,633,314),sprint(151,ink));
  sums(s,'finish','start','total',acid);
  athlete(s,1,box(580,103,700,567),0,0,1262);
  notes(s,[
    '[1:20~1:40] [왼쪽 큰 글씨에서 아래 완주 기록으로 내려온다.]',
    '“후반 칠 초에서 전반 삼 초를 빼면 사 초! 다온은 십 초 늦게 떠나 육 초 늦게 들어왔죠. 윤슬은 백삼십 초, 다온은 백이십육 초! 우승은 다온! 두 선수에게 큰 박수!”',
    '[2초 관중과 함께 박수로 마친다.]',
  ],[reference+'의 순위 규정과 출발, 결승선 통과 열. 윤슬 130 − 0 = 130초, 다온 136 − 10 = 126초. 130 − 126 = 4초. 구간별로도 7 − 3 = 4초.',art+' blue.png의 다온.']);
}
await finish(kit,destination,{explicitTotalSlideCount:6,
  requiredNativeTableOwnerSlides:[3,4,5,6],requiredNativeChartOwnerSlides:[]});
