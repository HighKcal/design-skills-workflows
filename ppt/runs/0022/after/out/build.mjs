import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [destination, sources, resources] = process.argv.slice(2);
if (!destination || !sources || !resources) throw new Error('Supply an output folder and both input folders.');
const { createDeck, box, finish } = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Liberation Serif');
const { layout, notes, text, style } = deck;
const paper = '#FBF2DA';
const palm = '#10392E';
const vermilion = '#AE291D';
const full = box(0, 0, 1280, 720);
const italic = { italic: true };
const centered = { alignment: 'center' };
const stage = layout('Opening', {});
const shot = layout('Silent still', {});
const sheet = layout('The two cuts', {
  Title: [box(43, 17, 1188, 132), style(75, vermilion, italic)],
});
const [basin, vera] = await Promise.all(['basin.png', 'vera.png'].map(
  async filename => ({ filename, blob: await fs.readFile(path.join(sources, filename)) })
));
const frames = {
  sky: {
    original: vera, crop: [835, 342, 832], label: 'Above the trees',
    alt: 'Soft green treetops against a pale afternoon sky.',
  },
  chair: {
    original: basin, crop: [977, 427, 656], label: 'Close shot',
    alt: 'An empty red plastic chair casts a long shadow to the right across sunlit tiles.',
  },
  face: {
    original: vera, crop: [0, 0.25, 1672], label: 'Vera',
    alt: 'Dappled light falls across Vera’s yellow bathing cap and face. She looks down and to the right.',
  },
  wide: {
    original: basin, crop: [0, 0.25, 1672], label: 'Wide shot',
    alt: 'The red chair stands on the floor of an empty swimming pool. A metal ladder hangs high above the tiles.',
  },
};
function picture(slide, frame, position) {
  const { original, crop: [x, y, w], label, alt } = frame;
  const h = w * 9 / 16;
  if (position.width * 9 !== position.height * 16 || x + w > 1672 || y + h > 941)
    throw new Error('Framing mismatch.');
  const image = slide.images.add({ blob: original.blob, contentType: 'image/png', alt, position });
  image.name = label;
  image.crop = {
    left: x / 1672, top: y / 941,
    right: (1672 - x - w) / 1672, bottom: (941 - y - h) / 941,
  };
  image.lockAspectRatio = true;
}
function credit(original) {
  return 'Low Season, ' + original.filename + '. Original AI still supplied for the film.';
}
function lettering(slide, role, value, position, pt, color, format = {}) {
  if (['Title', 'Panel heading', 'Subtitle'].includes(role) && value.trim().endsWith('.'))
    throw new Error('Check the final punctuation of the heading.');
  return text(slide, role, value, position, style(pt, color, format));
}

const opening = stage(paper, {});
picture(opening, frames.sky, full);
// The lettering sits entirely in clear sky, above the out-of-focus trees.
lettering(opening, 'Title', 'Low Season', box(18, 82, 1244, 262), 151, vermilion, { ...centered, ...italic });
lettering(opening, 'Viewing cue', 'Give each of the next three stills two seconds.',
  box(30, 348, 1220, 56), 23, palm, centered);
notes(opening, [], [credit(vera), 'Low Season teaser brief, six seconds across three stills.']);

const sequence = [frames.chair, frames.face, frames.wide];
for (const frame of sequence) {
  const s = shot(paper, {});
  picture(s, frame, full);
  const source = credit(frame.original);
  notes(s, [], [frame === frames.chair ? source + ' Close crop, 656 × 369 pixels from (977, 427).' : source]);
}

const headline = 'Save the wide shot for last';
if (headline.endsWith('.')) throw new Error('Check the title.');
const cut = sheet(paper, { Title: headline });
const intervals = ['0–2 s', '2–4 s', '4–6 s'];
const rows = [
  ['Close first', 'I study Vera’s face as if to ask, “Is that seat taken?” Then I see I’d have to climb down into an empty pool to sit there.', sequence],
  ['Wide first', 'When the pool comes first, I might read the same look as a reaction. The last cut leaves me counting the slats in the chair.', sequence.toReversed()],
];
const stripX = 403;
const stride = 280;
for (const [i, interval] of intervals.entries()) {
  lettering(cut, 'Time', interval, box(stripX + i * stride, 159, 272, 40), 19, palm, italic);
}
for (const [row, [label, reading, order]] of rows.entries()) {
  const top = 205 + row * 208;
  lettering(cut, 'Panel heading', label, box(48, top - 14, 332, 54), 31, vermilion, italic);
  lettering(cut, 'Reading', reading, box(49, top + 43, 312, 128), 18, palm);
  for (const [i, frame] of order.entries())
    picture(cut, frame, box(stripX + i * stride, top, 272, 153));
}
lettering(cut, 'Edit instructions',
  'Both cuts run six seconds. Use straight cuts with no sound, titles or movement.',
  box(49, 629, 1190, 58), 21, palm);
notes(cut, [], [credit(basin), credit(vera), 'Low Season teaser brief, shot order and timing constraints.']);
await fs.mkdir(destination);
const firstPass = path.join(destination, 'original');
await finish(deck, firstPass, {
  explicitTotalSlideCount: 5, requiredNativeTableOwnerSlides: [], requiredNativeChartOwnerSlides: [],
});

// Reuse the two unchanged stills while preserving every separate picture and crop.
// The first export can omit the accessible description. Restore it by picture name.
const run = (bin, args) => execFileSync(bin, args, { encoding: 'utf8' });
const sourceDeck = path.join(firstPass, 'out', 'deck.pptx');
const reused = path.join(firstPass, 'reused.pptx');
const labels = path.join(firstPass, 'captions.json');
const candidate = path.join(destination, 'candidate.pptx');
const inspector = path.join(resources, 'scripts', 'picture_text.py');
run('python3', ['tools/compact_media.py', sourceDeck, reused]);
const descriptionMap = new Map(Object.values(frames).map(f => [f.label, f.alt]));
const metadata = JSON.parse(run('python3', [inspector, reused]));
if (metadata.pictures.length !== 10) throw new Error('Check all ten picture frames.');
const incomplete = metadata.pictures.some(p => p.description !== descriptionMap.get(p.name));
if (incomplete) {
  for (const item of metadata.pictures) {
    item.description = descriptionMap.get(item.name);
    if (!item.description) throw new Error('Unknown image frame.');
  }
  await fs.writeFile(labels, JSON.stringify(metadata, null, 2));
  run('python3', [inspector, reused, '--descriptions', labels, '--save-as', candidate]);
} else {
  await fs.copyFile(reused, candidate);
}
run(process.execPath, ['tools/refinalize.mjs', destination, sourceDeck, 'Liberation Serif',
  '12192000,6858000', '5', '-', '-', '--review']);
const delivered = path.join(destination, 'out', 'deck.pptx');
const report = JSON.parse(run('python3', [inspector, delivered]));
if (JSON.stringify(report.pictures) !== JSON.stringify(metadata.pictures))
  throw new Error('The saved picture captions differ from the reviewed copy.');
console.log('Ready', path.relative(process.cwd(), delivered));
