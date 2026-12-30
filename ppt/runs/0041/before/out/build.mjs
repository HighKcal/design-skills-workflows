import fs from 'node:fs/promises';
import path from 'node:path';
const { photographicDeck, box } = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Black Han Sans', dest);
const scene = D.layout('공연', {});
const photo = async (slide, file, name, alt, region, frame = box(0, 0, 1280, 720)) => {
  const blob = await fs.readFile(path.join(brief, file + '.png'));
  const image = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
  D.photo(slide, image, name, alt, frame, region);
};

const cues = [
  '[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]',
  '[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]',
  '[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]',
  '[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]',
  '[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]',
  '[0:36~0:45] “쫑긋, 오늘의 표를 부탁해. 꺼낼 땐 꼬리를 다시 꾹!” [인사한다.]',
];

const stage = [50, 108, 1486];
const ink = '#082A85';
async function frame(n, file, name, alt, region = stage) {
  const slide = scene('#FFCF00', {});
  await photo(slide, file, name, alt, region);
  D.notes(slide, [cues[n - 1]], [
    '의뢰인 제공 ' + file + '.png · OpenAI ImageGen으로 만든 가상 제품 콘셉트 이미지.',
    '글 출처 · 의뢰인이 제공한 어린이 극장 공연 원고.'
  ]);
  return slide;
}

const opening = await frame(1, 'rest', '무대 옆에서 내다보는 새',
  '노란 바탕 오른쪽에서 파란 나무새가 주황색 부리를 꼭 다문 채 왼쪽을 바라본다.', [24, 266, 756]);
D.text(opening, '공연 제목', '공연이\n끝나면', box(48, 198, 406, 405), D.style(113, ink));

await frame(2, 'tip', '꼬리에 닿은 검지',
  '책상에 놓인 파란 나무새의 꼬리 끝에 검지가 닿아 있다. 꼬리는 오른쪽 위로 솟아 있고 왼쪽 부리는 닫혀 있다.');
await frame(3, 'open', '눌린 꼬리와 벌어진 부리',
  '검지가 꼬리 끝을 아래로 누르자 윗부리가 위로 들렸다. 몸통과 아랫부리는 그대로다.');
await frame(4, 'feed', '표를 얹는 다른 손',
  '오른쪽 검지가 꼬리를 누르는 동안 왼쪽에서 다른 손이 분홍색 표 한 장의 끝을 아랫부리 위에 얹는다.');
await frame(5, 'catch', '혼자서 표를 문 새',
  '두 손이 사라졌다. 꼬리는 위로 돌아가고 닫힌 부리 사이에 분홍색 표가 매달려 있다.');

const greeting = await frame(6, 'catch', '표를 문 쫑긋의 얼굴',
  '파란 나무새 쫑긋의 얼굴을 가까이서 본 모습. 주황색 부리 끝에 분홍 표가 물려 있다.', [0, 220, 1080]);
D.text(greeting, '새 이름', '쫑긋', box(55, 0, 600, 269), D.style(168, ink));
D.text(greeting, '오늘의 인사', '오늘의 표를 부탁해', box(67, 270, 560, 85), D.style(36, ink));

await D.save(6);

