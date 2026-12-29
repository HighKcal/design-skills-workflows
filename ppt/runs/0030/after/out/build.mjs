import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));

await show(dest, async ({s, text, box, face, put, frames, paper, blue, red, ink}) => {
  s.background.fill = paper;
  const write = (name, copy, bounds, pt, color, alignment = 'left', bold = true) =>
    text(s, name, copy, box(...bounds), face(pt, color, alignment, bold));

  const cups = 28, saucers = 20;
  const ready = Math.min(cups, saucers);
  const loose = cups - ready;
  const title = `${cups + saucers} pieces in stock`;
  if (title.endsWith('.')) throw new Error('Check title punctuation');

  // The two inventory lines keep the order page's alignment and porcelain colors.
  write('Title', title, [47, 28, 572, 110], 61, ink);
  write('Cups on hand', `${cups} CUPS`, [48, 158, 515, 143], 93, blue);
  write('Saucers on hand', `${saucers} SAUCERS`, [48, 300, 553, 143], 93, red);

  for (let i = 0; i < loose; i++) {
    const x = 50 + 67 * i + (i >= loose / 2 ? 8 : 0);
    put(s, `Unpaired cup ${i + 1}`, 'cup', x, 512, 61).rotation = 348;
  }
  write('Unpaired cups', `${loose} cups left over`, [48, 579, 541, 83], 38, ink, 'center', false);

  // Four groups of five trace the rim of a plate, each with a small gap after it.
  const cx = 928, cy = 360, radius = 285, width = 82;
  const height = width * frames.set[3] / frames.set[2];
  for (let i = 0; i < ready; i++) {
    const degrees = Math.floor(i / 5) * 90 + 12 + (i % 5) * 16.5;
    const angle = degrees * Math.PI / 180;
    const x = cx + radius * Math.sin(angle) - width / 2;
    const y = cy - radius * Math.cos(angle) - height / 2;
    put(s, `Complete setting ${i + 1}`, 'set', x, y, width).rotation = (degrees + 180) % 360;
  }
  write('Complete settings', String(ready), [cx - 168, 160, 336, 292], 221, ink, 'center');
  write('Setting status', 'SETTINGS READY', [cx - 204, 442, 408, 68], 39, ink, 'center');
});
