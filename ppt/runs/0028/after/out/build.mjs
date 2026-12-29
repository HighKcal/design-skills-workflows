import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));
await show(dest, async ({s, text, box, face, put, frames, cream, navy, sun}) => {
  s.background.fill = navy;

  put(s, '뛰기 전', 'green', 24, 368, 368, frames.green,
    '첫 사진. 노란 별이 달린 초록이가 왼쪽에서 다리를 접고 앉아 있다.');
  put(s, '공중에서', 'leap', 405, 36, 518, frames.leap,
    '두 번째 사진. 초록이가 뒷다리를 쭉 펴고 오른쪽으로 뛰어오른다.');
  put(s, '착지한 뒤', 'green', 888, 368, 368, frames.green,
    '세 번째 사진. 초록이가 오른쪽에 내려앉아 다시 다리를 접었다.');

  const clicks = [[188, 296, -15], [554, 113, -23], [1072, 296, 15]];
  for (const [index, [x, y, angle]] of clicks.entries()) {
    const click = text(s, '셔터 소리 ' + (index + 1), '찰칵',
      box(x - 123, y - 63, 246, 126), face(74, cream));
    click.rotation = angle;
  }
  text(s, '뛰는 소리', '폴짝!', box(408, 407, 484, 204), face(125, sun)).rotation = -23;
});
