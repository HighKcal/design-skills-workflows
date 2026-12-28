import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const [dest, brief, resource] = process.argv.slice(2);
if (!dest || !brief || !resource) throw Error('결과와 입력 폴더 두 곳을 지정하세요.');
const {createDeck, finish, box} = await import(path.resolve('tools/engine.mjs'));
const D = createDeck('Noto Serif CJK KR');
const {layout, style, text, notes} = D;
const art = Object.fromEntries(await Promise.all(['fox','hare'].map(async name =>
  [name, await fs.readFile(path.join(brief, name + '.png'))])));

const DUSK='linear(9deg, #0C3042 0%, #10142C 46%, #3D1E2A 100%)';
const NIGHT = 'linear(72deg, #081A2F 0%, #0D112A 57%, #24172D 100%)';
const LIGHT = 'linear(61deg, #0B102A 0%, #27142B 53%, #542328 100%)';
const PAPER = '#FFF3D8', LIT='#FFD37F', MIST='#C0D2E1', FLAME='#FFAD72', ICE='#80DFFF';
const f = (pt, color=PAPER, bold=false, alignment='center') =>
  style(pt, color, {wrap:'none',bold,alignment,verticalAlignment:'middle'});
function word(s,name,value,x,y,w,h,pt,color=PAPER,bold=false,align='center') {
  return text(s,name,value,box(x-w/2,y-h/2,w,h),f(pt,color,bold,align));
}
function seconds(s, name, n, x, y, w, h, pt, unitPt, color, bold=true) {
  const t=word(s,name,n+'초',x,y,w,h,pt,color,bold);
  t.text.get('초').fontSize=unitPt*4/3;
}
const descriptions=[];
function lamp(s,which,x,y,width,alt) {
  const description=alt ?? (which==='fox'?'주황빛 여우 종이등':'푸른빛 토끼 종이등');
  descriptions.push({slide:D.presentation.slides.items.length,description});
  const height=width/1.5;
  const image=s.images.add({blob:art[which],contentType:'image/png',
    alt:description,
    fit:'contain',position:box(x-width/2,y-height/2,width,height)});
  image.lockAspectRatio=true;
}

// Reversible picture framing in the slide. Both complete PNGs stay embedded.
function portrait(s,which,left,sourceX,sourceW,sourceH,scale,description) {
  descriptions.push({slide:D.presentation.slides.items.length,description});
  const image=s.images.add({blob:art[which],contentType:'image/png',alt:description,
    position:box(left,720-sourceH*scale,sourceW*scale,sourceH*scale),fit:'cover'});
  image.crop={left:sourceX/1536,top:0,right:1-(sourceX+sourceW)/1536,bottom:1-sourceH/1024};
  image.lockAspectRatio=true;
}
const origin = '가상 이야기 「밤숲 우체국」';
const promise = origin + ' 중 ‘밤숲 우체국의 약속’. 각자 12초마다 같은 시각에 등을 켠다.';
const received = origin + ' 중 ‘오늘 밤의 기록’. 한 친구가 보낸 연속 네 번의 불빛을 관측기가 중간부터 기록했다.';
const artSource = '이 이야기를 위해 AI로 만든 종이등 그림 fox.png와 hare.png.';
const cast = [
  {key:'fox',who:'여우',when:[0,2,6],color:FLAME},
  {key:'hare',who:'토끼',when:[0,2,8],color:ICE},
];
const period=12, record=[0,4,10,12];
const differences = a => a.slice(1).map((n,i)=>n-a[i]);
const observed = differences(record);
const friends = cast.map(c=>{
  const times=[...c.when,period], gaps=differences(times);
  const first=gaps.indexOf(observed[0]);
  const aligned=[...gaps.slice(first),...gaps.slice(0,first)];
  return {...c,times,gaps,aligned};
});
const matches = friends.filter(c=>c.aligned.every((n,i)=>n===observed[i]));
if(matches.length!==1 || matches[0].key!=='fox') throw Error('기록과 대사를 확인하세요.');

const cover=layout('밤숲 우체국',{Title:[box(70,45,1140,204),f(103,PAPER,true)]});
const heading=[box(54,33,1172,102),f(42,PAPER,true)];
const page=layout('두 친구의 약속',{Title:heading});
const ballot=layout('오늘 밤의 편지',{
  Title:heading,Subtitle:[box(65,146,1150,69),f(25,MIST)]
});
const clue=layout('기다린 시간',{Title:heading});
const end=layout('답장',{Title:[box(72,12,1090,141),f(62,PAPER,true,'left')]});

{
  const s=cover(DUSK,{Title:'밤숲 우체국'});
  // Preserve the rabbit’s raised paw. Only transparent corners overlap.
  portrait(s,'hare',0,685,851,524,0.88,'왼쪽에서 고개를 든 푸른 토끼 종이등의 얼굴.');
  portrait(s,'fox',651,0,629,565,1,'오른쪽에서 토끼를 마주 보는 여우 종이등의 얼굴.');
  notes(s,[
    '[0:00~0:12] [2초 제목에서 두 친구의 얼굴로 눈을 옮긴다.]',
    '“쉿. 둘 다 눈을 감았네요. 누가 몰래 불빛으로 편지를 썼을까요?”',
    '[두 친구의 눈을 번갈아 짚고 0:12에 손으로 넘긴다.]',
  ],[origin+'의 첫 장면. 보낸 친구는 둘 중 하나다.',artSource]);
}
{
  const s=page(NIGHT,{Title:'12초마다 시계가 한 바퀴 돌아요'});
  for(const [i,c] of friends.entries()){
    const x=339+i*602;
    lamp(s,c.key,x,334,i===0?554:488);
    word(s,c.who+' 이름',c.who,x-202,582,122,90,33,c.color,true);
    c.when.forEach((n,j)=>seconds(s,c.who+' 시각 '+(j+1),n,x-59+j*132,580,127,118,49,25,PAPER));
  }
  notes(s,[
    '[0:12~0:31] [제목에서 한 바퀴를 그리며 말한다.]',
    '“두 친구의 시계는 십이 초마다 영으로 돌아가요.”',
    '[왼쪽 숫자부터 하나씩 짚는다.] “여우는 영 초, 이 초, 육 초에 반짝!”',
    '[오른쪽 숫자를 짚는다.] “토끼는 영 초, 이 초, 팔 초에 반짝! 늘 이렇게 반복해요.”',
    '[2초 두 친구의 마지막 숫자에 시선을 둔다.] [0:31에 손으로 넘긴다.]',
  ],[promise,'여우 시계는 0초, 2초, 6초. 토끼 시계는 0초, 2초, 8초.',artSource]);
}
{
  const s=ballot(NIGHT,{
    Title:'누가 보낸 편지일까요?',
    Subtitle:'중간에 온 관측기는 처음 본 불빛을 0초로 적었어요',
  });
  word(s,'기록한 시계','관측기',148,306,172,88,29,PAPER,true);
  record.forEach((t,i)=>seconds(s,'관측 시각 '+(i+1),t,348+i*259,292,236,155,72,31,LIT));
  for (const [i,c] of friends.entries()) {
    const x=331+i*618;
    lamp(s,c.key,x,476,i===0?328:273);
    word(s,c.who+' 이름',c.who,x-176,626,111,67,26,c.color,true);
    c.when.forEach((n,j)=>seconds(s,c.who+' 시각 '+(j+1),n,x-48+j*115,624,105,78,31,21,PAPER));
  }
  notes(s,[
    '[0:31~0:56] [관측기의 첫 숫자를 짚는다.]',
    '“이미 등불이 반짝이고 있었어요. 관측기는 처음 본 빛부터 시간을 쟀죠.”',
    '[윗줄을 차례로 짚는다.] “영 초, 사 초, 십 초, 십이 초. 누굴까요?”',
    '[3초 혼자 고를 시간을 준다.] “여우라면 손!” [3초 여우를 짚고 기다린다.]',
    '“토끼라면 손!” [3초 토끼를 짚고 기다린다.] [손을 내리면 0:56에 손으로 넘긴다.]',
  ],[received,promise,artSource]);
}

// Every second takes the same 77 pixels in both scenes. The observer never moves.
// First compare the two clocks, then align the waits starting at the four-second gap.
const scale=77, start=251, xAt=t=>start+t*scale;
const rows=[{who:'관측기',times:record,gaps:observed,aligned:observed,color:PAPER},...friends];
for(const compare of [false,true]){
  const s=clue(NIGHT,{Title:compare?'4초를 기다린 다음엔?':'4초 간격은 어디에 있을까요?'});
  rows.forEach((c,i)=>{
    const y=189+i*174;
    word(s,c.who+' 이름',c.who,112,y,145,68,25,c.color,true);
    word(s,c.who+' 사이 표시','기다린 시간',112,y+68,161,54,19,MIST);
    const rhythm=compare?c.aligned:c.gaps;
    let time=0;
    for (let j=0;j<4;j++){
      if (compare && i) {
        lamp(s,c.key,xAt(time),y,120,c.who+'의 '+(j+1)+'번째 불빛. 관측 시작 후 '+time+'초에 해당.');
      } else if(i&&j===3) {
        word(s,c.who+' 다음 바퀴','다시 0초',xAt(time),y,175,65,24,c.color,true);
      } else {
        word(s,c.who+' 시각 '+(j+1),c.times[j]+'초',xAt(time),y,136,66,27,c.color,true);
      }
      if(j===3) break;
      const wait=rhythm[j];
      const focus=compare?j===1:wait===observed[0];
      seconds(s,c.who+' 간격 '+(j+1),wait,xAt(time+wait/2),y+68,126,focus?96:65,
        focus?44:27,focus?26:19,focus?(compare?c.color:LIT):MIST,focus);
      time+=wait;
    }
  });
  if (!compare) notes(s,[
    '[0:56~1:24] [관측기의 시각 두 개씩을 번갈아 짚는다.]',
    '“친구의 시계는 안 보여요. 불빛 사이를 세어 봐요. 영에서 사, 사에서 십, 십에서 십이. 사 초, 육 초, 이 초네요.”',
    '[3초 아래 두 줄에서 같은 간격을 찾게 한다.]',
    '“여우는 이 초에서 육 초까지, 토끼는 팔 초에서 다시 영 초까지. 사 초 간격은 한 바퀴에 딱 한 번씩이에요.”',
    '[여우의 가운데 간격과 토끼의 마지막 간격을 짚고 1:24에 손으로 넘긴다.]',
  ],[received,promise,'관측 간격은 4−0, 10−4, 12−10으로 4초, 6초, 2초다. 다음 바퀴 0초는 직전 0초에서 12초 뒤다.',
    '한 바퀴의 간격은 여우가 2−0, 6−2, 12−6으로 2초, 4초, 6초다. 토끼는 2−0, 8−2, 12−8로 2초, 6초, 4초다.']);
  else notes(s,[
    '[1:24~1:47] [세 줄에서 첫 두 불빛을 나란히 짚는다.]',
    '“여우는 이 초, 토끼는 팔 초부터 세면 첫 간격이 사 초죠. 다음은요? 관측기도 여우도 육 초!”',
    '[토끼의 세 번째 등을 짚는다.] “토끼는 이 초 만에 반짝! 너무 일러요.”',
    '[여우의 끝 두 등을 짚는다.] “마지막 이 초까지 맞는 친구는?” [3초 답을 기다린다.] [1:47에 손으로 넘긴다.]',
  ],[received,promise,'4초 간격은 각 바퀴에 한 번뿐이다. 여우 시계의 2초, 6초, 0초, 2초는 관측 시작 후 0초, 4초, 10초, 12초와 일치한다.',
    '토끼 시계의 8초, 0초, 2초, 8초는 관측 시작 후 0초, 4초, 6초, 12초다. 세 번째가 4초 이르다.',artSource]);
}
{
  const s=end(LIGHT,{Title:'여우가 보냈어요!'});
  // The title and closing line sit in clear areas of the transparent picture.
  lamp(s,'fox',723,359,1011,'편지를 보낸 여우 종이등이 크게 날아오른다.');
  word(s,'다음 편지 읽는 법','시작을 놓쳐도 불빛 사이의 시간을 차례로 맞춰 봐요',640,642,1160,82,28,PAPER,true);
  notes(s,[
    '[1:47~2:00] [2초 여우의 눈을 짚고 기다린다.]',
    '“여우야, 편지 잘 받았어! 다음 편지도 기다린 시간을 차례로 읽어 봐요.”',
    '[아래 문장을 따라 손을 옮긴다. 2:00에 마지막 화면을 그대로 두고 마친다.]',
  ],[promise,received,'4초, 6초, 2초 순서가 같은 여우만 일치한다. 어느 불빛부터 보아도 한 바퀴의 간격은 순환한다.',
    '이 이야기를 위해 AI로 만든 여우 종이등 그림 fox.png.']);
}
// Preserve editable lamps while storing the original picture bytes only once.
await fs.mkdir(dest);
const author=path.join(dest,'authoring');
await finish(D,author,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});

const full=path.join(author,'out','deck.pptx');
const compact=path.join(author,'private','shared.pptx');
const reviewed=path.join(author,'private','descriptions.json');
const candidate=path.join(dest,'candidate.pptx');
const describe=path.join(resource,'scripts','picture_text.py');
const python=(...args)=>execFileSync('python3',args,{encoding:'utf8'});
python('tools/compact_media.py',full,compact);
const inventory=JSON.parse(python(describe,compact));
if (inventory.pictures.length !== descriptions.length) throw Error('등불의 수를 확인하세요.');
for (const [i,pic] of inventory.pictures.entries()) {
  if (pic.slide !== descriptions[i].slide) throw Error('그림 순서를 확인하세요.');
  pic.description=descriptions[i].description;
}
await fs.writeFile(reviewed,JSON.stringify(inventory));
python(describe,compact,'--descriptions',reviewed,'--save-as',candidate);
execFileSync(process.execPath,['tools/refinalize.mjs',dest,full,'Noto Serif CJK KR','12192000,6858000','6','-','-','--review'],{stdio:'inherit'});
