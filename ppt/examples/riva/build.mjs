import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

import {quiet} from '../../tools/engine.mjs';
import {box, photographicDeck} from '../photographs.mjs';

// The brief and the manager’s later correction differ in a single entry.
// Only these two editorial versions are supported.
const [dest, poolEntry = '18'] = process.argv.slice(2);
assert(['18', '12'].includes(poolEntry));

const poolPistachio = Number(poolEntry);
const flavors = ['Blood Orange', 'Pistachio'];
const places = ['Pool', 'Pier'];
const log = [
  [[100, 80], [20, poolPistachio]],
  [[20, 4], [100, 30]],
];
const rates = log.map(row => row.map(([offers, sold]) => 100 * sold / offers));
const perCounter = 50;
const expected = rates.map(row => row.map(rate => perCounter * rate / 100));
const sumAtBoth = (f, fn) => places.reduce((n, _, i) => n + fn(i, f), 0);
const previous = flavors.map((_, f) => sumAtBoth(f, (i, j) => log[i][j][1]));
const total = flavors.map((_, f) => sumAtBoth(f, (i, j) => expected[i][j]));
const winner = Number(total[1] > total[0]), pick = flavors[winner], other = 1 - winner;
const lead = total[winner] - total[other];
const correction = poolPistachio === 12;
assert.deepEqual(total, correction ? [50, 45] : [50, 60]);
const note = correction ?
    'Updated tasting log. Twelve of the 20 visitors offered Pistachio at the Pool purchased it.' :
    'Original tasting log from the Riva brief.';
const math = places
                 .map(
                     (place, i) => place + '. ' +
                         flavors
                             .map(
                                 (name, f) => name + ' ' + perCounter + ' × ' + log[i][f][1] + '/' +
                                     log[i][f][0] + ' = ' + expected[i][f] + '.')
                             .join(' '))
                 .join(' ');
const totals =
    flavors
        .map(
            (name, f) => name + ' ' + log[0][f][1] + ' + ' + log[1][f][1] + ' = ' + previous[f] + '.')
        .join(' ');
const font = 'Instrument Serif';
const D = await photographicDeck(font, dest);
const {layout, text, photo, notes, style} = D;
const paper = '#FFF4D4', ink = '#072B4C', red = '#A8270A', green = '#185427', lemon = '#FFE464',
      blue = '#003F70';

const load = async (file, w, h) => ({blob: await fs.readFile(file), w, h, contentType: 'image/png'});
const sheet = await load('runs/0033/frozen/brief/pops.png', 1536, 1024);
const resort = await load('examples/riva/lido.png', 1672, 941);
const fmt = (pt, color = ink, alignment = 'left', italic = false) =>
    style(pt, color, {alignment, italic, verticalAlignment: 'middle', wrap: 'none'});
const T = (s, key, value, area, ...args) => text(s, key, value, box(...area), fmt(...args));
const lido = (s, id, area = [0, 0, 1280, 720], seg = [0, 0, 1672]) => photo(
    s, resort, 'Lido ' + id, 'Yellow parasols separate the pool on the left from the sea on the right.',
    box(...area), seg);
const bar = (s, id, p, area, region, tilt = 0, alt = '') => {
  const pop = photo(
      s, sheet, id,
      alt || (p ? 'Pistachio covered with chopped nuts.' : 'Blood Orange with a slice of citrus.'),
      box(...area), region);
  if (tilt) pop.rotation = tilt;
};
const pop = (s, id, p, x, y, h, deg = 0, alt = '') =>
    bar(s, id, p, [x - h * 0.2421875, y, h * 0.484375, h], [p ? 842 : 182, 0, 496], deg, alt);
const plan =
    'Riva, this weekend. One flavor across the two counters. One offer per person, 50 people at each counter. We assume last weekend’s purchase rates hold for each flavor at each counter. The two forecasts are alternatives.';
const tasting =
    'Riva’s tasting records. The four groups are distinct. One offer per visitor, one pop per buyer, a common price, no random assignment.';
const shots =
    'AI-generated photographs for a fictional resort. The product images come from the Riva brief.';

{
  const s = layout('Summer weekend', {})(blue, {});
  lido(s, 'cover');
  pop(s, 'Ice off the deep end', winner, 277, 30, 655, 12);
  T(s, 'Place', 'Riva', [737, 4, 506, 202], 138, paper);
  T(s, 'Flavor', pick + ' weekend', [737, 175, 530, 131], winner ? 52 : 46, lemon, 'left', true);
  T(s, 'Decision', 'Serve ' + pick + ' at both counters.', [742, 306, 510, 68], winner ? 27 : 25,
    paper);
  T(s, 'Forecast',
    correction ? 'With the corrected Pool tally, we expect\n' + total[winner] + ' sales versus ' +
            total[other] + ' for ' + flavors[other] + '.' :
                 'We expect ' + total[winner] + ' sales, compared with\n' + total[other] + ' for ' +
            flavors[other] + '.',
    [742, 372, 515, 103], correction ? 22 : 25, paper);
  T(s, 'Conditions',
    'That assumes 50 offers at each counter\nand the same purchase rates as last weekend.',
    [744, 566, 518, 140], 22, paper);
  notes(
      s, ['Choose ' + pick + ' at the Pool and Pier under these assumptions.'],
      [note, plan, math, shots]);
}

{
  const s = layout('Offer mix', {})(paper, {});
  T(s, 'Headline', '120 offers per flavor', [40, 0, 686, 109], 54, ink);
  T(s, 'History', 'Last weekend, we offered each visitor one flavor.', [43, 96, 667, 60], 24, ink);
  pop(s, 'Orange key', 0, 741, 18, 129, -6, 'Blood Orange. A single picture below means ten offers.');
  T(s, 'Choice', 'or', [778, 31, 80, 94], 31, ink, 'center', true);
  pop(s, 'Pistachio key', 1, 897, 18, 129, 6, 'Pistachio. A single picture below means ten offers.');
  T(s, 'Scale', '= 10 offers', [936, 13, 324, 128], 54, ink, 'center');
  const y = 167, h = 366;
  lido(s, 'offers', [0, y, 1280, h], [0, 128, 1672]);
  for (let i = 0; i < 2; i++) {
    const x = 260 + 730 * i;
    const spot = places[i];
    T(s, spot, spot, [x - 214, y + 1, 428, 67], 36, i ? paper : ink, 'center', true);
    const counts = log[i].map(([offers]) => offers);
    assert.equal(counts[0] + counts[1], 120);
    // Two rows of six, one image for ten distinct offers.
    assert.equal(counts[0] % 20, 0);
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 6; col++) {
        const f = Number(col >= counts[0] / 20);
        pop(s, spot + '/' + row + '-' + col, f, x + (col - 2.5) * 77, y + 72 + row * 140, 128, 0,
            spot + ' · 10 visitors offered ' + flavors[f] + '.');
      }
    T(s, spot + ' mix', counts[0] + ' Blood Orange offers, ' + counts[1] + ' Pistachio offers',
      [x - 252, y + h + 5, 504, 60], 22, ink, 'center');
  }
  T(s, 'Key',
    'Purchase rates were higher at the Pool, where we offered Blood Orange five times as often as Pistachio.',
    [30, 610, 1220, 77], 22, ink, 'center', true);
  notes(s, ['Compare the two crowds at the Pool, where both flavors had higher purchase rates.'], [
    note, tasting,
    totals + ' Below the key, twelve pictures at each counter, each representing 10 offers.', shots
  ]);
}

{
  const s = layout('The four records', {})(paper, {});
  T(s, 'Title', correction ? 'The higher rate varies by counter' : 'Pistachio had the higher rate at both counters',
    [39, 14, 1202, 122], correction ? 61 : 48, ink, 'center');
  T(s, 'Advantage',
    'Blood Orange sold more, ' + previous.join(' to ') + '. ' +
        (correction ? 'We corrected Pistachio sales at the Pool from 18 to 12.' :
                      'Pistachio’s purchase rate was 10 percentage points higher at each counter.'),
    [40, 123, 1200, 61], 22, ink, 'center');
  const values = [
    ['Counter', 'Flavor', 'Offers', 'Sales', 'Purchase rate'],
    ...log.flatMap(
        (row, i) => row.map(
            ([offers, sold],
             f) => [places[i], flavors[f], String(offers), String(sold), rates[i][f] + '%'])),
  ];
  const columnWidths = [204, 290, 167, 147, 268];
  const tbl = s.tables.add({
    name: 'Last weekend’s tasting log',
    values,
    columnWidths,
    left: 102,
    top: 215,
    width: 1076,
    height: 358,
    rows: 5,
    columns: 5
  });
  const rule = {style: 'solid', fill: ink, width: 1.6};
  for (let r = 0; r < 5; r++) {
    tbl.rows[r].height = r === 0 ? 62 : 74;
    for (let c = 0; c < 5; c++) {
      const cell = tbl.getCell(r, c);
      cell.fill = paper;
      cell.anchor = 'center';
      cell.margins = {left: 6, right: 6, top: 1, bottom: 1};
      cell.borders =
          {left: quiet, right: quiet, top: quiet, bottom: [0, 2, 4].includes(r) ? rule : quiet};
      cell.text.style =
          fmt(r === 0 ? 23 : (c === 4 ? 34 : 28), r === 0 || c < 1 ? ink : (r % 2 ? red : green),
              c < 2 ? 'left' : 'right', r === 0);
    }
  }
  T(s, 'Denominator',
    'One offer per person at the same price. Purchase rate is sales divided by offers.',
    [58, 597, 1164, 71], 23, ink, 'center');
  notes(
      s, ['Read each pair of rows at one counter. Last weekend’s groups were not randomized.'],
      [note, tasting, totals, math]);
}

{
  const s = layout('This weekend at Riva', {})(paper, {});
  T(s, 'Title', pick + ' would sell ' + lead + ' more pops', [38, 7, 1204, 100], 54, ink, 'center');
  T(s, 'Basis',
    'This weekend we plan 50 offers per counter. Our estimates use last weekend’s rates for each flavor and counter.',
    [31, 105, 1218, 54], 22, ink, 'center');
  const heads = ['Flavor', 'Pool', 'Pier', 'Sales'];
  const xs = [142, 456, 791, 1112];
  for (let i = 0; i < 4; i++) {
    const x = xs[i];
    T(s, heads[i], heads[i], [x - 122, 182, 244, 94], 38, ink, 'center', true);
  }
  for (let f = 0; f < 2; f++) {
    const name = flavors[f], tint = f ? green : red;
    const y = f ? 468 : 309;
    T(s, name, name, [18, y + 8, 252, 94], 31, tint, 'center');
    for (let i = 0; i < 2; i++) {
      const rate = rates[i][f], label = heads[i + 1] + ' ' + name, x = xs[i + 1];
      T(s, label + ' sales', String(expected[i][f]), [x - 105, y, 210, 102], 59, tint, 'center');
      T(s, label + ' rate', '50 × ' + rate + '%', [x - 110, y + 102, 220, 43], 22, tint, 'center',
        true);
    }
    T(s, name + ' plus', '+', [585, y + 10, 78, 88], 30, ink, 'center');
    T(s, name + ' equals', '=', [905, y + 10, 78, 88], 30, ink, 'center');
    T(s, name + ' total', String(total[f]), [1025, y - 4, 166, 116], 66, tint, 'center');
  }
  const gain = correction ? 'Blood Orange would sell 10 more at the Pool and five fewer at the Pier.' :
                            'Pistachio would sell five more at the Pool and five more at the Pier.';
  T(s, 'By counter', gain, [60, 636, 1160, 65], 25, ink, 'center', true);
  notes(s, [gain], [note, plan, math]);
}

{
  const s = layout('The smaller samples', {})(ink, {});
  bar(s, pick + ' close-up', winner, [733, 0, 547, 720], winner ? [930, 0, 289] : [243, 0, 336]);
  T(s, 'Pick', pick, [54, 30, 670, 153], winner ? 108 : 86, lemon);
  T(s, 'Forecast margin', lead + ' more sales across both counters', [60, 183, 665, 72], 34, paper,
    'left', true);
  T(s, 'Allocation',
    'We assume 50 offers per counter at last weekend’s\npurchase rates. We didn’t assign flavors at random.\nA new crowd could have different tastes.',
    [60, 282, 672, 148], 23, paper);
  T(s, 'Samples',
    'We offered Pistachio to just 20 people at the Pool\nand Blood Orange to 20 at the Pier.\nIn either group, one sale changes the rate\nby five percentage points.',
    [60, 459, 669, 213], 24, paper);
  notes(s, ['The forecast is a planning estimate for a new mix of visitors.'], [
    note, tasting, plan, math,
    '1 / 20 = 0.05. Each additional or missing purchase in a fixed group of 20 changes its rate by five percentage points.',
    shots
  ]);
}

await D.save(5, {tables: [3], shareMedia: true});
