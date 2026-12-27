// Three exposures, four JSC scans. Both 2383 files contain the same photograph.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { photographicDeck, box } from '../photographs.mjs';

export { box };

export async function exhibition(family) {
  const [out, option, ...rest] = process.argv.slice(2);
  assert(out && (!option || option === '--study') && !rest.length,
    'Pass a fresh output folder under .work/ and optionally --study for the first comparison.');
  const deck = await photographicDeck(family, out);
  const assets = [
    ['AS08-13-2329', 2457, 2411, 1540, 1135],
    ['AS08-14-2383', 4400, 4600, 2182, 2030],
    ['AS08-14-2383_2', 2400, 2400, 1365, 1236],
    ['AS08-14-2384', 2457, 2438, 1300, 1210],
  ];
  const photos = await Promise.all(assets.map(async ([id, w, h, x, y]) => ({
    id, w, h, x, y, blob:await fs.readFile(new URL('./frames/' + id + '.JPG', import.meta.url)),
  })));
  function cue(slide, spoken, ...indices) {
    deck.notes(slide, spoken, [
      'William Anders, Apollo 8, 1968년 12월 24일. Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.',
      ...indices.map(i => photos[i].id.split('_')[0] + ' · https://eol.jsc.nasa.gov/DatabaseImages/ISD/highres/AS08/' + photos[i].id + '.JPG'),
      'NASA, 네 번째 달 궤도에서의 촬영. https://www.nasa.gov/history/50-years-ago-apollo-8-in-lunar-orbit/',
      'NASA Scientific Visualization Studio, 원본 세 장과 촬영 시야의 복원. https://science.nasa.gov/svs/earthrise-in-4k/',
      'Apollo 8 Flight Journal, 075:47~075:49. https://apollojournals.org/afj/ap08fj/16day4_orbit4.html',
      '전시 연습용 구성과 해설은 AI가 작성했다. 사진은 원본의 일부를 확대한 것으로, NASA가 이 해설을 제공하거나 검토한 것은 아니다.',
    ]);
  }
  return {...deck, photos, cue, study:option === '--study'};
}
