import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const [destination, input, resources] = process.argv.slice(2);
if (!resources) throw Error('저장할 새 폴더와 자료 폴더 두 곳을 지정해 주세요.');
const {createDeck, box, finish, quiet} = await import(path.resolve('tools/engine.mjs'));

// 친구의 시계와 관측기의 초시계는 출발점이 다르다. 한 바퀴의 세 간격을
// 순서 그대로 돌려서 첫 간격이 같은 경우만 남긴다.
const story = await fs.readFile(path.join(input, 'request.md'), 'utf8');
const times = phrase => Array.from(phrase.matchAll(/(\d+)초/g), m=>Number(m[1]));
const period = Number(story.match(/(\d+)초마다/)[1]);
const log = times(story.match(/\*\*([^*]+)\*\*/)[1]);
const deltas = a => a.slice(1).map((v,i)=>v-a[i]);
const observed = {who:'관측기', stamps:log, waits:deltas(log)};
const animals = [
  {id:'hare',who:'토끼',color:'#90E3F3',alt:'긴 귀를 뒤로 날리며 오른쪽으로 뛰는 푸른 토끼 종이등'},
  {id:'fox',who:'여우',color:'#FFB175',alt:'금빛 꼬리를 휘날리며 왼쪽으로 뛰는 주황빛 여우 종이등'}
];
for (const friend of animals) {
  friend.bytes = await fs.readFile(path.join(input, friend.id+'.png'));
  friend.promise = times(story.split('\n').find(line=>line.startsWith('| '+friend.who+' |')));
  const patterns = friend.promise.map((_,start)=>{
    const stamps = Array.from({length:log.length},(_,j)=>friend.promise[(start+j)%friend.promise.length]);
    const waits = deltas(stamps).map(t=>(t+period)%period);
    return {stamps, waits};
  });
  const anchor = patterns.filter(p=>p.waits[0]===observed.waits[0]);
  assert.equal(anchor.length,1);
  Object.assign(friend,anchor[0]);
}
const [hare, fox] = animals;
assert.deepEqual([period,log,observed.waits,hare.waits,fox.waits],
  [12,[0,4,10,12],[4,6,2],[4,2,6],[4,6,2]]);

const book=createDeck('Noto Serif CJK KR');
const {layout, text, style, notes}=book;
const cream='#FFF0D1', straw='#FFDA90', palest='#D4E1F0';
const dusk='linear(0deg, #183F5A 0%, #09152D 36%, #180F22 65%, #5C211B 100%)';
const glow='linear(0deg, #102D46 0%, #09162F 36%, #170F22 64%, #401B1C 100%)';
const dark='linear(90deg, #060F21 0%, #0D1D34 66%, #1C3352 100%)';
const dawn='linear(104deg, #090F23 0%, #180F20 47%, #59231C 100%)';
const ink=(pt,color=cream,bold=false,more={})=>style(pt,color,{
  wrap:'none',alignment:'center',verticalAlignment:'middle',bold,...more});
const cover=layout('두 등 사이', {Title:[box(401,125,478,386),ink(83,cream,true,{lineSpacing:0.95})]});
const heading=[box(38,34,1204,96),ink(39,cream,true)];
const storyPage=layout('숲속 무대', {Title:heading});
const setup=layout('두 시계', {Title:heading, Subtitle:[box(52,139,1176,58),ink(24,palest)]});
const closing=layout('불빛 편지', {Title:[box(210,20,810,137),ink(52,cream,true)]});
function open(make,background,Title,Subtitle){
  for(const value of [Title,Subtitle]) if(value) assert(!/[.。]$/.test(value));
  return make(background,{Title,Subtitle});
}
function line(page,name,value,x,y,w,pt,color=cream,bold=false){
  return text(page,name,value,box(x-w/2,y-pt,w,2*pt),ink(pt,color,bold));
}
function seconds(page,role,t,x,y,w,pt,unitPt,color=cream){
  const q=line(page,role,t+'초',x,y,w,pt,color,true);
  if(unitPt!==pt) q.text.get('초').fontSize=unitPt*4/3;
}
function light(page,subject,frame,area=[0,0,1536,1024],detail=''){
  const [x,y,w,h]=area;
  assert(Math.abs((frame.width/frame.height)/(w/h)-1)<.003);
  assert(x>=0 && y>=0 && x+w<=1536 && y+h<=1024);
  const picture=page.images.add({
    blob:subject.bytes,contentType:'image/png',position:frame,alt:detail||subject.alt,
    crop:{left:x/1536,right:(1536-x-w)/1536,top:y/1024,bottom:(1024-y-h)/1024},
  });
  picture.name=detail||subject.alt;
}
const art='이 작품을 위해 AI로 만든 종이등 그림 fox.png와 hare.png를 의뢰인이 제공했습니다.';
const rule='의뢰 원문 「밤숲 우체국의 약속」의 두 시계와 점등 시각.';
const record='의뢰 원문 「오늘 밤의 기록」에 있는 가상의 연속 관측값과 관측 조건.';
const area=(left,top,width)=>box(left,top,width,width*2/3);


// 시계 숫자의 가로 위치와 표의 열 너비는 같은 시간 척도를 쓴다.
// 불이 켜진 순간은 칸 경계에, 불빛과 불빛 사이의 시간은 칸 안에 둔다.
function rhythm(page,row,left,top,px,large=false) {
  const duration=row.waits.reduce((x,y)=>x+y);
  assert.equal(duration,period);
  const height=large?137:82;
  const tickY=top-(large?68:32);
  let clock=left;
  row.stamps.forEach((time,i)=>{
    seconds(page,row.who+'의 '+(i+1)+'번째 시각',time,clock,tickY,
      large?170:124,large?44:22,large?33:22,palest);
    if(i<row.waits.length) clock+=row.waits[i]*px;
  });
  const tbl=page.tables.add({
    rows:1, columns:3, left,top,width:duration*px,height,
    columnWidths:row.waits.map(t=>t*px),values:[row.waits.map(v=>v+'초')]
  });
  tbl.name=row.who+'의 불빛 사이에 기다린 시간';
  tbl.styleOptions={headerRow:false,totalRow:false,firstColumn:false,lastColumn:false,
    bandedRows:false,bandedColumns:false};
  tbl.rows[0].height=height;
  for(let c=0;c<3;c++){
    const cell=tbl.getCell(0,c), lit=c===(large?0:1);
    cell.anchor='center';
    cell.fill=lit?'linear(90deg, #FFECBE 0%, #FFCF77 100%)':c===2?'#334B68':'#243955';
    cell.margins={left:0,right:0,top:0,bottom:0};
    cell.borders={left:quiet,top:quiet,right:quiet,bottom:quiet};
    cell.text.style=ink(large?55:34,lit?'#341F22':cream,true);
  }
}

{
  const scene=open(cover,dusk,'밤숲\n우체국');
  // 두 얼굴이 제목 쪽을 바라본다. 투명한 여백만 제목 상자와 포개진다.
  light(scene,hare,box(0,0,516,720),[1064,0,305,426],'눈을 감고 코를 든 토끼 종이등의 얼굴');
  light(scene,fox,box(763,0,517,720),[0,26,392,546],'토끼를 마주 보고 눈을 감은 여우 종이등의 얼굴');
  notes(scene,[
    '[0:00~0:11] [2초 동안 두 친구의 감은 눈을 가만히 바라본다.]',
    '“쉿. 밤숲 우체국이에요. 오늘 밤 등 하나가 빛으로 편지를 썼대요.”',
    '[두 코 사이를 짚고 0:11에 손으로 넘긴다.]',
  ],['의뢰 원문 「밤숲 우체국」 도입부. 가상의 등불 축제 이야기입니다.',art]);
}
{
  const scene=open(setup,glow,'두 친구가 등을 켜는 때','두 시계는 12초마다 다시 0초로 돌아가요');
  light(scene,hare,area(74,213,516));
  light(scene,fox,area(653,207,570));
  for(const [i,a] of animals.entries()){
    const mid=i?946:334;
    line(scene,a.who+' 이름',a.who,mid-191,610,145,30,a.color,true);
    a.promise.forEach((v,j)=>seconds(scene,a.who+' 등이 켜지는 때 '+(j+1),v,mid-52+134*j,609,126,39,27));
  }
  notes(scene,[
    '[0:11~0:30] [제목 아래 시계 설명을 짚는다.] “둘의 시계는 십이 초마다 영으로 돌아가요.”',
    '[각 줄에서 같은 두 숫자를 짚는다.] “영 초, 이 초엔 둘 다 불을 켜요.”',
    '[두 줄의 마지막을 차례로 짚는다.] “그다음엔 토끼는 팔 초, 여우는 육 초. 이 약속을 계속 지켜요.”',
    '[한 바퀴를 손으로 그린 뒤 0:30에 넘긴다.]',
  ],[rule,art]);
}
{
  const scene=open(setup,glow,'누가 불빛 편지를 보냈을까요?','뒤늦게 온 관측기는 처음 본 빛을 0초로 적었어요');
  log.forEach((t,i)=>seconds(scene,'관측기가 기록한 시각 '+(i+1),t,182+302*i,300,276,85,39,straw));
  light(scene,hare,area(35,419,310));
  light(scene,fox,area(915,418,325));
  for(const [i,a] of animals.entries()){
    const x=i?791:479;
    line(scene,a.who+' 투표',i?'여우는 두 손':'토끼는 한 손',x,497,281,29,a.color,true);
    line(scene,a.who+' 약속',a.promise.map(t=>t+'초').join(', '),x,568,290,22,palest);
  }
  notes(scene,[
    '[0:30~0:55] [맨 왼쪽 숫자에서 시작한다.] “관측기가 늦게 와서 처음 본 빛에 영을 맞췄어요. 친구 시계는 계속 돌고 있었죠.”',
    '[네 숫자를 쓸어 짚는다.] “빠짐없이 네 번. 누가 보냈을까요? 토끼는 한 손, 여우는 두 손!”',
    '[8초 동안 손을 들게 한다. 양쪽을 고르게 바라보며 정답을 암시하지 않는다.]',
    '[손을 내려 보이고 0:55에 넘긴다.]',
  ],[record,rule,art]);
}
{
  const scene=open(storyPage,dark,'불빛 사이에 몇 초를 기다렸나요?');
  rhythm(scene,observed,118,314,87,true);
  // 다시 나타난 두 친구의 시선이 질문으로 모인다.
  light(scene,hare,box(0,480,441,240),[678,0,735,400],'아래에서 고개를 내민 토끼 종이등');
  light(scene,fox,box(864,495,416,225),[0,120,624,337],'아래에서 고개를 내민 여우 종이등');
  line(scene,'첫 간격','토끼도 여우도',640,557,450,26,straw,true);
  line(scene,'두 후보','4초를 기다릴 때가 있어요.',640,619,496,23,palest);
  notes(scene,[
    '[0:55~1:13] [작은 시각 두 개와 그 사이 칸을 짝지어 짚는다.]',
    '“영에서 사까지 사 초. 사에서 십까지 육 초. 십에서 십이까지 이 초를 기다렸죠.”',
    '[왼쪽 칸으로 돌아간다.] “토끼도 여우도 사 초를 기다릴 때가 있어요. 그다음은요?”',
    '[2초 동안 가운데 칸에 손을 멈춘다.] [1:13에 넘긴다.]',
  ],[record,rule,'연속 두 시각의 차는 4−0=4, 10−4=6, 12−10=2초입니다. 표의 너비는 기다린 시간에 비례합니다.',art]);
}
{
  const scene=open(storyPage,dark,'4초 다음엔 몇 초를 기다리나요?');
  for(const [r,a] of [observed,hare,fox].entries()) {
    const y=210+171*r;
    line(scene,a.who+' 시계',r?a.who+' 시계':'관측기',145,y-32,238,23,a.color||palest,true);
    line(scene,a.who+' 간격','기다린 시간',145,y+41,245,21,cream);
    rhythm(scene,a,292,y,74);
  }
  notes(scene,[
    '[1:13~1:45] [각 줄의 첫 칸을 위에서 아래로 짚는다.] “둘 다 이 초, 사 초, 육 초씩 기다려요. 사 초는 한 바퀴에 딱 한 번이죠.”',
    '[토끼의 처음 두 시각을 짚고 가운데와 끝 칸으로 옮긴다.] “토끼는 팔 초에서 영 초로 돌아갈 때죠. 그다음엔 이 초, 육 초.”',
    '[여우의 시각과 그 사이 칸을 함께 짚는다.] “여우라면 처음 본 빛은 이 초. 육 초까지 사 초, 영으로 돌아올 때까지 육 초, 그다음 이 초.”',
    '[첫 줄과 두 후보의 밝은 칸을 비교한다.] “어느 줄이 똑같죠?” [3초 동안 대답을 듣는다.] [1:45에 넘긴다.]',
  ],[rule,record,'토끼가 8초에 처음 보였다면 다음 시각은 0, 2, 8초입니다. 12−8=4초 뒤에 2초를 기다립니다.',
    '여우가 2초에 처음 보였다면 다음 시각은 6, 0, 2초입니다. 6−2=4초 뒤에 12−6=6초를 기다립니다.']);
}
{
  const scene=open(closing,dawn,'“내가 보냈어!”');
  // 제목은 여우의 귀와 꼬리 사이 어두운 오목한 공간을 쓴다.
  light(scene,fox,box(82,102,1116,515),[0,155,1536,709]);
  line(scene,'다음 편지 읽는 법','4초 다음에 6초를 기다리면 여우, 2초면 토끼예요.',640,651,1220,26,cream,true);
  notes(scene,[
    '[1:45~2:00] [여우 얼굴을 짚으며 낭랑한 목소리로 바꾼다.] “내가 보냈어!” [원래 목소리로 돌아온다.] “여우네요!”',
    '[아래 문장을 짚는다.] “사 초 다음이 육 초면 여우, 이 초면 토끼! 사 초가 끝이면 첫 칸을 봐요.”',
    '[2초 동안 여우가 달려가는 쪽을 바라본다.] [2:00에 화면을 그대로 두고 마친다.]',
  ],[rule,record,'연속 관측의 간격 4, 6, 2초는 처음 본 등불이 여우 시계의 2초일 때만 가능합니다. 한 바퀴에 간격 세 개가 반복되므로 네 번을 봤을 때 마지막 간격이 4초라면 그다음은 첫 간격과 같습니다.',
    '의뢰인이 제공한 AI 종이등 그림 fox.png.']);
}
await finish(book,destination,{
  explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[4,5],requiredNativeChartOwnerSlides:[]
});
