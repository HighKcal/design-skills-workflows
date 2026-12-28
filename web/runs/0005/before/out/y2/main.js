'use strict';

// All coordinates are in mm, viewed face up with the hinge at the top.
const sleeves = [
  { id: 'F17', band: [29, 55, 74, 40, 24], knot: [33, 32] },
  { id: 'F18', band: [23, 48, 74, 41, 28], knot: [67, 108] },
  { id: 'F27', band: [77, 59, 26, 55, 73], knot: [33, 32] },
  { id: 'F28', band: [71, 57, 26, 45, 76], knot: [67, 108] }
];
const byId = id => document.getElementById(id);
const leafWidth = 100;
const height = 140;
const width = 2 * leafWidth;
const scale = byId('match').width / width;

// A monotone cubic between each pair of readings passes through every
// measured point and turns smoothly without overshooting it.
function centreline(readings) {
  const step = readings.slice(1).map((x, i) => x - readings[i]);
  const slope = readings.map((_, i) => {
    if (i === 0) return step[0];
    if (i === step.length) return step[i - 1];
    const a = step[i - 1], b = step[i];
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  return y => {
    const row = y / 35;
    const i = Math.min(Math.floor(row), step.length - 1);
    const t = row - i;
    return readings[i] + step[i] * t * t * (3 - 2 * t)
      + t * (1 - t) * ((1 - t) * slope[i] - t * slope[i + 1]);
  };
}

function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// A seeded field of fine variations. In grain coordinates the fibres run
// vertically. Sampling this field along the tracing curves them around it.
function fibres(random) {
  const sample = Float32Array.from({ length: 256 * 256 }, () => 2 * random() - 1);
  return (x, y) => {
    const a = Math.floor(x), b = Math.floor(y);
    const u = x - a, v = y - b;
    const l = a & 255, r = (a + 1) & 255;
    const up = (b & 255) * 256, down = ((b + 1) & 255) * 256;
    return (sample[up + l] * (1 - u) + sample[up + r] * u) * (1 - v)
      + (sample[down + l] * (1 - u) + sample[down + r] * u) * v;
  };
}

function growthRings(random) {
  const ring = new Float32Array(256 * 64);
  let position = 0;
  while (position < ring.length) {
    const length = Math.round(64 * (1.4 + 3.6 * random()));
    const density = .045 + random() * .11;
    const thickness = 3 + random() * 9;
    const tint = random() * .035;
    for (let i = 0; i < length && position < ring.length; i++) {
      const offset = (i - length * .14) / thickness;
      ring[position++] = density * Math.exp(-offset * offset)
        + tint * (1 - i / length) + .04 * Math.exp(-i * 5 / length);
    }
  }
  return x => ring[Math.floor((x + 128) * 64)];
}

function fade(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Illustrate each tracing only once. These same leaf pixels are used for
// the swatch and for both faces of the finished lid.
function drawLeaf(canvas, { id, band, knot: [kx, ky] }) {
  const random = randomSource(Number(id.slice(1)) * 1709);
  const noise = fibres(random);
  const rings = growthRings(random);
  const centre = centreline(band);
  const context = canvas.getContext('2d', { alpha: false });
  const image = context.createImageData(canvas.width, canvas.height);
  const pixels = image.data;
  let i = 0;
  for (let row = 0; row < image.height; row++) {
    const y = (row + .5) / scale;
    const c = centre(y);
    const dy = y - ky;
    const tilt = (band[0] > 50 ? 1 : -1) * .24;
    for (let col = 0; col < image.width; col++) {
      const x = (col + .5) / scale;
      const dx = x - kx + tilt * dy;
      const d = x - c;
      // The neighbouring growth rings bend around the pin knot and
      // gradually straighten out towards the long edges of the leaf.
      const sweep = d + (c - 50) * (1 - Math.exp(-d * d / 1700));
      const bend = dx * 24 / (dx * dx + .32 * dy * dy + 13);
      const g = sweep - bend + .84 * noise(sweep * .13, y * .08)
        + .26 * noise(sweep * .45, y * .16) + .08 * noise(sweep * 1.3, y * .4);
      const grain = noise(g * 3.6, y * .35);
      const pores = noise(g * 8.7, y * .73);
      const flecks = .04 * grain + .037 * pores + .046 * (random() - .5);
      const streak = noise(g * .24, y * .05);
      let tone = .106 + .055 * streak + .06 * noise(g * .083, y * .024)
        + .041 * noise(g, y * .09) + rings(g) * (.78 + grain * .62) + flecks;
      const distance = Math.abs(d) + .27 * streak + grain * .11;
      const core = 1 - fade(4.1, 5.7, distance);
      tone += .15 / (1 + d * d / 67);
      const heartwood = .66 + .8 * (tone - .28) + .055 * streak + .02 * grain;
      tone += core * (heartwood - tone);
      tone += .052 * Math.exp(-Math.pow((distance - 6.3) / .55, 2));

      if (Math.abs(dy) < 20 && Math.abs(dx) < 13) {
        const r = Math.hypot(dx, dy * .82) + noise(dx, dy) * .19;
        const halo = 1 - fade(2, 11, r);
        tone += halo * (.14 + .12 * Math.cos(r * 4.7) + .052 * grain);
        const eye = 1 - fade(2.2, 2.85, r);
        tone = (1 - eye) * tone + eye * (1.02 - .075 * r + .085 * streak + flecks);
      }
      const warmth = tone * (1 - tone);
      pixels[i++] = 250 - 206 * tone;
      pixels[i++] = 222 - 203 * tone - 68 * warmth;
      pixels[i++] = 173 - 161 * tone - 89 * warmth;
      pixels[i++] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

function makeSwatches() {
  const swatches = document.querySelector('.swatches');
  for (const sleeve of sleeves) {
    const label = document.createElement('label');
    label.innerHTML = `
      <input type="radio" name="sleeve" value="${sleeve.id}" aria-describedby="trace-${sleeve.id}">
      <span class="swatch">
        <canvas aria-hidden="true" width="${leafWidth * scale}" height="${height * scale}"></canvas>
        <span class="swatch-caption">${sleeve.id}<span class="check" aria-hidden="true"></span></span>
      </span>
      <span class="sr-only" aria-hidden="true" id="trace-${sleeve.id}">Leaf 1. Band centres from the left at 35 mm intervals from the hinge, ${sleeve.band.join(', ')} mm. Knot ${sleeve.knot[0]} mm from the left and ${sleeve.knot[1]} mm down.</span>`;
    label.querySelector('input').checked = sleeve === sleeves[0];
    sleeve.canvas = label.querySelector('canvas');
    drawLeaf(sleeve.canvas, sleeve);
    swatches.append(label);
  }
}

// Coordinates on the left half of the lid, whether that is leaf 1 or 2.
function layout() {
  const sleeve = sleeves.find(s => s.id === document.querySelector('[name=sleeve]:checked').value);
  const edge = document.querySelector('[name=edge]:checked').value;
  const first = edge === 'right' ? 'left' : 'right';
  const leftX = x => first === 'left' ? x : leafWidth - x;
  const knotX = leftX(sleeve.knot[0]);
  const bandX = leftX(sleeve.band[2]);
  return {
    sleeve, edge, first, knotX, bandX,
    drop: sleeve.knot[1],
    spacing: width - 2 * knotX,
    bands: width - 2 * bandX
  };
}

function guide(id, x, y, mm, vertical = false) {
  const line = byId(id);
  line.style.left = (100 * x / width) + '%';
  line.style.top = (100 * y / height) + '%';
  if (vertical) line.style.height = (100 * mm / height) + '%';
  else line.style.width = (100 * mm / width) + '%';
  line.firstElementChild.textContent = mm + ' mm';
}

let noticeTimer;

function render() {
  const { sleeve, edge, first, knotX, bandX, drop, spacing, bands } = layout();
  const match = byId('match');
  const context = match.getContext('2d', { alpha: false });
  const join = sleeve.canvas.width;
  const isLeft = first === 'left';
  context.setTransform(1, 0, 0, 1, isLeft ? 0 : join, 0);
  context.drawImage(sleeve.canvas, 0, 0);
  context.setTransform(-1, 0, 0, 1, isLeft ? 2 * join : join, 0);
  context.drawImage(sleeve.canvas, 0, 0);
  context.resetTransform();
  match.setAttribute('aria-label', `${sleeve.id} finished lid. Hinge at top, catch at bottom. Leaf 1 face up on the ${first}, leaf 2 mirrored on the ${edge}.`);

  const one = 'Leaf 1<small> · Face up</small>';
  const two = 'Leaf 2<small> · Mirrored</small>';
  byId('left-leaf').innerHTML = isLeft ? one : two;
  byId('right-leaf').innerHTML = isLeft ? two : one;
  byId('current-sleeve').textContent = sleeve.id;
  byId('layup').textContent = `Lay leaf 1 face up on the ${first}. Mirror leaf 2 across the ${edge} edge.`;
  byId('hinge-reading').textContent = drop;
  byId('knot-reading').textContent = spacing;
  byId('band-reading').textContent = bands;
  byId('description').textContent = `${sleeve.id}, ${edge} edge. Leaf 1 on the ${first}. Knot centres ${drop} mm below the hinge and ${spacing} mm apart. Band centres ${bands} mm apart at mid-height.`;
  guide('drop', knotX, 0, drop, true);
  guide('spacing', knotX, drop, spacing);
  guide('bands', bandX, height / 2, bands);
  byId('dimensions').hidden = !byId('guides').checked;
  byId('notice').textContent = '';
}

function pressNote({ sleeve, edge, first, drop, spacing, bands }) {
  return [
    'HUSHWELL CASES  /  PRESS NOTE  /  ONE LID',
    '',
    `Sleeve ${sleeve.id}  |  Olive ash  |  Two consecutive 100 x 140 mm leaves`,
    'Finished lid  200 mm wide x 140 mm high',
    '',
    'LAY-UP',
    'Hinge at the top along the 200 mm edge. Catch at the bottom.',
    `Place leaf 1 face up as traced on the ${first}.`,
    `Join the ${edge} long edge of leaf 1 at the centre seam.`,
    `Lay leaf 2 on the ${edge} as the mirror image of leaf 1 across the seam.`,
    'Keep both tops at the hinge. No gap or trimming.',
    '',
    'RULER CHECKS',
    `Hinge to knot centres, measured down   ${drop} mm`,
    `Between knot centres                   ${spacing} mm`,
    `Between band centres at mid-height     ${bands} mm`,
    'Measure the bands 70 mm down from the hinge.',
    ''
  ].join('\r\n');
}

function download() {
  const plan = layout();
  const note = new Blob([pressNote(plan)], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(note);
  link.download = `Hushwell-${plan.sleeve.id}-${plan.edge}-edge.txt`;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  clearTimeout(noticeTimer);
  byId('notice').textContent = `Download started · ${plan.sleeve.id} · ${plan.edge} edge`;
  noticeTimer = setTimeout(() => { byId('notice').textContent = ''; }, 3000);
}

makeSwatches();
render();
document.querySelector('.choices').addEventListener('change', render);
byId('guides').addEventListener('change', event => {
  byId('dimensions').hidden = !event.target.checked;
});
byId('download').addEventListener('click', download);
