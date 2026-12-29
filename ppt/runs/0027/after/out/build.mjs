import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));

await show(dest, async ({s, text, box, face, put, navy, sun}) => {
  s.background.fill = sun;

  put(s, '웅크린 초록이', 'green', 26, 376, 349);
  put(s, '뒷다리를 편 초록이', 'leap', 390, 40, 502).rotation = 9;
  put(s, '착지한 초록이', 'green', 905, 376, 349);

  function click(label, x, y, tilt) {
    text(s, label, '찰칵', box(x - 100, y - 60, 200, 120), face(63, navy)).rotation = tilt;
  }
  click('첫 셔터', 168, 311, -22);
  click('둘째 셔터', 551, 104, -12);
  click('셋째 셔터', 1052, 306, 19);
  text(s, '뛰는 소리', '폴짝!', box(359, 387, 555, 246), face(129, '#B91253')).rotation = -19;
});
