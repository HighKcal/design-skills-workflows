import fs from 'node:fs/promises';
import path from 'node:path';

const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const [, , dest, brief] = process.argv;
const book = createDeck('Noto Serif CJK KR');
const { layout, notes, style, text } = book;
const ink = '#122D48';
const paper = '#FFFAEF';
const blue = '#B8DDDF';
const red = '#923D2A';
const print = async (file, w, h, title, number, record, alt) => ({
  blob: await fs.readFile(path.join(brief, file)), w, h, title, alt,
  reference: '〈' + title + '〉, 뉴욕 메트로폴리탄미술관 ' + number +
    ', https://www.metmuseum.org/art/collection/search/' + record,
});

const wave = await print('DP130155.jpg', 3859, 2594, '큰 파도', 'JP1847', 45434,
  '세 척의 긴 배 위로 푸른 파도가 솟아오른다. 가운데 아래에는 크고 작은 두 흰 삼각형이 보인다.');
const clear = await print('DP141053.jpg', 3905, 2674, '붉은 후지', 'JP2960', 55736,
  '붉은 산이 넓게 펼쳐지고 산꼭대기 왼쪽 하늘에는 길쭉한 흰 구름이 줄지어 있다.');
const storm = await print('DP141054.jpg', 3859, 2636, '산 아래 소나기', 'JP2961', 56229,
  '후지산 양옆으로 둥글게 말린 구름이 보이고 어두운 산 아래에서는 붉은 번개가 갈라진다.');

function sources(...prints) {
  return ['가쓰시카 호쿠사이, 《후지산 36경》, 약 1830~1832년. 종이에 먹과 채색으로 찍은 일본 목판화.',
    ...prints.map(p => p.reference)];
}

function image(slide, print, position, alt, crop) {
  const picture = slide.images.add({
    blob: print.blob, contentType: 'image/jpeg', position, alt,
    ...(crop ? { crop } : {fit: 'contain'}),
  });
  picture.lockAspectRatio = true;
}

function detail(slide, p, frame, x, y, width, desc) {
  const height = width * frame.height / frame.width;
  const crop = {left: x / p.w, top: y / p.h, right: 1 - (x + width) / p.w,
    bottom: 1 - (y + height) / p.h};
  if (Object.values(crop).some(value => value < 0 || value >= 1)) throw Error(desc);
  image(slide, p, frame, desc, crop);
}

function heading(value) {
  if (!value || /[.。]$/.test(value.trim())) throw Error('제목을 확인하세요.');
  return value;
}

const start = layout('그림 한 조각', {
  Title: [box(721, 226, 515, 202), style(47, paper, {bold: true, wrap: 'none'})],
  Subtitle: [box(724, 434, 520, 48), style(18.5, blue, {wrap: 'none'})],
});
const gallery = layout('앞 그림과 비교하기', {
  Title: [box(40, 115, 295, 79), style(32, ink, {bold: true, wrap: 'none'})],
  Question: [box(42, 215, 289, 153), style(22, red, {bold: true, wrap: 'none'}), 'body'],
  Caption: [box(42, 574, 280, 58), style(17.5, ink, {wrap: 'none'}), 'body'],
});
const end = layout('다시 보고 싶은 곳', {
  Title: [box(40, 53, 1200, 100), style(37, paper, {bold: true, alignment: 'center', wrap: 'none'})],
});

const opener = [822, 1020, 1001];
const first = start(ink, {
  Title: heading('같은 산이 어디에\n숨었을까요?'),
  Subtitle: heading('가쓰시카 호쿠사이의 《후지산 36경》'),
});
detail(first, wave, box(0, 0, 660, 720), ...opener, '짙은 푸른색 사이로 솟은 흰 봉우리 모양의 일부.');
notes(first, [
  '0:00~0:30 [30초] 그림을 먼저 보여 주고 흰 모양을 가리킨다.',
  '“반가워요. 호쿠사이의 목판화 세 장에서 같은 산을 찾아봐요. 목판화는 나무판에 그림을 새겨 종이에 찍어요.”',
  '“이 하얀 모양을 보니 뭐가 떠오르나요?”',
  '[5초 기다린다. 아이가 한 말을 그대로 되짚고, 무엇인지는 아직 밝히지 않는다.]',
  '“손끝으로 꼭대기를 따라가 볼까요? 이제 그림 전체를 볼게요.”',
], sources(wave));

function exhibit(p, question, caption, before, selection, description) {
  const page = gallery(paper, {Title: heading(p.title), Question: question, Caption: caption});
  const width = 892;
  const height = width * p.h / p.w;
  image(page, p, box(350, (720 - height) / 2, width, height), p.alt);
  detail(page, before, box(42, 390, 263, 165), ...selection, description);
  return page;
}

const second = exhibit(wave, '어느 흰 모양이\n산일까요?', '처음에 본 모양',
  wave, [708, 1177, 1230], '표지에서 본 하얀 꼭대기와 그 아래 말려 올라가는 물결.');
notes(second, [
  '0:30~1:35 [65초] 오른쪽 그림에서 먼저 각자 찾는다. 이때는 산을 가리키지 않는다.',
  '“방금 그려 본 모양이 어디 있나요? 닮은 곳을 하나 더 찾아보세요. 어른들도 답은 잠깐 비밀로 해 주세요.”',
  '[8초 기다린다. 두 사람이 찾은 곳을 차례로 짚게 한다. 한 곳만 나오면 그림 가운데에서 양쪽으로 눈을 옮겨 보자고 한다.]',
  '“어느 쪽을 골랐어요? 왜 산처럼 보였나요?” [한 아이의 설명을 듣는다.]',
  '“두 모양을 아래로 따라가 보세요. 처음 본 왼쪽 모양은 돌돌 말린 물결로 이어지네요.”',
  '[두 곳을 차례로 짚는다.] “그림 가운데에서 조금 오른쪽, 긴 배 뒤의 작은 흰 봉우리가 후지산이에요. 한쪽 눈을 감고 팔을 뻗어 보세요. 엄지로 산이 다 가려지나요?”',
], sources(wave));

const third = exhibit(clear, '이 산도 엄지로\n가릴 수 있을까요?', '〈큰 파도〉의 후지산',
  wave, [1980, 1410, 1100], '산 아래를 가로지르는 길쭉한 배와 뒤에 작게 솟은 흰 후지산을 확대한 모습.');
notes(third, [
  '1:35~2:20 [45초] 왼쪽 작은 그림은 앞 장의 배와 산을 확대한 부분이다.',
  '“오른쪽도 같은 후지산이에요. 아까처럼 팔을 뻗어 볼까요?”',
  '“이번엔 두 손을 얼마나 벌려야 산을 다 가릴 수 있나요?” [두 손을 벌려 보게 한다. 5초 뒤 한 아이에게 크기가 어떻게 달라 보이는지 묻는다.]',
  '“배 뒤에 쏙 들어가던 산이 그림 양쪽 끝까지 펼쳐지네요.”',
  '“산 왼쪽 구름 하나를 손끝으로 그려 보세요. 그 손짓을 기억해 두세요.” [4초 기다린다.]',
], sources(clear, wave));

const fourth = exhibit(storm, '두 그림의 구름은\n어떻게 다른가요?', '〈붉은 후지〉의 구름',
  clear, [650, 292, 1730], '앞 그림에서 가늘고 길게 겹친 구름을 확대한 모습.');
notes(fourth, [
  '2:20~3:10 [50초] 앞에서 그렸던 구름을 왼쪽에 두고 모양을 비교한다.',
  '“이번엔 오른쪽 그림에서 구름을 찾아 손끝으로 그려 보세요. 손을 어떻게 움직였어요?” [6초 뒤, 아이가 먼저 손짓하거나 말하게 한다.]',
  '“아까는 손이 옆으로 길게 갔는데 여기서는 동글동글 돌아가네요. 그럼 이 그림에서 손이 갑자기 꺾이는 선도 찾아볼까요?”',
  '[5초 기다린다. 찾기 어려워하면 오른쪽 산 아래의 어두운 부분으로 시선을 이끈다.]',
  '“붉은 선이 뾰족하게 꺾이고 여러 갈래로 갈라져요. 산 아래에서 번개가 치고 있네요.” [아이의 손짓을 따라 한 번만 짧게 그려 보인다.]',
], sources(storm, clear));

const last = end(ink, {Title: heading('다시 보고 싶은 선을 하나 골라 볼까요?')});
for (const [i, p, region, desc] of [
  [0, wave, [890, 111, 1460], '푸른 물결 위로 손가락처럼 길게 뻗은 흰 물거품.'],
  [1, clear, [1875, 184, 1740], '길게 늘어선 구름 옆 붉은 산꼭대기에서 아래로 흘러내리는 흰 선.'],
  [2, storm, [2450, 1220, 1290], '검게 보이는 산 아래에서 뾰족하게 꺾이고 갈라지는 붉은 번개.'],
]) {
  const x = 42 + i * 406;
  detail(last, p, box(x, 174, 384, 384), ...region, desc);
  text(last, '작품명 ' + (i + 1), p.title, box(x, 585, 384, 70),
    style(22, paper, {alignment: 'center', wrap: 'none'}));
}
notes(last, [
  '3:10~4:00 [50초] 각 그림에서 한 부분씩 크게 보여 준다. 아이가 고르는 동안 특정 그림을 가리키지 않는다.',
  '“세 그림에서 한 부분씩 크게 봤어요. 어디에 눈이 가나요?” [6초 기다린다.]',
  '“그 선을 짚고 왜 또 보고 싶은지 옆 사람에게 말해 주세요. 어른은 아이의 손끝을 따라가 보세요.” [12초 동안 이야기할 시간을 준다.]',
  '[한 아이의 선택을 듣고 그 아이가 한 말로 위치를 확인한다.] “우리도 그 자리를 한 번 더 볼까요?”',
  '[3초간 말없이 바라본다.] “여러분이 고른 선을 함께 봐서 즐거웠어요. 고맙습니다.”',
], sources(wave, clear, storm));

await finish(book, dest, {
  explicitTotalSlideCount: 5,
  layoutArgs: ['--cover-role', 'cover'],
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
});
