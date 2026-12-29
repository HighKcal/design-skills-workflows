import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));

await show(dest, async ({s, text, box, face, put, frames, paper, blue, red, ink}) => {
  s.background.fill = paper;
  function label(name, value, x, y, w, h, pt, color) {
    if (name === 'Title' && value.endsWith('.')) throw Error('Review title punctuation');
    text(s, name, value, box(x, y, w, h), face(pt, color, 'center'));
  }

  // Four groups of five keep the paired settings countable. The smaller
  // ring holds only the spare cups, with no saucer beneath them.
  function ring(key, name, count, cx, cy, radius, width, angle) {
    const [, , w, h] = frames[key];
    for (let i = 0; i < count; i++) {
      const degrees = (angle(i) + 360) % 360;
      const theta = degrees * Math.PI / 180;
      const x = cx + radius * Math.sin(theta) - width / 2;
      const y = cy - radius * Math.cos(theta) - width * h / (2 * w);
      put(s, name + ' ' + (i + 1), key, x, y, width).rotation = degrees;
    }
  }
  ring('set', 'Place setting', 20, 355, 360, 282, 75,
    i => 90 * Math.floor(i / 5) + 17 * (i % 5 - 2));
  ring('cup', 'Spare cup', 8, 972, 444, 184, 108, i => 45 * i);

  label('Title', '48 pieces in stock', 686, 25, 572, 95, 51, ink);
  label('Cup stock', '28 CUPS', 747, 114, 181, 69, 42, blue);
  label('Saucer stock', '20 SAUCERS', 942, 114, 256, 69, 42, red);

  label('Settings', '20', 156, 169, 398, 279, 239, blue);
  label('Ready', 'SETTINGS READY', 164, 452, 382, 63, 41, blue);
  label('Unpaired', '8', 885, 329, 174, 166, 138, blue);
  label('Surplus', 'CUPS LEFT OVER', 857, 496, 230, 42, 24, blue);
});

