import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [dest, brief] = process.argv.slice(2);
const { show } = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));

await show(dest, async ({ s, text, box, face, put, frames, paper, blue, red, ink }) => {
  s.background.fill = paper;
  const label = (name, copy, rect, size, color, align = 'left') =>
    text(s, name, copy, box(...rect), face(size, color, align));
  label('Title', '48 pieces in stock', [47, 13, 645, 90], 54, ink);
  label('Cups in stock', '28 CUPS', [706, 14, 202, 90], 47, blue, 'right');
  label('Saucers in stock', '20 SAUCERS', [919, 14, 312, 90], 47, red, 'right');

  // The porcelain forms the two rims. Each setting and each spare cup can be selected individually.
  function rim(x, key, count, radius, width, caption, color) {
    const height = width * frames[key][3] / frames[key][2];
    const item = key === 'set' ? 'Place setting' : 'Unpaired cup';
    for (let i = 0; i < count; i++) {
      const angle = i * 2 * Math.PI / count;
      const left = x + Math.sin(angle) * radius - width / 2;
      const top = 405 - Math.cos(angle) * radius - height / 2;
      put(s, item + ' ' + (i + 1), key, left, top, width).rotation = i * 360 / count;
    }
    label(item + ' count', String(count), [x - 133, 253, 266, 222], 178, color, 'center');
    label(item + ' caption', caption, [x - 145, 475, 290, 42], 32, color, 'center');
  }

  rim(327, 'set', 20, 249, 69, 'SETTINGS READY', ink);
  rim(953, 'cup', 8, 230, 140, 'CUPS LEFT OVER', blue);
});

