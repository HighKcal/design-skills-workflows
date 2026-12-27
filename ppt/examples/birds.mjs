// Three pictures in a row, then a turn for someone who missed the lesson.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { box, photographicDeck } from './photographs.mjs';

const [dest, option] = process.argv.slice(2);
const covers = option === '--covers';
const study = option === '--study';
assert(!option || covers || study);
const { layout, text, style, notes, photo, save } = await photographicDeck('Noto Sans CJK KR', dest);
const dark = '#092D28', yellow = '#FFE845', white = '#FFFCED';
const rowWidth = 1280 / 3;
const art = {
  jay: { ko:'파랑어치', id:'32243-blue-jay', en:'Blue Jay, 1831', h:981, view:[60,83,676],
    detail:'알을 문 새 옆으로 파란 날개와 꼬리가 펼쳐져요.' },
  flamingo: { ko:'홍학', id:'32572-american-flamingo', en:'American Flamingo, 1838', h:1175,
    view:[32,185,704], detail:'분홍빛 몸에서 길게 굽은 목이 물가까지 내려가요.' },
  owl: { ko:'올빼미', id:'32262-snowy-owl', en:'Snowy Owl, 1831', h:3740, view:[49,36,707],
    detail:'한 나무 위아래에서 노란 눈 두 쌍이 이쪽을 봐요.' },
  eagle: { ko:'독수리', id:'32267-white-headed-eagle', en:'White-Headed Eagle, 1832', h:1183,
    view:[100,76,639], detail:'갈색 날개를 접고 하늘로 부리를 벌렸어요.' },
};
for (const [bird, a] of Object.entries(art)) {
  a.w = bird === 'owl' ? 2400 : 800;
  a.blob = await fs.readFile(bird === 'owl' ? 'examples/birds/32262.jpg' :
    'runs/0005/frozen/brief/' + a.id + '.jpg');
}
const first = ['jay','flamingo','owl'];
const second = ['owl','jay','flamingo'];
const third = ['eagle','owl','jay'];
const font = (pt, color = dark, bold = true, alignment = 'left', props = {}) =>
  style(pt, color, {bold, alignment, verticalAlignment:'middle', wrap:'none', ...props});
const line = (s, key, value, bounds, ...args) => text(s, key, value, box(...bounds), font(...args));
let n = 0;
function image(s, bird, role, frame, view = art[bird].view, alt = art[bird].detail, round = false) {
  const plate = art[bird];
  photo(s, plate, ++n + ' ' + role + ' ' + plate.ko, plate.ko + '. ' + alt,
    box(...frame), view.map(v => v * plate.w / 800), round ? 'ellipse' : 'rect');
}
function cue(s, birds, lines) {
  notes(s, lines, [
    'John James Audubon 원화, Robert Havell, Jr. 제작. National Gallery of Art, Washington. Public Domain. 부분 확대.',
    ...[...new Set(birds)].map(key => {
      const a = art[key];
      return a.ko + ' · ' + a.en + ' https://www.nga.gov/artworks/' + a.id;
    }),
  ]);
}

function triptych() {
  const s=layout('세 글자, 세 자리',{
    Title:[box(0,0,1280,247),font(160,dark,true,'center')],
  })(yellow,{Title:'새　도　감'});
  const shots = [
    [[132,309,402],'파란 날개와 새알을 문 부리.'],
    [[74,692,363],'홍학이 물가에 내린 길고 굽은 부리.'],
    [[90,466,312],'고개를 갸웃한 올빼미의 노란 두 눈.'],
  ];
  first.forEach((key,i) => image(s,key,'표지',[i*rowWidth,249,rowWidth,373],...shots[i]));
  line(s,'질문','그림은 네 장, 자리는 셋. 누구를 기억할까?', [30,622,1220,98],32,dark,true,'center');
  cue(s,first,[
    '[0:00~0:25] “새 도감에는 그림이 네 장 있어요. 그런데 최근에 본 그림을 담을 자리는 몇 개일까요?”',
    '[4초 손가락으로 답을 받는다] “맞아요. 딱 세 자리예요. 그럼 저 노란 눈을 기억해 두세요.”',
  ]);
}
function portrait() {
  const s=layout('고개를 기울인 새',{
    Title:[box(37,451,624,233),font(128,dark)],
  })(yellow,{Title:'새 도감'});
  image(s,'owl','표지',[0,0,1280,442],covers?[68,550,383]:[68,555,402],
    '고개를 기울인 올빼미의 노란 두 눈이 가득 차요.');
  line(s,'질문','그림은 네 장, 자리는 셋.\n누구를 기억할까?', [726,467,527,190],33,dark);
  cue(s,['owl'],[
    '[0:00~0:25] “이 노란 눈을 기억해 두세요. 새 도감 앱에 든 네 그림 중 하나예요.”',
    '[4초 바라본다] “최근에 본 그림 세 장만 남긴다면 누가 남을까요?”',
  ]);
}
function night() {
  const s=layout('나뭇가지 위의 새',{})(dark,{});
  image(s,'owl','표지',[0,0,1280,720],[38,36,647],'검은 구름 아래 흰 올빼미가 어깨 너머로 고개를 돌려요.');
  line(s,'Title','세 자리\n새 도감',[39,272,542,320],98,yellow,true,'left',{lineSpacing:0.95});
  cue(s,['owl'],[
    '[0:00~0:25] “이 노란 눈을 기억해 두세요. 새 도감에 든 네 그림 중 하나예요.”',
    '[4초 바라본다] “그런데 최근에 본 그림을 담을 자리는 딱 세 개예요. 어느 그림을 기억할까요?”',
  ]);
}

if (covers) {
  triptych();
  portrait();
  night();
  await save(3);
} else {
  if (study) triptych();
  else portrait();
  lesson();
  await save(5);
}

function lesson() {
  const question=layout('다음에 열 그림',{
    Title:[box(181,13,1060,77),font(46,yellow)],
    Rule:[box(185,90,1062,48),font(23,white,false),'body'],
  });
  const result=layout('세 자리의 변화',{
    Title:[box(41,13,1190,77),font(46,dark)],
    Rule:[box(44,90,study?1200:915,48),font(23,dark,false),'body'],
  });
  function row(s, keys, color) {
    keys.forEach((key,i)=>{
      const x = i*rowWidth;
      image(s,key,'최근에 연 그림',[x,155,rowWidth,465]);
      line(s,'그림 이름 '+i,art[key].ko,[x,623,rowWidth,52],28,color,true,'center');
      const last = !study && keys === third ? '지금 줄에서 가장 오래전' : '가장 오래전';
      line(s,'순서 '+i,['가장 최근','그 직전',last][i],
        [x,672,rowWidth,38],19,color,false,'center');
    });
  }
  {
    const s=question(dark,{Title:'올빼미를 다시 열면?',
      Rule:study?'줄에 있는 그림은 맨 왼쪽으로 옮겨요. 나머지는 순서 그대로예요.':
        '다시 연 그림만 맨 왼쪽으로 옮겨요. 나머지는 순서 그대로예요.'});
    image(s,'owl','이제 열 그림',[34,19,116,116],[126,474,246],
      '이제 열 그림이에요. 오른쪽 그림에서 아래에 앉은 올빼미의 얼굴이에요.',true);
    row(s,first,white);
    cue(s,first,[
      '[0:25~1:14] “노란 눈을 찾았나요? 방금 본 그림은 맨 왼쪽에 있어요. 파랑어치가 세 마리여도 그림은 한 장이에요.”',
      '“동그라미는 이제 열 그림이에요. 올빼미를 다시 열면 이 줄은 어떻게 바뀔까요? 왼쪽부터 적어 보세요.”',
      '[12초 적을 시간] [짝의 줄과 비교한 뒤에만 넘긴다]',
    ]);
  }
  {
    const s=question(dark,{Title:'이번엔 독수리를 열면?',
      Rule:'줄에 없는 그림은 맨 왼쪽에 넣어요. 네 장이 되면 맨 뒤 한 장을 빼요.'});
    image(s,'eagle','이제 열 그림',[34,19,116,116],[430,87,272],
      '이제 열 그림이에요. 부리를 위로 벌린 독수리의 얼굴이에요.',true);
    row(s,second,white);
    cue(s,[...second,'eagle'],[
      '[1:14~2:08] “올빼미가 맨 앞에 왔어요. 파랑어치 다음은 여전히 홍학이죠. 누가 빠졌나요?”',
      '[4초 답을 받는다] “아직 아무도 안 빠졌어요. 그럼 줄에 없는 독수리를 열면 어떨까요? 남는 그림과 빠지는 그림을 적어 보세요.”',
      '[14초 적을 시간] [마지막 질문의 답은 다음 장에서 확인한다]',
    ]);
  }
  {
    const s=result(yellow,{Title:'홍학이 줄에서 빠졌어요',
      Rule:study?'네 장 중 가장 오래전에 연 그림이에요. 도감에는 남아 있으니 다시 열 수 있어요.':
        '네 장 중 가장 오래전에 열었어요. 도감에서 다시 열 수 있어요.'});
    if (!study) image(s,'flamingo','도감에 남은 그림',[959,0,321,127],[70,774,426],
      '세 자리 밖, 위쪽 가장자리에서 고개를 숙이고 있어요. 원본은 도감에 남아 있어요.');
    row(s,third,dark);
    cue(s,study?third:[...third,'flamingo'],[
      '[2:08~2:46] “독수리가 맨 앞에 들어와서 네 장이 됐어요. 왜 올빼미 대신 홍학이 빠졌을까요?”',
      '[7초 이유를 듣는다] “올빼미를 다시 봤으니 홍학을 본 지가 가장 오래됐죠. 홍학은 도감에 그대로 있어요.”',
    ]);
  }
  {
    const s=layout('게시판에 붙여서 이어 하기',{
      Title:[box(42,5,1196,89),font(41,dark)],
    })(yellow,{Title:study?'네 그림 중 하나를 열고 다음 줄을 적어 봐요':
      '네 그림 중 하나를 골라 다음 줄을 적어 봐요'});
    line(s,'지금 줄','지금 줄에는 서로 다른 그림 세 장까지. 맨 왼쪽이 가장 최근이에요.',
      [48,106,917,48],20,dark);
    line(s,'줄 밖','줄 밖',[983,106,252,48],20,dark,true,'center');
    [...third,'flamingo'].forEach((key,i)=>{
      const x = i===3 ? 983 : 48 + i*277;
      image(s,key,i===3?'줄 밖':'지금 줄',[x,164,252,273]);
      line(s,'그림 이름 '+i,art[key].ko,[x,440,252,53],24,dark,true,'center');
    });
    [
      ['줄에 있으면','그 그림만 맨 왼쪽으로 옮겨요. 나머지는 순서 그대로예요.'],
      ['줄에 없으면','맨 왼쪽에 넣어요. 네 장이 될 때만 맨 뒤를 빼요. 원본은 도감에 남아요.'],
      ['다음 차례',study?'방금 적은 줄에서 시작해요. 짝과 번갈아 한 장씩 열어 봐요.':
        '방금 적은 줄에서 시작해요. 짝과 번갈아 한 장씩 골라요.'],
    ].forEach(([label,rule],i)=>{
      line(s,'규칙 '+i,label,[47,524+i*56,187,48],22,dark);
      line(s,'방법 '+i,rule,[243,524+i*56,1010,48],21,dark,false);
    });
    cue(s,[...third,'flamingo'],[
      '[2:46~3:30] “이제 여러분 차례예요. 네 그림 중 하나를 골라 짝에게 말해 주세요. 짝이 새 줄을 적어요.”',
      '[10초 첫 줄 적기] “이번엔 역할을 바꿔요. 방금 적은 줄부터 이어서 해 보세요.”',
      '[8초 한 차례 더 하기] [반복해도 같은 그림이 한 자리만 쓰는지 살핀다]',
    ]);
  }
}
