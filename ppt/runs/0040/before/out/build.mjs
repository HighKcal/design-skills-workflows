import fs from 'node:fs/promises';
import path from 'node:path';
const { photographicDeck, box } = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Yeon Sung', dest);
const stage = D.layout('인형극', {});
const pictures = new Map();
async function show(slide, file, name, alt, region, frame = box(0, 0, 1280, 720)) {
  if (!pictures.has(file)) {
    const blob = await fs.readFile(path.join(brief, file));
    pictures.set(file, { blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png' });
  }
  D.photo(slide, pictures.get(file), name, alt, frame, region);
}
const lines = [
  '[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]',
  '[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]',
  '[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]',
  '[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]',
  '[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]',
  '[0:36~0:45] “쫑긋, 오늘의 표를 부탁해. 꺼낼 땐 꼬리를 다시 꾹!” [인사한다.]',
];
const ink = '#092968';
const full = [0, 99, 1536];
const split = D.layout('부리와 꼬리', {});
function act(number, file, subject, close = false) {
  const slide = close ? split('#FFBFCE', {}) : stage('#FFD000', {});
  D.notes(slide, [lines[number - 1]], [
    '의뢰인 제공 ' + file + ' · ' + subject + ' · OpenAI ImageGen으로 제작한 가상 제품 콘셉트 이미지'
  ]);
  return slide;
}

{
  const slide = act(1, 'rest.png', '새 모양 나무 표 집게');
  await show(slide, 'rest.png', '첫인사', '붉은 부리를 다문 파란 나무 새가 왼쪽을 보고 앉아 있다. 몸통 한가운데 금빛 축이 있고 오른쪽으로 꼬리가 치솟아 있다.', full);
  D.text(slide, '첫마디', '공연이\n끝나면', box(112, 37, 404, 276), D.style(84, ink, {alignment:'center'}));
}

for (const [number, file, subject, head, tail] of [
  [2, 'tip.png', '누르기 전', '새가 붉은 부리를 다물고 있다. 부리와 꼬리가 만나는 곳에 금빛 축이 보인다.', '손가락 하나가 위로 솟은 파란 꼬리 끝에 가볍게 닿았다.'],
  [3, 'open.png', '누르는 동안', '금빛 축을 중심으로 윗부리가 들려 입이 크게 벌어졌다. 아랫부리는 그대로다.', '손가락이 꼬리 끝을 아래로 눌러 꼬리가 수평으로 내려왔다.'],
]) {
  const slide = act(number, file, subject + ' · 부리와 꼬리 각각 확대', true);
  await show(slide, file, number === 2 ? '다문 부리' : '벌린 부리', head, [200,207,701], box(0,0,798,720));
  await show(slide, file, number === 2 ? '들린 꼬리' : '눌린 꼬리', tail, [1100,113,436], box(814,0,466,720));
}

{
  const slide = act(4, 'feed.png', '집게를 열어 표를 넣는 두 손');
  await show(slide, 'feed.png', '표를 건네는 손', '오른쪽 손가락이 꼬리를 누른 채 왼쪽 손이 분홍 표 끝을 새의 아랫부리 위에 살짝 얹었다.', full);
}

{
  const slide = act(5, 'catch.png', '표를 물고 있는 새');
  await show(slide, 'catch.png', '앙', '두 손이 사라지고 꼬리가 다시 위로 솟았다. 분홍 표 한 장이 새의 닫힌 부리 사이에 물려 있다.', full);
}

{
  const slide = act(6, 'catch.png', '분홍 표와 쫑긋의 얼굴 확대');
  await show(slide, 'catch.png', '마지막 인사', '쫑긋의 동그란 눈과 꼭 다문 부리가 크게 보인다. 분홍 표가 부리 끝에 매달려 있다.', [90,210,1145]);
  D.text(slide, '새 이름', '쫑긋', box(44, 7, 452, 228), D.style(142, ink, {alignment:'center'}));
  D.text(slide, '작별 인사', '오늘의 표를 부탁해', box(44, 236, 452, 85), D.style(40, ink, {alignment:'center'}));
}

await D.save(6);

