import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));

await show(dest, async ({s, text, box, face, put, frames, paper, blue, red, ink}) => {
  s.background.fill = paper;
  const caption = (name, copy, cx, cy, width, height, pt, color) => {
    text(s, name, copy, box(cx - width/2, cy - height/2, width, height),
      face(pt, color, 'center'));
  };

  // The two rims are the stocktake. Each handle follows the local tangent.
  function rim(key, name, count, cx, cy, rx, ry, width) {
    const [, , sourceWidth, sourceHeight] = frames[key];
    const height = width * sourceHeight / sourceWidth;
    for (let i = 0; i < count; i++) {
      const t = i * 2 * Math.PI / count;
      const x = cx + rx * Math.sin(t);
      const y = cy - ry * Math.cos(t);
      const angle = Math.atan2(ry * Math.sin(t), rx * Math.cos(t));
      const dish = put(s, name + ' ' + (i + 1), key, x - width/2, y - height/2, width);
      dish.rotation = (angle * 180 / Math.PI + 360) % 360;
    }
  }

  const cups = 28;
  const saucers = 20;
  const settings = Math.min(cups, saucers);
  const extra = cups - settings;
  const table = 376;
  const side = 1002;
  rim('set', 'Complete setting', settings, table, 360, 303, 289, 84);
  rim('cup', 'Unpaired cup', extra, side, 451, 189, 186, 124);

  caption('Title', (cups + saucers) + ' pieces in stock', side, 66, 536, 88, 46.5, ink);
  caption('Cup inventory', cups + ' CUPS', side - 134, 138, 181, 68, 36, blue);
  caption('Saucer inventory', saucers + ' SAUCERS', side + 99, 138, 238, 68, 36, red);

  caption('Complete count', String(settings), table, 307, 339, 294, 230, ink);
  caption('Matched ware', 'SETTINGS READY', table, 471, 426, 80, 46, ink);
  caption('Extra count', String(extra), side, 410, 150, 164, 125, blue);
  caption('Remaining ware', 'CUPS LEFT OVER', side, 498, 244, 52, 28, blue);
});

