import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));
await show(dest, async ({s, text, box, face, put, cream, navy, sun}) => {
  s.background.fill = navy;
  put(s, '웅크린 초록이', 'green', 24, 401, 320);
  put(s, '뛰어오른 초록이', 'leap', 372, 34, 545);
  put(s, '내려앉은 초록이', 'green', 936, 401, 320);

  const shutter = (n, x, y, angle) => {
    text(s, '셔터 소리 '+n, '찰칵', box(x-108, y-60, 216, 120), face(68, cream)).rotation = angle;
  };
  shutter(1, 178, 314, -13);
  shutter(2, 502, 124, -21);
  shutter(3, 1090, 314, 13);
  text(s, '뛰는 소리', '폴짝!', box(393, 408, 544, 238), face(146, sun)).rotation = -14;
});
