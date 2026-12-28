import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const [destination, input, resources] = process.argv.slice(2);
assert(destination && input && resources);
const {createDeck, finish, box, quiet} = await import(path.resolve('tools/engine.mjs'));
const brief = await fs.readFile(path.join(input,'request.md'),'utf8');
const {fox, hare} = Object.fromEntries(await Promise.all(['fox','hare'].map(async key =>
  [key, await fs.readFile(path.join(input,key+'.png'))])));
const seconds = s => Array.from(s.matchAll(/(\d+)초/g), m=>Number(m[1]));
const rule = name => seconds(brief.split('\n').find(row=>row.startsWith('| '+name+' |')));
const foxClock = rule('여우'), hareClock = rule('토끼');
const observed = seconds(brief.match(/\*\*(.+?)\*\*/)[1]);
const period = Number(brief.match(/(\d+)초마다/)[1]);
const differences = seq => seq.slice(1).map((v,i)=>(v-seq[i]+period)%period);
const gaps = differences(observed);
const rotate = clock => {
  const start = clock.findIndex((t,i) => (clock[(i+1)%clock.length]-t+period)%period===gaps[0]);
  assert(start >= 0);
  const seq=Array.from({length:4},(_,k)=>clock[(k+start)%clock.length]);
  return [seq,differences(seq)];
};
const [hareTimes,hareWait] = rotate(hareClock);
const [foxTimes,foxWait] = rotate(foxClock);
assert.deepEqual([period,observed,gaps],[12,[0,4,10,12],[4,6,2]]);
assert.deepEqual([hareTimes,hareWait,foxTimes,foxWait],[[8,0,2,8],[4,2,6],[2,6,0,2],gaps]);

const book=createDeck('Noto Serif CJK KR');
const {layout,style,text,notes}=book;
const ivory='#FFF3D9', snow='#B1EAF1', amber='#FFAF68', gold='#FFDA86', mist='#CED7E4';
const night='linear(328deg, #12465B 0%, #0A1B32 30%, #100F24 62%, #552334 100%)';
const dusk='linear(350deg, #10384C 0%, #09182D 32%, #100F24 65%, #401C2C 100%)';
const dawn='linear(18deg, #140F24 0%, #281024 60%, #64262E 100%)';
const font=(pt,color=ivory,bold=false,align='center')=>style(pt,color,{
  alignment:align,verticalAlignment:'middle',bold,wrap:'none'
});
const cover=layout('숲의 입구',{Title:[box(60,258,1160,184),font(86,ivory,true)]});
const chapter=layout('두 친구',{Title:[box(45,38,1190,94),font(42,ivory,true)]});
const letter=layout('불빛 편지',{
  Title:[box(45,38,1190,94),font(42,ivory,true)],
  Subtitle:[box(55,145,1170,65),font(23,mist)]
});
const answer=layout('배달',{Title:[box(45,17,1190,108),font(50,ivory,true)]});
function page(make,bg,Title,Subtitle) {
  for (const value of [Title,Subtitle].filter(Boolean)) assert(!value.endsWith('.'));
  return make(bg,{Title,Subtitle});
}
function label(s,name,line,cx,cy,w,h,pt,color=ivory,bold=false) {
  return text(s,name,line,box(cx-w/2,cy-h/2,w,h),font(pt,color,bold));
}
function lamp(s,kind,x,y,w) {
  const a=kind==='토끼';
  const im=s.images.add({blob:a?hare:fox,contentType:'image/png',fit:'contain',
    alt:a?'긴 귀를 뒤로 날리며 오른쪽으로 뛰는 푸른 토끼 종이등':'금빛 꼬리를 펼치고 왼쪽으로 뛰는 주황빛 여우 종이등',
    position:box(x,y,w,w*2/3)});
  im.name=kind+' 종이등';
}
const clockText = clock=>clock.map(v=>v+'초').join(', ');
const rules='의뢰문 「밤숲 우체국의 약속」, 두 친구의 시계와 12초 반복 규칙.';
const record='의뢰문 「오늘 밤의 기록」, 한 친구가 연속으로 켠 네 번의 불빛. 관측기는 처음 본 순간을 0초로 삼았다.';
const art='의뢰인이 이 작품을 위해 제공한 AI 그림 두 점, hare.png와 fox.png.';
const xs=observed.map(t=>130+85*t);
function marks(s) {
  observed.forEach((v,i)=>{
    const item = label(s,'관측기가 기록한 '+(i+1)+'번째 시각',v+'초',xs[i],282,166,119,52,ivory,true);
    item.text.get('초').style={fontSize:'25pt',bold:false};
  });
}
{
  const s=page(cover,night,'밤숲 우체국');
  lamp(s,'여우',681,0,567);
  lamp(s,'토끼',38,377,495);
  notes(s,[
    '[0:00~0:12] [2초 동안 두 등을 바라본다.]',
    '“쉿. 밤숲 우체국에 편지가 왔어요. 두 친구 중 하나가 불빛으로 쓴 편지래요.”',
    '[토끼와 여우를 한 번씩 짚으며 말한다. 0:12에 손으로 넘긴다.]'
  ],['의뢰문 「밤숲 우체국」의 가상 이야기와 관객 설정.',art]);
}
{
  const s=page(chapter,dusk,'12초마다 0으로 돌아오는 두 시계');
  lamp(s,'토끼',98,160,468);
  lamp(s,'여우',683,153,516);
  for (const [cx,name,times,tone] of [[331,'토끼',hareClock,snow],[941,'여우',foxClock,amber]]) {
    label(s,name+'의 약속',name+'가 등을 켜는 때',cx,527,530,60,23,tone,true);
    label(s,name+'의 시각',clockText(times),cx,609,555,97,40,ivory,true);
  }
  notes(s,[
    '[0:12~0:31] [양쪽의 시각을 짚으며 읽는다.]',
    '“두 친구는 자기 시계를 보고 등을 켜기로 했어요. 토끼는 영 초, 이 초, 팔 초. 여우는 영 초, 이 초, 육 초예요.”',
    '[맨 끝 숫자에서 첫 숫자로 손을 옮긴다.]',
    '“십이 초가 되면 다시 영 초예요. 그때 또 반짝!”',
    '[2초 동안 두 시계의 영을 짚고 0:31에 손으로 넘긴다.]'
  ],[rules,art]);
}
{
  const s=page(letter,dusk,'누가 편지를 보냈을까요?','관측기는 중간에 도착해서 처음 본 불빛을 0초로 적었어요');
  marks(s);
  lamp(s,'토끼',185,363,282);
  lamp(s,'여우',799,353,318);
  for (const [cx,name,clock,color] of [[331,'토끼',hareClock,snow],[941,'여우',foxClock,amber]]) {
    label(s,name+'의 시계',name+'    '+clockText(clock),cx,605,550,86,28,color,true);
  }
  notes(s,[
    '[0:31~0:55] [관측기의 첫 숫자를 짚고 오른쪽으로 읽는다.]',
    '“친구의 시계는 계속 가요. 늦게 온 관측기만 영 초부터 쟀어요. 영 초, 사 초, 십 초, 십이 초. 누가 보냈을까요?”',
    '[3초 동안 두 약속을 살펴보게 한다.]',
    '“토끼라면 손!” [3초 동안 왼쪽을 짚고 손을 받는다.]',
    '“여우라면 손!” [3초 동안 오른쪽을 짚고 손을 받는다.]',
    '[정답을 말하지 않고 0:55에 손으로 넘긴다.]'
  ],[rules,record,art]);
}
{
  const s=page(letter,dusk,'다음 불빛까지 얼마나 기다렸나요?','어느 시계로 재도 두 불빛 사이의 시간은 같아요');
  marks(s);
  gaps.forEach((v,i)=>{
    const item=label(s,'기다린 시간 '+(i+1),v+'초',(xs[i]+xs[i+1])/2,389,164,97,47,gold,true);
    item.text.get('초').style={fontSize:'25pt'};
  });
  lamp(s,'토끼',58,493,210);
  lamp(s,'여우',990,486,240);
  label(s,'토끼의 4초','토끼는 8초부터',448,531,365,69,24,snow,true);
  label(s,'토끼의 다음 불빛','다시 0초까지 4초',448,596,397,72,26,ivory,true);
  label(s,'여우의 4초','여우는 2초부터',827,531,365,69,24,amber,true);
  label(s,'여우의 다음 불빛','6초까지 4초',827,596,355,72,26,ivory,true);
  notes(s,[
    '[0:55~1:19] [위의 두 시각을 차례로 짚고 그 사이 금빛 숫자를 짚는다.]',
    '“불빛 사이를 세어 봐요. 영에서 사까지 사 초, 사에서 십까지 육 초, 십에서 십이까지 이 초예요.”',
    '[아래 토끼와 여우의 시계를 번갈아 짚는다.]',
    '“토끼는 팔에서 십이가 되어 영으로 돌아갈 때, 여우는 이에서 육으로 갈 때, 둘 다 사 초를 기다려요.”',
    '[2초 동안 첫 번째 기다림에 손을 둔다. 1:19에 손으로 넘긴다.]'
  ],[record,rules,'이웃한 두 기록의 차이는 4, 6, 2초다. 토끼는 12에서 8을 빼고, 여우는 6에서 2를 빼면 각각 4초다.',art]);
}
{
  const s=page(chapter,dusk,'4초 다음에는 몇 초를 기다렸나요?');
  const rows=[['','시계의 숫자(초)','','','','기다린 시간','',''],
    ['관측기',...observed,...gaps.map(n=>n+'초')],
    ['토끼',...hareTimes,...hareWait.map(n=>n+'초')],
    ['여우',...foxTimes,...foxWait.map(n=>n+'초')]];
  const widths=[174,96,96,96,96,216,162,162];
  const table=s.tables.add({rows:4,columns:8,left:91,top:158,width:1098,height:405,
    columnWidths:widths,values:rows});
  table.styleOptions={headerRow:false,totalRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false};
  const border={top:quiet,left:quiet,right:quiet,bottom:quiet};
  for (let r=0;r<4;r++) {
    table.rows[r].height=r?109:75;
    for (let c=0;c<8;c++) {
      const cell=table.getCell(r,c);
      cell.fill='none';
      cell.borders=border;
      cell.margins={top:0,left:0,right:0,bottom:0};
      cell.anchor='center';
      const tone=[mist,ivory,snow,amber][r];
      const pt=r===0?23:c===0?27:c<5?29:c===6?39:33;
      cell.text.style=font(pt,r===0?mist:c===0?tone:c<5?mist:c===6?gold:ivory,r===0||c===0||c>=5);
    }
  }
  for (const [first,last] of [[1,4],[5,7]]) table.merge({startRow:0,endRow:0,startColumn:first,endColumn:last});
  label(s,'두 친구의 차이','둘 다 2초, 4초, 6초씩 기다려요. 순서가 달라요.',640,630,1185,74,24,ivory);
  notes(s,[
    '[1:19~1:44] [첫 줄의 기다린 시간 세 개를 짚는다.]',
    '“둘 다 이 초, 사 초, 육 초씩 기다려요. 사 초부터 읽어 볼까요? 오늘 밤은 사, 육, 이.”',
    '[토끼의 시각 팔과 영, 이어서 금빛 숫자를 짚는다.]',
    '“토끼는 사, 이, 육. 두 번째가 다르죠?”',
    '[여우의 시각 이와 육에서 시작해 영과 이를 짚는다.]',
    '“여우는 이 초부터 켰다면 사, 육, 이. 세 번 다 맞네요. 어느 친구죠?”',
    '[4초 동안 관객이 부를 이름을 듣고 1:44에 손으로 넘긴다.]'
  ],[rules,record,'4초 간격은 한 바퀴에 한 번씩만 나온다. 토끼는 8초에서 시작해 0, 2, 8초로 이어진다. 여우는 2초에서 시작해 6, 0, 2초로 이어진다. 친구 시계의 0초는 그다음 바퀴의 시작이다.']);
}
{
  const s=page(answer,dawn,'여우야, 편지 잘 받았어!');
  lamp(s,'여우',142,36,996);
  const closing=label(s,'다음 편지 읽는 법','4초 다음에 6초면 여우, 2초면 토끼예요.',640,646,1180,86,27,ivory,true);
  closing.text.get('6초면 여우').fill=amber;
  closing.text.get('2초면 토끼').fill=snow;
  notes(s,[
    '[1:44~2:00] [여우의 코를 짚고 관객 쪽으로 돌아선다.]',
    '“여우야, 잘 받았어! 다음 편지도 네 번 보고, 사 초 다음을 보세요. 육 초면 여우, 이 초면 토끼예요.”',
    '[아래 문장을 왼쪽에서 오른쪽으로 짚는다.]',
    '“사 초가 맨 끝이면 맨 앞으로 돌아가요.”',
    '[2:00에 여우를 띄운 채 마친다. 더 넘기지 않는다.]'
  ],[rules,record,'세 간격이 되풀이되므로 관측을 어느 때 시작해도 4초 다음의 기다림으로 두 친구를 구별할 수 있다.','의뢰인이 이 작품을 위해 제공한 AI 여우 종이등 그림 fox.png.']);
}
await finish(book,destination,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[5],requiredNativeChartOwnerSlides:[]});
