import path from 'node:path';
import fs from 'node:fs/promises';
const [dest, input, resources] = process.argv.slice(2);
if (!dest || !input || !resources) throw Error('결과 경로, 자료, 제작 자원을 지정하세요.');
const { createDeck, box, quiet, finish } = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const { layout, text, style, notes } = deck;
const { fox, hare } = Object.fromEntries(await Promise.all(['fox','hare'].map(async name =>
  [name, await fs.readFile(path.join(input, name+'.png'))])));
const ivory='#FFF6DF', amber='#FFB45F', ice='#82E8FA', mist='#C2D4DB', gold='#FFDA84';
const night='linear(35deg, #0A4656 0%, #071B2B 35%, #0C0D1F 65%, #49222C 100%)';
const lake='linear(35deg, #0E3543 0%, #081623 36%, #0B0F20 66%, #391C25 100%)';
const still='linear(90deg, #071020 0%, #040914 53%, #0C2331 100%)';
const dawn='linear(90deg, #0D1122 0%, #381622 46%, #150F1C 100%)';
const t=(pt,c=ivory,bold=false,alignment='center')=>
  style(pt,c,{bold,alignment,verticalAlignment:'middle',wrap:'none'});
const word=(s,name,str,x,y,w,h,pt,c,bold,align)=>
  text(s,name,str,box(x-w/2,y-h/2,w,h),t(pt,c,bold,align));
const cover=layout('밤숲 우체국',{Title:[box(180,244,920,182),t(85,ivory,true)]});
const page=layout('불빛을 따라',{Title:[box(32,35,1216,95),t(39,ivory,true)]});
const close=layout('편지를 쓴 친구',{Title:[box(265,28,750,125),t(52,ivory,true)]});
function lamp(s,bytes,left,top,w){
  const alt=bytes===fox?'금빛 꼬리를 휘날리며 왼쪽으로 달리는 여우 종이등':'두 귀를 날리며 오른쪽으로 뛰어오르는 토끼 종이등';
  const obj=s.images.add({blob:bytes,contentType:'image/png',alt,fit:'contain',position:box(left,top,w,2*w/3)});
  obj.lockAspectRatio=true;
}
const promise='의뢰문 「밤숲 우체국의 약속」. 토끼는 0초, 2초, 8초에, 여우는 0초, 2초, 6초에 등을 켠다. 두 시계의 주기는 각각 12초다.';
const record='의뢰문 「오늘 밤의 기록」. 관측기가 중간에 도착해 연달아 기록한 네 시각은 0초, 4초, 10초, 12초다. 가상의 관측 기록이다.';
const lamps='작품용으로 제공한 AI 종이등 그림 hare.png와 fox.png.';
const clocks={토끼:[0,2,8],여우:[0,2,6]};
const observations=[0,4,10,12];
const gaps=observations.slice(1).map((v,i)=>v-observations[i]);
function startAtFour(list){
  const i=list.findIndex((v,j)=>(list[(j+1)%3]-v+12)%12===4);
  if(i<0) throw Error('4초 간격이 없습니다.');
  const times=Array.from({length:4},(_,n)=>list[(n+i)%3]);
  const waits=times.slice(1).map((v,n)=>(v-times[n]+12)%12);
  return {times,waits};
}
const candidates=Object.entries(clocks).map(([name,times])=>({name,...startAtFour(times)}));
const matches=candidates.filter(row=>row.waits.every((v,i)=>gaps[i]===v));
if(matches.length!==1 || matches[0].name!=='여우') throw Error('두 시계와 기록을 확인하세요.');
// Keep the first four times fixed. Each horizontal step equals one second on the stopwatch.
const points=observations.map(n=>112+88*n);
function readings(s,appeared){
  observations.forEach((v,i)=>word(s,'관측기에서 본 '+(i+1)+'번째 불빛',v+'초',
    points[i],260, i===2||i===3?176:180,116,appeared?36:43,appeared?mist:ivory,false));
}
{
  const s=cover(night,{Title:'밤숲 우체국'});
  // Each lamp occupies the clear corner beside the title. Only transparent margins enter its box.
  lamp(s,hare,39,16,505);
  lamp(s,fox,661,342,565);
  notes(s,[
    '[0:00~0:11] [두 등 사이의 제목을 짚고 2초 동안 고요를 둔다.]',
    '“쉿, 밤숲 우체국에 편지가 왔어요. 누가 불빛으로 썼을까요?”',
    '[두 친구를 차례로 바라보다 0:11에 넘긴다.]'
  ],['의뢰문 「밤숲 우체국」 도입부. 가상의 등불 축제 이야기다.',lamps]);
}
{
  const s=page(lake,{Title:'12초마다 시계가 0초로 돌아와요'});
  lamp(s,hare,78,146,515);
  lamp(s,fox,666,143,551);
  const choices=[['토끼',ice,337],['여우',amber,941]];
  for(const [name,color,cx] of choices) {
    word(s,'친구의 시계',name+'가 등을 켜는 때',cx,518,445,64,25,color,true);
    word(s,name+'가 등을 켜는 시각',clocks[name].map(v=>v+'초').join('   '),cx,604,525,108,42,ivory,true);
  }
  notes(s,[
    '[0:11~0:29] [두 시계를 번갈아 짚는다.] “자기 시계가 이 숫자를 가리키면 등을 한 번 켜요.”',
    '[왼쪽부터 손끝으로 박자를 짚는다.] “토끼는 영 초, 이 초, 팔 초. 여우는 영 초, 이 초, 육 초.”',
    '“열두 초가 지나면 다시 영 초예요.” [첫 숫자로 손을 돌려 0:29에 넘긴다.]'
  ],[promise,lamps]);
}
{
  const s=page(lake,{Title:'오늘 밤, 누가 보냈을까요?'});
  word(s,'관측기 설명','관측기는 중간에 와서 처음 본 불빛을 0초로 적었어요.',640,158,1190,63,23,mist);
  readings(s,false);
  lamp(s,hare,40,366,334);
  lamp(s,fox,913,359,331);
  for(const [name,color,cx] of [['토끼',ice,479],['여우',amber,801]]) {
    word(s,'투표할 친구',name,cx,459,245,89,35,color,true);
    word(s,name+'의 약속',clocks[name].map(v=>v+'초').join('  '),cx,559,286,65,24,ivory);
  }
  notes(s,[
    '[0:29~0:53] [왼쪽 첫 기록에서 시작한다.] “관측기가 늦게 왔어요. 처음 본 불빛에 초시계를 눌렀죠.”',
    '[네 시각을 왼쪽부터 짚는다.] “영 초, 사 초, 십 초, 십이 초. 빠짐없이 네 번이에요.”',
    '“토끼라면 손!” [왼쪽 토끼를 짚고 4초 동안 기다린다.]',
    '“여우라면 손!” [오른쪽 여우를 짚고 4초 동안 기다린다.] [정답을 말하지 않고 0:53에 넘긴다.]'
  ],[record,promise,lamps]);
}
{
  const s=page(still,{Title:'불빛 사이에 몇 초가 흘렀나요?'});
  word(s,'시계의 주인','관측기에 찍힌 시각',640,157,1000,60,23,mist);
  readings(s,true);
  gaps.forEach((v,i)=>word(s,'불빛 사이의 간격 '+(i+1),v+'초',
    (points[i]+points[i+1])/2,370,228,132,72,gold,true));
  word(s,'두 친구의 공통점','두 친구 모두 4초를 기다릴 때가 있어요.',640,529,1150,80,28,ivory,true);
  word(s,'토끼의 첫 간격','토끼는 8초부터 다음 0초까지',331,612,602,65,24,ice);
  word(s,'여우의 첫 간격','여우는 2초부터 6초까지',948,612,565,65,24,amber);
  notes(s,[
    '[0:53~1:17] [첫 기록을 짚는다.] “영 초는 누구 시계였죠?” [2초 동안 기다린다.] “관측기죠.” [네 기록을 두 개씩 짚는다.] “영에서 사까지 사 초, 사에서 십까지 육 초, 십에서 십이까지 이 초.”',
    '[아래 왼쪽을 짚는다.] “토끼도 팔 초에서 시계가 다시 영이 될 때까지 사 초를 기다려요.”',
    '[오른쪽을 짚는다.] “여우도 이 초에서 육 초까지 사 초지요.” [양쪽을 번갈아 본 뒤 1:17에 넘긴다.]'
  ],[record,promise,'관측 간격은 4−0, 10−4, 12−10이다. 토끼의 마지막 불빛에서 다음 주기까지 12−8=4초, 여우의 두 번째부터 세 번째까지 6−2=4초다.']);
}
{
  const s=page(lake,{Title:'4초를 기다린 다음엔요?'});
  const rows=[{name:'관측기',times:observations,waits:gaps},...candidates];
  const values=rows.map(({times,waits})=>times.flatMap((v,i)=>[v+'초',...(i<3?[waits[i]+'초 뒤']:[])]));
  const colors=[ivory,ice,amber];
  const tbl=s.tables.add({left:219,top:135,width:1014,height:474,rows:3,columns:7,
    columnWidths:[108,171,110,236,110,171,108],values});
  tbl.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false};
  tbl.borders.assign(quiet);
  for(const [r,row] of values.entries()){
    tbl.rows[r].height=158;
    const cy=214+158*r;
    if(r) lamp(s,r===1?hare:fox,46,cy-70,149);
    word(s,'시계 주인 '+r,rows[r].name,120,cy+(r?43:0),171,49,r?20:25,colors[r],true);
    row.forEach((v,c)=>{
      const cell=tbl.getCell(r,c);
      cell.fill='none';
      cell.margins={left:0,top:0,bottom:0,right:0};
      cell.anchor='center';
      cell.borders={top:quiet,right:quiet,bottom:quiet,left:quiet};
      cell.text.style=t(c===3?42:c%2?28:21,c%2?colors[r]:mist,c===3);
    });
  }
  word(s,'시계 약속','세 간격을 더하면 12초예요. 그다음엔 같은 순서로 반복돼요.',640,656,1190,65,22,mist);
  notes(s,[
    '[1:17~1:44] [세 줄에서 첫 간격을 세로로 짚는다.] “둘 다 사 초를 기다리는 곳은 한 군데뿐이에요.”',
    '[위와 가운데 줄의 굵은 글자를 짚는다.] “그다음에 관측기는 육 초를 기다렸죠. 토끼라면 벌써 이 초 만에 불이 켜져요.”',
    '[아래 줄을 왼쪽부터 짚는다.] “여우 시계의 이 초부터 읽어요. 사 초 뒤, 육 초 뒤, 이 초 뒤. 이렇게 한 바퀴가 반복돼요.”',
    '“누가 썼죠?” [3초 동안 대답을 듣고 1:44에 넘긴다.]'
  ],[record,promise,'4초 간격부터 읽으면 토끼 시계는 8, 0, 2, 8초로 간격은 4, 2, 6초다. 여우 시계는 2, 6, 0, 2초로 간격은 4, 6, 2초다. 주기를 넘어가는 간격은 이전 값에서 12초까지 센다.',lamps]);
}
{
  const s=close(dawn,{Title:'여우가 보냈어요!'});
  // Leave the air above the fox and the space below its paws free for the words of the letter.
  lamp(s,fox,156,20,968);
  word(s,'다음 편지를 읽는 방법','4초 다음 간격이 6초면 여우, 2초면 토끼예요.',640,597,1190,69,28,gold,true);
  word(s,'간격을 한 바퀴 읽는 법','4초가 맨 끝에 오면 첫 간격을 보세요.',640,662,1190,68,23,ivory);
  notes(s,[
    '[1:44~2:00] [여우의 코끝을 짚고 한 호흡 쉬며 말한다.] “여우였어요! 사 초 다음 간격이 육 초면 여우, 이 초면 토끼예요.”',
    '[마지막 줄을 따라 짚는다.] “사 초가 맨 끝이면 처음으로 돌아가요.”',
    '“잘 자, 여우야.” [2초 동안 그대로 두고 2:00에 마친다. 넘기지 않는다.]'
  ],[record,promise,'두 시계 모두 4초 간격이 한 주기에 한 번뿐이므로, 어느 불빛에서 시작해도 그 뒤의 간격을 확인하면 된다. 연속한 세 간격이 정확히 한 주기다. 맨 끝 간격이 4초라면, 그다음 간격은 처음 관찰한 간격과 같다.','작품용으로 제공한 AI 여우 종이등 그림 fox.png.']);
}
await finish(deck,dest,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[5],requiredNativeChartOwnerSlides:[]});
