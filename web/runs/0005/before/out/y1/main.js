'use strict';

const sleeves = [
  { id: 'F17', band: [29, 55, 74, 40, 24], x: 33, y: 32 },
  { id: 'F18', band: [23, 48, 74, 41, 28], x: 67, y: 108 },
  { id: 'F27', band: [77, 59, 26, 55, 73], x: 33, y: 32 },
  { id: 'F28', band: [71, 57, 26, 45, 76], x: 67, y: 108 }
];
const find = selector => document.querySelector(selector);
const lid = find('#lid');
const layer = find('#measurements');
const download = find('#download');
let active;
let feedback;

// Interpolate the five measured centres, flattening the slope at a turn.
function centreline(points) {
  const delta = points.slice(1).map((value, i) => value - points[i]);
  const tangent = points.map((_, i) => {
    if (i === 0) return delta[0];
    if (i === 4) return delta[3];
    const a = delta[i - 1], b = delta[i];
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  });
  return y => {
    const i = Math.min(3, Math.floor(y / 35));
    const t = y / 35 - i;
    return points[i] + (points[i + 1] - points[i]) * t * t * (3 - 2 * t)
      + t * (1 - t) * ((1 - t) * tangent[i] - t * tangent[i + 1]);
  };
}

// Stable grain for each tracing. The fibres are illustrative, the band and
// pin knot use the sleeve measurements in leaf coordinates throughout.
function drawLeaf(canvas, trace) {
  let seed = Number(trace.id.slice(1));
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = Float32Array.from({ length: 256 * 256 }, () => random() * 2 - 1);
  function sample(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const u = x - ix, v = y - iy;
    const i = ((iy & 255) << 8) + (ix & 255);
    const j = (i + 256) & 65535;
    return (noise[i] * (1 - u) + noise[(i + 1) & 65535] * u) * (1 - v)
      + (noise[j] * (1 - u) + noise[(j + 1) & 65535] * u) * v;
  }

  // Narrow latewood lines feather into paler, broader growth rings.
  const ring = new Float32Array(12800);
  let start = 0;
  while (start < ring.length) {
    const length = Math.floor(88 + 235 * random());
    const depth = 20 + random() * 25;
    const base = random() * 8 - 4;
    for (let n = 0; n < length; n++) {
      const t = n / length;
      ring[start + n] = base + 7 * (1 - t)
        - depth * Math.exp(-Math.pow((t - .19) * 16, 2))
        - 9 * Math.exp(-Math.pow((t - .32) * 28, 2))
        + (random() - .5) * 6;
    }
    start += length;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  const w = canvas.width, h = canvas.height;
  const pixels = ctx.createImageData(w, h);
  const centre = centreline(trace.band);
  let index = 0;
  for (let row = 0; row < h; row++) {
    const y = (row + .5) * 140 / h;
    const c = centre(y);
    const dy = y - trace.y;
    const edge = 5 + .29 * Math.sin(y * .29) + .17 * Math.sin(y * .72);
    for (let col = 0; col < w; col++) {
      const x = (col + .5) * 100 / w;
      const q = x - c;
      const dx = x - trace.x;
      const r2 = dx * dx + .54 * dy * dy;
      const flow = sample(x * .103, y * .073);
      const scatter = sample(x * .88, y * .52);
      let u = q + (c - 50) * .7 * q * q / (q * q + 900)
        + 1.6 * flow + .15 * scatter;
      if (r2 < 180) u -= 1.6 * dx * Math.exp(-r2 / 24);
      const fibre = sample(u * 5, y * .55);
      const pore = sample(u * 9.7, y * 1.4);
      const width = (q + .17 * scatter + .08 * fibre) / edge;
      const square = width * width;
      const heart = 1 / (1 + square * square * square * square);
      const dark = heart * (.94 + .1 * sample(u, y * .09));
      const line = ring[Math.round((u + 100) * 64)];
      const light = 13 * sample(u * .12, y * .034)
        + 9 * sample(u * .64, y * .041)
        + 8 * flow + 12 * fibre + 8 * pore
        + (random() - .5) * 15
        - 140 * Math.max(0, pore - .66);
      const tone = light + line * (1 - .5 * heart);
      let red = 228 + tone - 110 * dark;
      let green = 189 + tone - 115 * dark;
      let blue = 133 + tone * .89 - 94 * dark;

      if (r2 < 45) {
        const radius = Math.sqrt(r2) + .17 * scatter + .08 * pore;
        const eye = Math.max(0, Math.min(1, (2.25 - radius) * 2));
        const collar = Math.max(0, 1 - Math.abs(radius - 2) / 4)
          * (16 * Math.sin(radius * 6.4) - 9)
          - 50 * Math.exp(-Math.pow((radius - 2.76) * 4, 2));
        red = (red + collar) * (1 - eye) + (56 + 12 * radius + light) * eye;
        green = (green + collar) * (1 - eye) + (30 + 8 * radius + .65 * light) * eye;
        blue = (blue + collar) * (1 - eye) + (16 + 5 * radius + .5 * light) * eye;
      }
      pixels.data[index++] = red;
      pixels.data[index++] = green;
      pixels.data[index++] = blue;
      pixels.data[index++] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
}

function makeSleeve(trace, i) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'sleeve';
  input.value = trace.id;
  input.setAttribute('aria-description',
    'Leaf 1 band sweeps ' + (trace.band[2] > 50 ? 'right' : 'left') +
    '. Pin knot ' + trace.x + ' mm from the left and ' + trace.y + ' mm from the hinge.');
  input.checked = i === 0;
  const original = document.createElement('canvas');
  original.width = lid.width / 2;
  original.height = lid.height;
  drawLeaf(original, trace);
  trace.canvas = original;

  // Downsample once to keep the small tracings legible beside the press.
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 280;
  canvas.setAttribute('aria-hidden', 'true');
  const thumb = canvas.getContext('2d');
  thumb.imageSmoothingQuality = 'high';
  thumb.drawImage(original, 0, 0, canvas.width, canvas.height);
  thumb.beginPath();
  thumb.arc(trace.x * 2, trace.y * 2, 6.5, 0, Math.PI * 2);
  thumb.strokeStyle = '#fff0cc';
  thumb.lineWidth = 6;
  thumb.stroke();
  thumb.fillStyle = '#3e2919';
  thumb.fill();
  const code = document.createElement('span');
  code.textContent = trace.id;
  label.append(input, canvas, code);
  find('#swatches').append(label);
}

function calculate() {
  const sleeve = sleeves.find(s => s.id === find('[name=sleeve]:checked').value);
  const edge = find('[name=edge]:checked').value;
  const right = edge === 'right';
  const spacing = x => 2 * (right ? 100 - x : x);
  return {
    sleeve, edge,
    first: right ? 'left' : 'right',
    second: right ? 'right' : 'left',
    depth: sleeve.y, knots: spacing(sleeve.x), bands: spacing(sleeve.band[2])
  };
}

function render() {
  active = calculate();
  const { sleeve, edge, first, second, depth, knots, bands } = active;
  // Leaf 1 is drawn upright in its own half. Mirror across the centre seam.
  const ctx = lid.getContext('2d', { alpha: false });
  const start = first === 'left' ? 0 : lid.width / 2;
  ctx.drawImage(sleeve.canvas, start, 0);
  ctx.save();
  ctx.translate(lid.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(sleeve.canvas, start, 0);
  ctx.restore();
  layer.style.setProperty('--knot-y', (depth / 140 * 100) + '%');
  layer.style.setProperty('--knot-x', (50 - knots / 4) + '%');
  layer.style.setProperty('--band-x', (50 - bands / 4) + '%');
  find('.drop span').textContent = depth + ' mm';
  find('.knots span').textContent = knots + ' mm';
  find('.bands span').textContent = bands + ' mm';
  find('#depth-value').textContent = depth;
  find('#knots-value').textContent = knots;
  find('#bands-value').textContent = bands;
  find('#left-leaf').textContent = first === 'left' ? 'Leaf 1' : 'Leaf 2';
  find('#right-leaf').textContent = first === 'right' ? 'Leaf 1' : 'Leaf 2';
  find('#position').textContent = 'Face up on the ' + first;
  find('#sleeve-name').textContent = sleeve.id;
  find('#join-name').textContent = edge === 'right' ? 'Right edge' : 'Left edge';
  find('#description').textContent = sleeve.id + ', finished lid 200 × 140 mm. Hinge at top, catch at bottom. '
    + 'Leaf 1 face up on the ' + first + ', joined at its ' + edge + ' edge. Leaf 2 mirrored on the ' + second + '.';
  download.classList.remove('saved');
  find('#status').textContent = 'Leaf 1 on the ' + first + '. Knots ' + depth + ' mm down and '
    + knots + ' mm apart. Band centres ' + bands + ' mm apart at mid-height.';
}

function pressNote({ sleeve, first, second, edge, depth, knots, bands }) {
  const check = (name, value) => name.padEnd(35) + String(value).padStart(3) + ' mm';
  return [
    'HUSHWELL CASES  /  PRESS NOTE',
    'Sleeve ' + sleeve.id + '  -  Olive ash  -  One lid',
    '',
    'Finished lid  200 mm wide x 140 mm high',
    'Hinge at the top. Catch at the bottom.',
    '',
    'LAYOUT (viewed from above)',
    'Place leaf 1 on the ' + first + ', face up as traced.',
    'Join the ' + edge + ' long edge of leaf 1 at the centre seam.',
    'Lay leaf 2 on the ' + second + ', reflected across that seam.',
    'Open like a book, keeping both hinge ends at the top.',
    'Butt the edges together. No gap or trimming.',
    '',
    'RULER CHECKS',
    check('Hinge to knot centres', depth),
    check('Between knot centres', knots),
    check('Between band centres at mid-height', bands),
    'Measure the bands 70 mm down from the hinge.',
    ''
  ].join('\r\n');
}

function save() {
  const file = new Blob([pressNote(active)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.download = 'Hushwell-' + active.sleeve.id + '-' + active.edge + '-edge.txt';
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  download.classList.add('saved');
  find('#status').textContent = link.download + ' prepared for download.';
  clearTimeout(feedback);
  feedback = setTimeout(() => download.classList.remove('saved'), 2000);
}

sleeves.forEach(makeSleeve);
find('.controls').addEventListener('change', render);
function showGuides() {
  layer.hidden = !find('#guides').checked;
}
find('#guides').addEventListener('change', showGuides);
showGuides();
download.addEventListener('click', save);
render();
