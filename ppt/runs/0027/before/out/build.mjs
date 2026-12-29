import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [dest, brief] = process.argv.slice(2);
const { show } = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));

await show(dest, async ({ s, text, box, face, put, navy, cream, sun }) => {
  s.background.fill = navy;

  // 처음과 끝에 같은 발높이를 두고, 공중에서는 다리를 편 만큼 사진 폭을 늘린다.
  put(s, '뛰기 전 초록이', 'green', 26, 375, 350);
  put(s, '뒷다리를 편 초록이', 'leap', 402, 41, 498);
  put(s, '착지한 초록이', 'green', 904, 375, 350);

  // 각 등 위로 셔터 소리가 솟았다 내려온다. 가운데 소리는 사진의 투명한 귀퉁이에 놓인다.
  function shutter(label, x, y, angle) {
    const sound = text(s, label, '찰칵', box(x - 103, y - 63, 206, 126), face(65, cream));
    sound.rotation = angle;
  }
  shutter('첫 번째 셔터', 181, 287, -17);
  shutter('두 번째 셔터', 519, 115, -12);
  shutter('세 번째 셔터', 1064, 287, 17);

  // 노란 별과 같은 색으로 동작을 한 번만 읽힌다.
  const jump = text(s, '뛰는 소리', '폴짝!', box(366, 399, 548, 238), face(118, sun));
  jump.rotation = -17;
});
