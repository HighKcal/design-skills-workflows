import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const [destination, brief, resources] = process.argv.slice(2);
assert(destination && brief && resources);
const { createDeck, finish, box } = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Liberation Serif');
const { style, layout, notes } = deck;

async function still(filename) {
  const original = await fs.readFile(path.join(brief, filename));
  assert.equal(original.readUInt32BE(16), 1672);
  assert.equal(original.readUInt32BE(20), 941);
  return original;
}
const wide = await still('basin.png');
const portrait = await still('vera.png');

function crop(x, y, width, height) {
  assert.equal(width * 9, height * 16);
  return {
    left: x / 1672, top: y / 941, right: (1672 - x - width) / 1672,
    bottom: (941 - y - height) / 941
  };
}
const full = crop(0, 0.25, 1672, 940.5);
const shots = {
  close: {
    name: 'Chair close-up', blob: wide, crop: crop(940, 434, 624, 351),
    alt: 'A red plastic chair casts a long, striped shadow on sunlit tiles.',
    credit: 'Low Season, basin.png. Original AI still supplied by the filmmaker. Chair detail.'
  },
  vera: {
    name: 'Vera’s portrait', blob: portrait, crop: full,
    alt: 'Vera wears a yellow flowered bathing cap. Sunlight falls across her face as she looks to the right.',
    credit: 'Low Season, vera.png. Original AI still supplied by the filmmaker.'
  },
  wide: {
    name: 'Wide shot of the pool', blob: wide, crop: full,
    alt: 'The chair stands alone at the bottom of an empty swimming pool. A ladder hangs on the opposite wall.',
    credit: 'Low Season, basin.png. Original AI still supplied by the filmmaker. Wide shot.'
  }
};

const originals = new Map();
function expose(slide, shot, position) {
  const {blob, alt, crop} = shots[shot];
  const picture = slide.images.add({blob, alt, crop, contentType:'image/png', position});
  if (originals.has(blob)) picture.setImageReference(originals.get(blob));
  else originals.set(blob, picture.referenceId);
  picture.name = shots[shot].name;
  picture.lockAspectRatio = true;
}

const sequence = ['close','vera','wide'];
const screening = layout('Teaser', {});
for (const shot of sequence) {
  const slide = screening('#000000', {});
  expose(slide, shot, box(0, 0, 1280, 720));
  notes(slide, [], [shots[shot].credit]);
}

const paper = '#FFF3D8', red = '#AF251B', green = '#133D38';
const italic = pt => style(pt, red, {italic:true});
const columns = [40, 448, 856];
const roles = {
  Title: [box(38, 11, 774, 165), italic(96), 'title'],
  Directions: [box(856, 66, 389, 86), style(19, green), 'body'],
  'Panel heading': [box(40, 518, 387, 88), italic(36), 'body'],
  Reading: [box(448, 524, 792, 178), style(24, green), 'body']
};
const labels = {};
for (const [i,x] of columns.entries()) {
  roles['Time '+i] = [box(x,421,85,45), italic(21), 'body'];
  roles['Shot '+i] = [box(x+87,421,297,45), style(21,green), 'body'];
  labels['Time '+i] = (2*i)+'–'+(2*i+2)+' s';
}
const programme = layout('Cut comparison', roles);
const title = 'Low Season';
function treatment(choice, order, reading) {
  assert(![title,choice].some(s => s.endsWith('.')));
  const values = {
    ...labels, Title: title,
    Directions: '6 seconds, 2 per still. Straight cuts.\nNo sound, titles or movement.',
    'Panel heading': choice, Reading: reading
  };
  order.forEach((shot,i) => { values['Shot '+i] = shots[shot].name; });
  const slide = programme(paper, values);
  order.forEach((shot,i) => expose(slide, shot, box(columns[i],195,384,216)));
  notes(slide, [], [
    'Low Season. The filmmaker’s teaser brief sets the timing and holds Vera in the middle.',
    'Low Season, basin.png. The wide shot and the chair detail use the same original AI still supplied by the filmmaker.',
    shots.vera.credit
  ]);
}
treatment('My cut', sequence,
  'The chair could be on any café terrace.\nI follow Vera’s gaze. How do I get to that seat?\nDown a ladder, into an empty pool.');
treatment('The alternative', [...sequence].reverse(),
  'Show the pool first and I know the joke already.\nNow I search the same face for a reaction.\nThe last cut leaves me counting stripes of shade.');

await finish(deck, destination, {
  explicitTotalSlideCount: 5, requiredNativeChartOwnerSlides: [], requiredNativeTableOwnerSlides: [],
  layoutArgs: ['--cover-role', 'none'],
  coverOmissionRequestQuote: "I'd like to try the cut you favour as I turn the slides, then have enough on screen to build it and to see how the alternative would change my reading of the same face."
});
