import fs from 'node:fs/promises';
import path from 'node:path';

const [destination, rushes, resources] = process.argv.slice(2);
if (!destination || !rushes || !resources) throw Error('Supply an output directory and both input directories.');
const { createDeck, box, finish } = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('URW Bookman');
const { layout, style, notes } = deck;

const instructions = await fs.readFile(path.join(rushes, 'request.md'), 'utf8');
const firstFrame = "I'd like to try the cut you favour as I turn the slides, then have enough on screen to build it and to see how the alternative would change my reading of the same face.";
if (!instructions.includes(firstFrame)) throw Error('Check the requested opening sequence.');
const pool = await fs.readFile(path.join(rushes, 'basin.png'));
const vera = await fs.readFile(path.join(rushes, 'vera.png'));

// Native picture trims retain every pixel of each source. Match the horizontal
// centre of the red chair to the midpoint of Vera’s eyes across the first cut.
function trim(x, y, width) {
  const height = width * 9 / 16;
  return { left: x / 1672, right: (1672 - x - width) / 1672,
    top: y / 941, bottom: (941 - y - height) / 941 };
}
const wide = trim(0, 0.25, 1672);
const shots = [
  { name: 'Chair, close', bytes: pool, crop: trim(950, 432, 624),
    alt: 'A red plastic chair on sunlit tiles casts a striped shadow to the right.',
    credit: 'Low Season, basin.png. Close crop from the original AI still supplied by the filmmaker.' },
  { name: 'Vera', bytes: vera, crop: wide,
    alt: 'Vera wears a yellow bathing cap with flowers. Her eyes turn to the right.',
    credit: 'Low Season, vera.png. Original AI portrait supplied by the filmmaker.' },
  { name: 'Pool, wide', bytes: pool, crop: wide,
    alt: 'A ladder drops into a dry pool. The red chair stands on the tiled floor below the rim.',
    credit: 'Low Season, basin.png. Original AI wide shot supplied by the filmmaker.' },
];
const assets = new Map();
function still(slide, shot, position) {
  const picture = slide.images.add({ blob: shot.bytes, contentType: 'image/png',
    alt: shot.alt, fit: 'cover', position });
  // Reuse the two embedded PNG parts, leaving each instance free to crop.
  const existing = assets.get(shot.bytes);
  if (existing && existing !== picture.referenceId) {
    const redundant = picture.referenceId;
    picture.setImageReference(existing);
    deck.presentation.images.delete(redundant);
  } else assets.set(shot.bytes, picture.referenceId);
  picture.name = shot.alt;
  picture.crop = shot.crop;
  picture.lockAspectRatio = true;
}

const screen = layout('Full frame', {});
for (const shot of shots) {
  const slide = screen('#102D29', {});
  still(slide, shot, box(0, 0, 1280, 720));
  notes(slide, [], [shot.credit]);
}

// Keep the middle frame, the cut points and all three apertures in place.
// Turning the page changes the context around Vera without touching her portrait.
const cuts = [
  { sheet: 'Chair first', title: 'Low Season', order: [0, 1, 2],
    paper: '#FEECB9', ink: '#123B37', accent: '#BC2818',
    directions: 'Six seconds, two per still.\nUse straight cuts throughout.\nNo sound, titles or movement.',
    reading: 'I’d start close. We study Vera’s face before the ladder gives it away.\nThat plastic chair in the sun is at the bottom of an empty pool.' },
  { sheet: 'Pool first', title: 'Wide first?', order: [2, 1, 0],
    paper: '#053D37', ink: '#FEECB9', accent: '#FFD16B',
    directions: 'Swap the two chair shots.\nKeep the timing and Vera’s\nportrait exactly as they are.',
    reading: 'Open on the pool and we might search the same face for a reaction.\nThe joke comes early. The last cut lets us count the stripes in the shadow.' },
];
for (const cut of cuts) {
  const { sheet, title, order, paper, ink, accent, directions, reading } = cut;
  const roles = {
    Title: [box(38, 22, 807, 171), style(92, accent, {bold:true, italic:true, wrap:'none'}), 'title'],
    Directions: [box(853.33, 60, 405, 122), style(18, ink), 'body'],
    Reading: [box(29, 564, 1222, 126), style(22.5, ink, {alignment:'center'}), 'body'],
  };
  if (title.endsWith('.')) throw Error('Review the heading.');
  const words = { Title: title, Directions: directions, Reading: reading };
  const w = 1280 / 3;
  for (const [j, index] of order.entries()) {
    const name = 'Shot ' + (j + 1), time = 'Time ' + (j + 1);
    // Optical centre of each shot name and its time range as a pair.
    const labelWidth = [184, 70, 161][index], gap = 25, timeWidth = 67;
    const seam = w*(j+0.5) + (labelWidth - gap - timeWidth)/2;
    roles[name] = [box(seam-labelWidth-30, 465, labelWidth+30, 57),
      style(22.5, accent, {bold:true, italic:true, alignment:'right'}), 'body'];
    roles[time] = [box(seam+gap, 468, 107, 57), style(19.5, ink), 'body'];
    words[name] = shots[index].name;
    words[time] = (2*j) + '–' + (2*j+2) + ' s';
  }
  const slide = layout(sheet, roles)(paper, words);
  for (const [j, index] of order.entries()) still(slide, shots[index], box(j*w, 205, w, 240));
  notes(slide, [], [shots[2].credit + ' The close shot uses a crop of this image.',
    shots[1].credit, 'Low Season, editor’s brief. Six seconds in three equal holds, with Vera in the middle.']);
}
await finish(deck, destination, {explicitTotalSlideCount: 5, layoutArgs:['--cover-role','none'],
  coverOmissionRequestQuote:firstFrame, requiredNativeTableOwnerSlides:[], requiredNativeChartOwnerSlides:[]});
