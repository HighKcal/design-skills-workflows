import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { box, photographicDeck } from './photographs.mjs';

const [dest, version='echo'] = process.argv.slice(2);
assert(['echo', 'match'].includes(version), 'Choose echo or match.');
const echo = version === 'echo';
const family = echo ? 'Yeon Sung' : 'Bagel Fat One';
const {layout, notes, photo, text, style, save} = await photographicDeck(family, dest);
const sources = 'runs/0024/frozen/brief';
const animals = {};
for (const name of ['fox','hare']) {
  animals[name] = {w:1536,h:1024,blob:await fs.readFile(sources+'/'+name+'.png'),contentType:'image/png'};
}
const dark='#070F21', milk='#FFF7DF', frost='#93F6FF', ember='#FF9861', honey='#FFDF87';
const middle = { alignment:'center', verticalAlignment:'middle', wrap:'none' };
function slot(x,y,w,h,size,color=milk) {
  return [box(x,y,w,h),style(size,color,middle)];
}
const label = (s,name,value,x,y,w,h,pt,color=milk) =>
  text(s,name,value,box(x,y,w,h),style(pt,color,middle));
const show = (s,who,id,alt,frame,crop) => photo(s,animals[who],who+' '+id,alt,frame,crop);
const fox = (s,...args)=>show(s,'fox',...args);
const hare = (s,...args)=>show(s,'hare',...args);
const sky = 'linear(118deg, #042932 0%, #071721 34%, #0F0D1F 61%, #34121A 100%)';
const dusk = 'linear(328deg, #072233 0%, #080B1B 42%, #180B22 69%, #390E1C 100%)';

const violet = 'linear(86deg, #281030 0%, #150D28 62%, #12102E 100%)';
const teal = 'linear(84deg, #1A1038 0%, #0D1030 60%, #04324D 100%)';
const sun = 'linear(12deg, #320F21 0%, #230C23 43%, #2B1424 100%)';

// Check every possible start, including the first flash after the clock wraps.
const brief = await fs.readFile(sources+'/request.md','utf8');
const seconds = row => Array.from(row.matchAll(/(\d+)초/g), m => +m[1]);
const period = +brief.match(/(\d+)초마다/)[1];
const seen = seconds(brief.match(/\*\*(.+?)\*\*/)[1]);
const waits = a => a.slice(1).map((x,i)=>(x-a[i]+period)%period);
const rhythm = waits(seen);
function firstGap(who) {
  const flash = seconds(brief.split('\n').find(line=>line.startsWith('| '+who+' |')));
  const cycle = flash.concat(flash);
  const matches=flash.map((_,i)=>cycle.slice(i,i+4)).filter(arr => waits(arr)[0]===rhythm[0]);
  assert.equal(matches.length,1);
  return [flash, matches[0], waits(matches[0])];
}
assert.deepEqual([period,seen,rhythm],[12,[0,4,10,12],[4,6,2]]);
assert.deepEqual(firstGap('토끼'),[[0,2,8],[8,0,2,8],[4,2,6]]);
assert.deepEqual(firstGap('여우'),[[0,2,6],[2,6,0,2],[4,6,2]]);

const agreement = '《밤숲 우체국》의 가상 기록, 「밤숲 우체국의 약속」. 12초마다 같은 시각을 되풀이한다.';
const observation = '같은 의뢰의 「오늘 밤의 기록」. 한 친구의 연속 네 불빛이 관측기에서 0, 4, 10, 12초로 기록됐다.';
const explanation = '한 번씩 있는 4초 간격부터 세면 토끼는 8→0→2→8초라 간격이 4, 2, 6초다. 여우는 2→6→0→2초라 4, 6, 2초로 관측과 같다.';
const credits = '그림은 이 의뢰에 첨부된 AI 제작 종이등 fox.png와 hare.png에서 해당 부분을 잘랐다.';

const lines = echo ? [
  [
    "[0:00~0:12]",
    "[1초 동안 조용히 긴 귀와 꼬리 끝을 번갈아 가리킨다.]",
    "“쉿. 밤숲 우체국에 불빛 편지가 왔어요. 긴 귀가 살랑, 꼬리가 살랑. 누구지?”",
    "[귀와 꼬리에서 손을 떼며 넘긴다.]"
  ],
  [
    "[0:12~0:29]",
    "[두 종이등 아래의 숫자를 차례로 짚는다.]",
    "“토끼는 영 초, 이 초, 팔 초에 반짝. 여우는 영 초, 이 초, 육 초에 반짝. 친구들 시계는 십이 초에 영 초로 돌아가요. 다시 영, 이, 팔. 영, 이, 육.”",
    "[각 줄의 마지막 숫자에서 맨 처음으로 손을 돌린 뒤 넘긴다.]"
  ],
  [
    "[0:29~0:52]",
    "[관측기의 네 시각을 왼쪽부터 짚는다.]",
    "“친구 시계는 계속 가요. 뒤늦게 온 관측기만 처음 본 빛에 영 초로 맞췄어요. 영, 사, 십, 십이 초. 토끼라면 한 손, 여우라면 두 손!”",
    "[6초 동안 손을 들게 한다. 답을 밝히지 않는다.]",
    "[첫 불빛 자리에 손을 대고 넘긴다.]"
  ],
  [
    "[0:52~1:10]",
    "[관측기의 네 시각 사이를 짚으며 위의 말과 연결한다.]",
    "“빛과 빛 사이를 같이 세요. 넷, 여섯, 둘. 두 친구 모두 한 바퀴에 딱 한 번 넷을 기다려요.”",
    "[2초 동안 관객과 함께 손가락 네 개를 편다.]",
    "“코끝이 보이죠? 넷 다음을 볼까요?”",
    "[맨 위 넷을 짚은 채 넘긴다.]"
  ],
  [
    "[1:10~1:39]",
    "[맨 위 넷부터 읽는다. 토끼의 코에서 둘째 줄로 가며 아홉, 열, 열하나, 영에 맞춰 손가락을 하나씩 편다.]",
    "“토끼는 팔 초부터 아홉, 열, 열하나, 영. 넷이죠. 그런데 둘 뒤에 벌써 반짝! 편지는 아직 깜깜해요.”",
    "[2초 동안 토끼의 둘과 편지의 여섯을 번갈아 짚는다. 여우 줄에서는 여섯을 짚고 한 호흡 쉰다.]",
    "“여우는 이 초부터 육 초까지 넷. 영 초까지 여섯, 다시 둘. 편지랑 같은 줄, 다 같이!”",
    "[3초 동안 여우 줄을 짚어 관객이 말하게 하고 넘긴다.]"
  ],
  [
    "[1:39~2:00]",
    "[여우의 꼬리를 짚고, 맨 아래를 왼쪽부터 한 말씩 짚는다.]",
    "“관측기가 불빛 하나 늦게 오면 여섯, 둘, 넷. 이어서 여섯, 둘, 넷. 넷 다음에 여섯이면 여우, 둘이면 토끼! 이제 답장할까요?”",
    "[금빛 두 말에서 제목으로 손을 올린다.]",
    "“여우야, 잘 받았어!”",
    "[3초 동안 관객의 답장을 듣고 그대로 마친다.]"
  ]
] : [
  [
    "[0:00~0:12]",
    "[1초 동안 코끝 두 곳을 차례로 본다.]",
    "“누가 밤숲 우체국에 불빛 편지를 두고 갔을까요? 둘 다 눈을 꼭 감고 있네요.”",
    "[두 눈 사이를 가리킨 채 넘긴다.]"
  ],
  [
    "[0:12~0:30]",
    "[토끼 줄과 여우 줄의 시각을 차례로 짚는다.]",
    "“토끼는 영 초, 이 초, 팔 초에. 여우는 영 초, 이 초, 육 초에 반짝! 각자 시계가 십이 초에 닿으면 영 초로 돌아가요. 한 바퀴에 세 번씩 켜죠.”",
    "[두 친구의 처음으로 손을 돌린 뒤 넘긴다.]"
  ],
  [
    "[0:30~0:53]",
    "[관측기 숫자 네 개를 왼쪽부터 짚는다.]",
    "“친구 시계는 계속 가요. 뒤늦게 온 관측기만 처음 본 빛에 영 초로 맞췄어요. 영, 사, 십, 십이 초. 토끼라면 한 손, 여우라면 두 손!”",
    "[6초 동안 기다려 관객이 고르게 한다.]",
    "[맨 앞 두 숫자를 짚은 뒤 넘긴다.]"
  ],
  [
    "[0:53~1:19]",
    "[관측기에서 아래로 손을 내리고 각 줄 첫 시각과 다음 시각을 짚는다.]",
    "“관측기는 사 초를 기다렸죠? 두 친구는 언제 그만큼 기다릴까요? 토끼는 팔 초부터 처음으로 돌아갈 때. 여우는 이 초에서 육 초까지. 둘 다 한 바퀴에 딱 한 번이에요.”",
    "[2초 동안 나란한 세 줄을 짚는다.]",
    "“이제 관측기로만 볼까요?”",
    "[세 손가락을 펴고 넘긴다.]"
  ],
  [
    "[1:19~1:43]",
    "[위의 두 번째 시각에서 토끼의 코끝, 파란 육 초까지 짚는다.]",
    "“토끼는 영 초에서 이 초까지 둘. 관측기 사 초에 둘을 더하면 육 초. 너무 빨라요!”",
    "[여우의 코끝에서 세 번째 빛으로 올라간다.]",
    "“여우는 육 초에서 영 초까지 여섯. 짝을 찾아볼까요?”",
    "[3초 동안 관객이 주황색과 노란색을 찾게 한다. 십 초 두 곳에서 위의 십이 초로 손을 옮긴다.]",
    "“십 초! 십이 초까지 또 둘!”",
    "[마지막 숫자에 손을 둔 채 넘긴다.]"
  ],
  [
    "[1:43~2:00]",
    "[여우와 글씨를 번갈아 짚는다.]",
    "“여우야, 안녕!”",
    "[2초 동안 여우에게 손을 흔든다.]",
    "“관측기가 한 번 늦게 오면요? 불빛 사이를 세요. 여섯, 둘, 넷. 넷 다음은 맨 앞! 여섯이면 여우, 둘이면 토끼!”",
    "[넷에서 처음의 여섯으로 손을 돌리고 여우와 눈을 맞추며 마친다.]"
  ]
];

function perform(s,n) {
  notes(s,lines[n-1],[agreement,...(n>=3?[observation]:[]),...(n>=4?[explanation]:[]),credits]);
}

// Keep the four sightings fixed on the turn to 4, then the three spoken waits on the turn to 5.
if (echo) {
  {
    const s=layout('밤하늘',{Title:slot(66,194,1148,328,145)})(sky,{Title:'밤숲 우체국'});
    hare(s,'귀','토끼의 긴 귀 두 가닥이 오른쪽에서 뻗어 온다.',box(666,0,614,242),[279,109,666]);
    fox(s,'꼬리','여우의 꽃무늬 꼬리가 아래에서 피어오른다.',box(0,459,728,261),[625,112,911]);
    perform(s,1);
  }

  {
    const s=layout('두 친구의 약속',{
      Title:slot(40,27,1200,106,54),
      Subtitle:slot(62,131,1156,68,32)
    })(sky,{Title:'자기 시계를 보고 불을 켜요', Subtitle:'열두 초가 지나면 다시 0초로 돌아와요'});
    hare(s,'약속','귀를 길게 펄럭이며 오른쪽으로 뛰는 토끼 등.',box(89,193,490,329),[0,0,1500]);
    fox(s,'약속','꽃잎을 달고 왼쪽으로 달려오는 여우 등.',box(655,154,595,405),[0,0,1504]);
    for(const [i,who] of ['토끼','여우'].entries()) {
      const x=50+599*i,c=i?ember:frost;
      label(s,who+' 시계',who,x,503,574,78,38,c);
      label(s,who+' 불빛',i?'0초   2초   6초':'0초   2초   8초',x,576,574,103,55);
    }
    perform(s,2);
  }

  {
    const sheet = layout('처음 본 빛',{
      Title:slot(31,142,1218,94,51),
      Subtitle:slot(55,245,1170,62,29)
    });
    const s=sheet(dark,{Title:'누구의 편지일까요?', Subtitle:'친구의 시계는 그대로, 관측기만 0초부터!'});
    hare(s,'은빛','토끼 등의 한지에 수놓은 별무늬.', box(0,0,1280,135),[407,499,665]);
    fox(s,'금빛','여우 등의 한지에 수놓은 꽃무늬.',box(0,585,1280,135),[375,503,707]);
    for (const [i,v] of ['0초','4초','10초','12초'].entries())
      label(s,'관측 '+i,v,187+238*i,302,193,142,68);
    label(s,'투표','토끼라면 한 손, 여우라면 두 손!',82,459,1116,98,39,honey);
    perform(s,3);
  }
  {
    const s=layout('가만히 세어 봐요',{Title:slot(19,11,1242,108,43)})(sky,{Title:'불빛 사이에 몇 초를 기다렸나요?'});
    for (const [i,v] of ['0초','4초','10초','12초'].entries())
      label(s,'관측 '+i,v,187+238*i,302,193,142,68);
    label(s,'편지','오늘 온 편지',469,102,342,61,26,honey);
    for(const [j,beat] of ['넷','여섯','둘'].entries())
      label(s,'기다린 초 '+j,beat,302+j*238,141,199,136,66,honey);
    hare(s,'살짝','왼쪽 귀퉁이에 토끼 코가 들어온다.',box(0,405,235,315),[1183,112,151]);
    fox(s,'살짝','오른쪽에서 여우 코가 들어온다.',box(1042,405,238,315),[0,171,156]);
    label(s,'한 번','넷을 기다릴 때는 한 바퀴에 딱 한 번',143,531,994,98,36);
    perform(s,4);
  }

  {
    const s=layout('함께 외쳐요',{Title:slot(92,11,1096,108,43)})(sky,{Title:'넷 다음에 여섯일까, 둘일까?'});
    hare(s,'대사','토끼가 둘째 줄을 부른다.',box(0,227,324,493),[1118,110,212]);
    fox(s,'대사','여우가 셋째 줄을 부른다.',box(954,351,326,369),[0,121,234]);
    for(const [i,beats] of [['넷','여섯','둘'],['넷','둘','여섯'],['넷','여섯','둘']].entries()){
      const hue=[honey,frost,ember][i];
      for(const [j,beat] of beats.entries())
        label(s,'박'+i+j,beat,302+j*238,141+i*193,199,136,66,hue);
    }
    label(s,'편지','오늘 온 편지',469,102,342,61,26,honey);
    label(s,'토끼','토끼 시계  8초에서 0초',389,289,502,61,25,frost);
    label(s,'여우','여우 시계  2초에서 6초',389,482,502,61,25,ember);
    perform(s,5);
  }

  {
    const s=layout('돌고 도는 편지',{Title:slot(35,5,1210,119,64,milk)})(dusk,{Title:'여우야, 잘 받았어!'});
    fox(s,'답장','등을 밝힌 여우가 꼬리를 날리며 달려간다.',box(208,93,864,434),[0,110,1536]);
    label(s,'두 번','첫 불빛을 놓쳤다면 두 번 이어 읽어요',27,513,1226,69,29);
    for(const [i,word] of ['여섯','둘','넷','여섯','둘','넷'].entries())
      label(s,'반복 '+i,word,99+i*173+(i>=3?52:0),576,163,109,57,(i===2||i===3)?honey:milk);
    perform(s,6);
  }
} else {
  // Here the third sighting and its prediction line up.
  {
    const s=layout('눈인사',{Title:slot(25,31,1230,243,129,honey)})(teal,{Title:'밤숲 우체국'});
    hare(s,'첫 만남','파란 토끼 등이 반짝인다.',box(0,169,619,551),[954,61,384]);
    fox(s,'첫 편지','주황 여우 등이 반짝인다.',box(649,214,631,506),[0,130,505]);
    perform(s,1);
  }

  {
    const s=layout('한 바퀴',{Title:slot(48,8,1184,126,56,milk),Subtitle:slot(152,128,976,67,31,honey)})(teal,
       {Title:'한 바퀴에 세 번 반짝!',Subtitle:'친구들 시계는 12초가 되면 0초로 돌아가요'});
    hare(s,'달려','토끼가 작은 등을 밝힌다.',box(137,214,318,207),[0,0,1536]);
    fox(s,'달려','여우 꼬리가 바람에 날린다.',box(69,422,398,247),[0,34,1536]);
    for (const [i,who] of ['토끼','여우'].entries()) {
      label(s,'친구 '+i,who,463,247+228*i,194,128,38,i?ember:frost);
      for(const [k,n] of (i?[0,2,6]:[0,2,8]).entries())label(s,who+' 불 '+k,n+'초',669+k*178,247+228*i,175,128,52);
    }
    perform(s,2);
  }

  {
    const s=layout('밤에 온 편지',{Title:slot(38,31,1204,128,56), Subtitle:slot(50,173,1180,73,33)})(violet,
      {Title:'누가 보낸 빛일까요?',Subtitle:'친구의 시계는 그대로, 관측기만 0초부터!'});
    for(const [k,n] of [0,4,10,12].entries())label(s,'기록 '+k,n+'초',62+289*k,267,291,172,80,honey);
    hare(s,'한 손','토끼 등이 보낸 거라면 한 손.',box(0,410,322,310),[1021,59,358]);
    fox(s,'두 손','여우 등이 보낸 거라면 두 손.',box(935,407,345,313),[0,97,405]);
    label(s,'투표','토끼라면 한 손\n여우라면 두 손',292,458,696,218,40);
    perform(s,3);
  }

  {
    const s=layout('두 번 반짝',{Title:slot(28,16,1224,111,49),Subtitle:slot(58,153,1164,71,30,milk)})(violet,
      {Title:'첫 두 번은 둘 다 맞아요',Subtitle:'4초를 기다리는 때는 한 바퀴에 딱 한 번이에요'});
    for(const [i,who] of ['관측기','토끼 시계','여우 시계'].entries()){
      const color=[honey,frost,ember][i],y=225+139*i;
      const times=[seen,firstGap('토끼')[1],firstGap('여우')[1]][i];
      label(s,'시계 '+i,who,84,y,323,113,37,color);
      for(const k of [0,1])label(s,'시각 '+i+k,times[k]+'초',395+k*504,y,270,120,58,color);
      label(s,'기다림 '+i,'4초 뒤',654,y+14,255,89,33,milk);
    }
    perform(s,4);
  }

  {
    const s=layout('가로지르는 시간',{Title:slot(40,22,1200,111,50)})(violet,{Title:'관측기에 세 번째로 찍힐 시각은?'});
    for(const [k,n] of [0,4,10,12].entries())label(s,'관측 '+k,n+'초',62+289*k,126,291,137,58,k===2?honey:milk);
    hare(s,'조금','토끼가 관측기에 6초로 찍힐 때 달려든다.',box(24,236,390,260),[0,0,1536]);
    fox(s,'많이','여우는 10초에 도착한다.',box(902,333,367,234),[0,30,1536]);
    label(s,'토끼 셋','6초',427,247,242,151,80,frost);
    label(s,'여우 셋','10초',642,389,282,155,80,ember);
    label(s,'토끼 기다림','관측기 4초에서 2초 뒤',65,567,549,84,27,frost);
    label(s,'여우 기다림','관측기 4초에서 6초 뒤',662,567,546,84,27,ember);
    perform(s,5);
  }

  {
    const s=layout('늦어도 안녕',{Title:slot(36,62,690,158,73,honey)})(sun,{Title:'여우야, 안녕!'});
    fox(s,'사뿐','여우가 앞발을 들고 눈을 감아 인사한다.',box(710,0,570,720),[0,87,471]);
    label(s,'기다리는 법','첫 빛을 놓치면? 불빛 사이를 세요',29,260,699,83,27,milk);
    for(const [i,n] of ['여섯','둘','넷'].entries()) label(s,'한 칸 늦게 '+i,n,70+i*210,338,202,145,60,i===1?milk:honey);
    label(s,'또 한 바퀴','넷 다음은 맨 앞의 여섯!\n또 여우네요',39,501,691,153,34,milk);
    perform(s,6);
  }
}

await save(6);
