import fs from 'node:fs/promises';
import path from 'node:path';

const {photographicDeck, box} = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Do Hyeon', dest);
const stage = D.layout('노란 무대', {});
const ink = '#102C84';
const frame = box(0, 0, 1280, 720);
const fixed = [0, 96, 1536];
const files = new Map();

async function scene(file, name, alt, cue, crop = fixed) {
  if (!files.has(file)) {
    const blob = await fs.readFile(path.join(brief, file));
    files.set(file, {blob, w: blob.readUInt32BE(16), h: blob.readUInt32BE(20), contentType: 'image/png'});
  }
  const slide = stage('#FFD200', {});
  D.photo(slide, files.get(file), name, alt, frame, crop);
  D.notes(slide, [cue], [
    '의뢰인이 제공한 ' + file + ' · OpenAI ImageGen으로 만든 가상 제품 콘셉트 이미지. 실제 촬영이나 기구 시험 자료가 아니며 장면마다 나뭇결과 부품 모양에 차이가 있습니다.'
  ]);
  return slide;
}

const first = await scene('rest.png', '무대에 고개를 내민 새',
  '화면 오른쪽에서 파란 나무 새가 눈을 동그랗게 뜨고 주황 부리를 앞으로 쭉 내밀고 있다.',
  '[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]',
  [0, 296, 818]);
D.text(first, '첫 인사', '공연이\n끝나면', box(44, 201, 391, 405),
  D.style(108, ink, {alignment:'center', verticalAlignment:'middle'}));

await scene('tip.png', '꼬리 끝에 닿은 손가락',
  '나무 새가 책상에 앉아 있다. 오른쪽으로 솟은 꼬리 끝에 손가락 하나가 살짝 닿아 있고 왼쪽 부리는 꼭 닫혀 있다.',
  '[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]');

await scene('open.png', '아래로 누른 꼬리와 위로 열린 부리',
  '오른쪽 손가락이 꼬리 끝을 아래로 누르자 위쪽 부리가 들렸다. 몸통과 아래쪽 부리는 제자리에 있다.',
  '[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]');

await scene('feed.png', '두 손으로 표를 맡기는 순간',
  '한 손가락은 꼬리 끝을 계속 누른다. 왼쪽에서 다른 손이 분홍 표의 끝을 아래쪽 부리에 살짝 얹는다.',
  '[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]');

await scene('catch.png', '두 손이 떠난 뒤',
  '두 손이 사라지고 꼬리가 다시 올라갔다. 꼭 맞물린 주황 부리 사이에 분홍 표가 매달려 있다.',
  '[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]');

const last = await scene('catch.png', '인사를 건네는 쫑긋',
  '분홍 표를 문 쫑긋이 왼쪽을 바라본다. 다시 누를 수 있는 파란 꼬리 끝은 오른쪽 위에 쫑긋 올라와 있다.',
  '[0:36~0:45] “쫑긋, 오늘의 표를 부탁해. 꺼낼 땐 꼬리를 다시 꾹!” [인사한다.]',
  [0, 0, 1536]);
D.text(last, '새 이름', '쫑긋', box(62, 8, 577, 274), D.style(177, ink));
D.text(last, '작별 인사', '오늘의 표를 부탁해', box(72, 282, 472, 90), D.style(41, ink));

await D.save(6);
