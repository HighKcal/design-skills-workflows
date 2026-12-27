import fs from 'node:fs/promises';
import path from 'node:path';

const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const [, , dest, directory] = process.argv;
const deck = createDeck('Noto Serif CJK KR');
const {layout, style, notes} = deck;
const paper = '#FBF6E9', ink = '#102C48', cinnabar = '#963B2C';
const works = [
  ['큰 파도', 'DP130155.jpg', 3859, 2594, 'JP1847', '45434'],
  ['붉은 후지', 'DP141053.jpg', 3905, 2674, 'JP2960', '55736'],
  ['산 아래 소나기', 'DP141054.jpg', 3859, 2636, 'JP2961', '56229'],
];
const [wave, red, shower] = await Promise.all(works.map(async ([title,file,w,h,id,item]) => ({
  title, w, h,
  blob: await fs.readFile(path.join(directory,file)),
  source: '〈' + title + '〉, 뉴욕 메트로폴리탄미술관 ' + id + '. https://www.metmuseum.org/art/collection/search/' + item,
})));
function script(slide, lines, ...pictures) {
  notes(slide, lines, [
    '가쓰시카 호쿠사이, 《후지산 36경》, 약 1830~1832년. 종이에 먹과 채색으로 찍은 일본 목판화.',
    ...pictures.map(picture => picture.source),
  ]);
}

// Each detail uses the intact original. The crop can be moved in PowerPoint.
function show(slide, work, position, description, detail) {
  const options = {blob:work.blob, contentType:'image/jpeg', position, alt:description};
  if (detail) {
    const [x,y,w] = detail;
    const h = w * position.height / position.width;
    if (x < 0 || y < 0 || x+w > work.w || y+h > work.h) throw Error(work.title);
    options.crop = {left:x/work.w, top:y/work.h, right:1-(x+w)/work.w, bottom:1-(y+h)/work.h};
  } else {
    if (Math.abs(work.w / work.h - position.width / position.height) > 0.0001) throw Error(work.title);
    options.fit = 'contain';
  }
  const picture = slide.images.add(options);
  picture.name = description;
  picture.lockAspectRatio = true;
}
const center = {alignment:'center'};
const heading = (size, color, align='center') => style(size,color,{alignment:align,bold:true});
const cover = layout('첫 단서', {
  Title: [box(62,235,564,190), heading(48,ink,'left')],
  Subtitle: [box(62,433,552,55), style(21,cinnabar)],
});
const gallery = layout('작품 감상', {
  Title: [box(30,16,1220,68), heading(33,paper)],
});
const detail = layout('자세히 보기', {
  Title: [box(60,606,910,85), heading(35,ink,'left')],
  '작품명': [box(970,630,252,53),style(19,cinnabar,{alignment:'right'}),'body'],
});
const pair = layout('두 그림 비교', {
  Title: [box(30,57,1220,82), heading(35,paper)],
});
const trio = layout('산꼭대기 비교', {
  Title: [box(30,584,1220,92),heading(35,ink)],
  '왼쪽 작품명': [box(0,468,420,60),style(19,cinnabar,center),'body'],
  '가운데 작품명': [box(430,468,420,60),style(19,cinnabar,center),'body'],
  '오른쪽 작품명': [box(860,468,420,60),style(19,cinnabar,center),'body'],
});
function page(layout, background, strings) {
  if (Object.values(strings).some(line => /[.]$/.test(line.trim()))) throw Error(strings.Title);
  return layout(background, strings);
}
{
  const slide = page(cover,paper,{Title:'같은 산이 어디에\n숨었을까요?', Subtitle:'호쿠사이의 《후지산 36경》'});
  show(slide,wave,box(640,0,640,720),'〈큰 파도〉의 한 부분. 짙은 파란색 사이로 흰 세모가 솟아 있다.',[845,1050,960]);
  script(slide,[
    '[0:00~0:30] “호쿠사이의 목판화에서 한 부분만 크게 볼게요. 목판화는 나무판에 먹과 색을 묻혀 종이에 찍은 그림이에요.”',
    '“흰 부분의 테두리를 손가락으로 따라가 볼까요? 어떤 모양이 떠올라요?”',
    '[5초 기다린 뒤 아이의 말을 한 번 받아 준다. 아직 이름을 밝히지 않는다.] “그 모양을 기억해 두세요. 그림을 활짝 펼쳐 볼게요.”',
  ],wave);
}
{
  const slide = page(gallery,ink,{Title:'어디가 산꼭대기일까요?'});
  const height = 608, width = height*wave.w/wave.h;
  show(slide,wave,box((1280-width)/2,88,width,height),'〈큰 파도〉 전체. 왼쪽에서 큰 파도가 말려 올라오고, 아래쪽에는 배와 흰 세모 두 개가 보인다.');
  script(slide,[
    '[0:30~1:15. 손을 내린 채 시작한다.] “아까 본 모양이 보이나요? 이 그림에 후지산이 숨어 있어요. 각자 산이라고 생각하는 곳을 눈으로 골라 보세요.”',
    '[8초간 조용히 살필 시간을 준다.] “이제 옆 사람에게 손가락으로 보여 주세요. 두 분이 같은 곳을 짚었나요?”',
    '[가족끼리 비교할 시간을 7초 준다. 못 찾으면 그림 아래쪽을 넓게 가리킨다.] “아래쪽에 꼭 닮은 흰 세모가 하나 더 있어요. 둘을 가까이서 볼까요?”',
  ],wave);
}
{
  const slide = page(detail,paper,{Title:'어느 쪽 세모가 배 뒤에 있나요?', '작품명':'〈큰 파도〉 부분'});
  show(slide,wave,box(0,0,1280,553),'〈큰 파도〉 아래쪽 확대. 왼쪽의 흰 물결은 배 일부를 가리고, 오른쪽 봉우리 아래로 배가 지나간다.',[280,1100,2840]);
  script(slide,[
    '[1:15~2:10] “세모 아래에서 배와 흰 선이 만나는 자리를 찾아보세요. 어떤 선이 끊기고, 어떤 선이 계속 이어지나요?”',
    '[6초 기다린 뒤 아이 한 명의 설명을 듣는다. 왼쪽 흰 선을 따라 아래로 손을 움직인다.] “여기서는 흰 세모가 배를 가려요. 밑으로 내려가면 꼬불꼬불한 물거품으로 이어지죠. 처음에 본 건 이 물결이에요.”',
    '[오른쪽 배의 뱃머리에서 위로 짚는다.] “여기서는 배가 세모 아래를 가리네요. 배 뒤에 작게 솟은 게 후지산이에요. 다른 그림에서도 산이 이렇게 작을까요?”',
  ],wave);
}
{
  const slide = page(pair,ink,{Title:'두 그림에서 다른 점을 찾아볼까요?'});
  const width = 604;
  for (const [work,x,description] of [
    [red,24,'〈붉은 후지〉 전체. 붉은 산 옆으로 긴 구름이 이어지고 왼쪽 아래에 나무가 모여 있다.'],
    [shower,652,'〈산 아래 소나기〉 전체. 구름이 둥글게 뭉쳐 있고 산 아래 어두운 곳에는 번개가 뻗어 있다.'],
  ]) {
    const height = width*work.h/work.w;
    show(slide,work,box(x,391-height/2,width,height),description);
  }
  script(slide,[
    '[2:10~3:15] “아까 배 뒤에 보이던 후지산이에요. 산이 그림을 얼마나 차지하나요? 이번엔 여러분이 찾은 차이를 말로 들려주세요.”',
    '[10초 침묵한다. 먼저 손을 뻗지 않는다.] “어린이가 먼저 말하면 어른은 그 자리를 찾아 짚어 주세요.” [가족끼리 12초 이야기한다.]',
    '“어느 부분을 보고 그렇게 생각했어요?” [한 가족의 답을 듣는다. 막히면 양쪽 하늘을 가리킨다.] “왼쪽 구름은 옆으로 길쭉하고, 오른쪽은 가장자리가 동글동글하네요.”',
    '[오른쪽 아래를 짚는다.] “어두운 곳에서 빨갛게 꺾인 줄은 번개예요. 산 아래가 이렇게 다른데, 꼭대기는 어떨까요?”',
  ],red,shower);
}
{
  const slide = page(trio,paper,{
    Title:'다시 보고 싶은 곳 한 군데를 짚어 보세요',
    '왼쪽 작품명':'〈큰 파도〉 부분', '가운데 작품명':'〈붉은 후지〉 부분', '오른쪽 작품명':'〈산 아래 소나기〉 부분',
  });
  for (const [work,x,region,description] of [
    [wave,0,[2138,1480,630],'〈큰 파도〉의 후지산 확대. 흰 봉우리 바로 아래로 뱃머리가 겹친다.'],
    [red,430,[2310,124,1280],'〈붉은 후지〉의 정상 확대. 완만하게 오르내리는 꼭대기에서 흰 줄이 길게 흐른다.'],
    [shower,860,[2112,74,1050],'〈산 아래 소나기〉의 정상 확대. 꼭대기가 여러 번 꺾이고 그 아래 붉은 점이 모여 있다.'],
  ]) show(slide,work,box(x,0,420,446),description,region);
  script(slide,[
    '[3:15~4:00] “이번엔 산꼭대기만 크게 볼게요. 맨 위의 선을 허공에 그려 보세요. 손끝이 어느 쪽에서 더 많이 오르내리나요?”',
    '[5초 기다린다.] “딱 한 군데를 더 볼 수 있다면 어디가 궁금해요? 어른께 그 자리를 짚어 주고, 왜 골랐는지 들려주세요.”',
    '[가족끼리 10초 이야기한다. 한 아이가 짚은 곳을 따라 짚는다.] “다음 그림 앞에서도 방금처럼 서로 한 곳씩 짚어 주세요. 혼자 볼 때 놓친 게 눈에 들어올지도 몰라요.”',
  ],wave,red,shower);
}
await finish(deck,dest,{
  explicitTotalSlideCount:5, layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[], requiredNativeChartOwnerSlides:[],
});
