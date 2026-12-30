import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box} = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Black Han Sans', dest);
const scene = D.layout('무대', {});
const sources = new Map();
async function image(name) {
  if (!sources.has(name)) {
    const blob = await fs.readFile(path.join(brief, name + '.png'));
    sources.set(name, {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'});
  }
  return sources.get(name);
}
const frame = box(0, 0, 1280, 720);

const voice = '#0A216F';
const stage = [35, 84, 1480];
const cues = [
  '[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]',
  '[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]',
  '[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]',
  '[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]',
  '[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]',
  '[0:36~0:45] “쫑긋, 오늘의 표를 부탁해. 꺼낼 땐 꼬리를 다시 꾹!” [인사한다.]',
];
async function act(i, file, name, alt, crop = stage) {
  const slide = scene('#FFCE00', {});
  D.photo(slide, await image(file), name, alt, frame, crop);
  D.notes(slide, [cues[i - 1]], [
    '그림 | 의뢰인 제공 ' + file + '.png · OpenAI ImageGen으로 만든 나무 새 집게의 콘셉트 이미지.',
    '대사와 진행 | 의뢰인 제공 「쫑긋 · 어린이 극장의 표 한 장」 제' + i + '장.',
  ]);
  return slide;
}
const opening = await act(1, 'rest', '새의 눈과 주황 부리',
  '노란 무대 오른쪽에서 파란 나무 새가 부리를 다문 채 왼쪽을 바라본다.', [35, 210, 764]);
D.text(opening, '첫인사', '공연이\n끝나면', box(54, 26, 630, 444), D.style(146, voice));

await act(2, 'tip', '꼬리에 닿은 손끝',
  '왼쪽의 주황 부리는 닫혀 있고, 오른쪽으로 솟은 꼬리 끝에 손가락이 살짝 닿아 있다.');
await act(3, 'open', '꼬리를 누른 손과 벌어진 부리',
  '손가락이 꼬리를 아래로 누르자 위쪽 부리가 올라갔다. 몸통과 아래쪽 부리는 그대로다.');
await act(4, 'feed', '분홍 표를 얹는 두 번째 손',
  '한 손이 꼬리를 누르고 있는 동안 다른 손이 분홍 표 끝을 아래쪽 부리에 얹는다.');
await act(5, 'catch', '표를 문 순간',
  '두 손이 사라졌다. 꼬리가 다시 위로 솟았고, 닫힌 부리 사이에 분홍 표가 물려 있다.');

const closing = await act(6, 'catch', '쫑긋과 오늘의 표',
  '쫑긋이 왼쪽 부리에 표를 매달고 있다. 오른쪽 위로 솟은 꼬리 끝이 다시 보인다.');
D.text(closing, '새 이름', '쫑긋', box(49, 8, 496, 252), D.style(178, voice));
D.text(closing, '마지막 부탁', '오늘의 표를 부탁해', box(62, 262, 491, 77), D.style(39, voice));
await D.save(6);

