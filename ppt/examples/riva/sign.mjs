import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

import {box, photographicDeck} from '../photographs.mjs';

const [dest, flavor = 'Pistachio'] = process.argv.slice(2);
assert(['Pistachio', 'Blood Orange'].includes(flavor));
const pistachio = flavor === 'Pistachio';
const D = await photographicDeck('Instrument Serif', dest, {portrait: true});
const {layout, text, photo, notes, style} = D;
const load = async (file, w, h) => ({blob: await fs.readFile(file), w, h, contentType: 'image/png'});
const bars = await load('runs/0033/frozen/brief/pops.png', 1536, 1024);
const lido = await load('examples/riva/lido.png', 1672, 941);
const cream = '#FFF4D4', blue = '#072B4C';
const caption = 'This weekend at the Pool and the Pier';
const desc = (p) => p ? 'Pistachio with ice crystals and chopped nuts.' :
                        'An orange slice under a thin layer of Blood Orange sorbet.';
const draw = (s, k, t, x, y, w, h, pt, col, italic = false, alignment = 'center') => text(
    s, k, t, box(x, y, w, h),
    style(pt, col, {alignment, italic, wrap: 'none', verticalAlignment: 'middle'}));
const freeze = (s, k, x, y, h, angle) => {
  const b = photo(
      s, bars, k, desc(pistachio), box(x - h * 0.2421875, y, h * 0.484375, h),
      [pistachio ? 842 : 182, 0, 496]);
  b.rotation = angle;
};
const stock = (s) => notes(s, [], [
  'Summer campaign for the fictional seaside resort Riva.',
  'The product and aerial photographs were created with OpenAI ImageGen.',
  'Use this poster only when both counters have selected ' + flavor + '.'
]);

{
  const s = layout('Parasol row', {})(cream, {});
  // Two adjacent, editable crops from the same frame keep the ladder off the frozen bar.
  photo(s, lido, 'Water', 'Turquoise pool in sunshine.', box(0, 0, 508, 954), [73, 0, 500]);
  photo(
      s, lido, 'Promenade', 'A row of seven striped yellow parasols.', box(508, 0, 212, 954),
      [709, 0, 209]);
  draw(s, 'House', 'Riva', 6, 9, 499, 257, 177, blue, true);
  freeze(s, 'Ice pop', 264, 255, 748, 14);
  draw(s, 'Flavor', flavor, 6, 997, 708, 150, pistachio ? 107 : 85, blue);
  draw(s, 'Where', caption, 5, 1146, 710, 91, 36, '#A12B07');
  stock(s);
}

await D.save(1, {coverRole: 'none', shareMedia: true});
