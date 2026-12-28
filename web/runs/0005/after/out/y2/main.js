'use strict';

const sleeves = {
  F17: { band: [29, 55, 74, 40, 24], knot: [33, 32] },
  F18: { band: [23, 48, 74, 41, 28], knot: [67, 108] },
  F27: { band: [77, 59, 26, 55, 73], knot: [33, 32] },
  F28: { band: [71, 57, 26, 45, 76], knot: [67, 108] }
};
const width = 100;
const height = 140;
const byId = id => document.getElementById(id);
const checked = name => document.querySelector('input[name="' + name + '"]:checked').value;

// Shape-preserving Hermite interpolation. The centre of the band passes
// through each station without overshooting either adjacent reading.
function interpolator(readings) {
  const steps = readings.slice(1).map((x, i) => x - readings[i]);
  const slopes = readings.map((_, i) => {
    if (i === 0) return steps[0];
    if (i === steps.length) return steps[i - 1];
    const a = steps[i - 1], b = steps[i];
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  });
  return y => {
    const position = y / 35;
    const i = Math.min(3, Math.floor(position));
    const t = position - i;
    const a = readings[i], b = readings[i + 1];
    return a + (b - a) * t * t * (3 - 2 * t)
      + t * (1 - t) * ((1 - t) * slopes[i] - t * slopes[i + 1]);
  };
}

// The fine lines and pores are illustrative. Seed them once per sleeve so
// that the tracing in the rack and its two impressions are identical.
function drawLeaf(canvas, { band, knot }, seed) {
  const context = canvas.getContext('2d', { alpha: false });
  const image = context.createImageData(canvas.width, canvas.height);
  const pixels = image.data;
  const bandAt = interpolator(band);
  const scale = canvas.width / width;
  const [kx, ky] = knot;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  }
  const table = Float32Array.from({ length: 2048 }, random);
  function grain(t) {
    const p = Math.floor(t);
    const d = t - p;
    const a = table[p & 2047];
    return a + (table[(p + 1) & 2047] - a) * d * d * (3 - 2 * d);
  }
  const clamp = t => Math.max(0, Math.min(1, t));
  let offset = 0;
  for (let j = 0; j < canvas.height; j++) {
    const y = (j + .5) / scale;
    const centre = bandAt(y);
    const sway = grain(y / 26 + 61) * 2.7 + grain(y / 7) * .36;
    const wrinkle = grain(y * .8 + 37) * .1;
    const dy = (y - ky) * .83;
    for (let i = 0; i < canvas.width; i++) {
      const x = (i + .5) / scale;
      const dx = x - kx;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const w = x - centre;
      const spread = Math.min(1, Math.abs(w) / 36);
      const curve = w + spread * (sway + (centre - 50) * .39 + 1.65 * grain((x + y) / 21));
      const bend = distance >= 24 ? 0 : 7 * dx / (distance + .2) * (1 - distance / 24) ** 2;
      const u = curve - bend + wrinkle + .4 * grain(.21 * curve + y / 15);
      const pores = grain(4.8 * u + 21 + y * .025);
      const texture = random();
      const age = .34 * u + .5 * grain(.23 * u) + .7 * grain(.08 * u + y / 85)
                + .04 * pores + .03 * texture;
      const ring = age - Math.floor(age);
      const figure = grain(.084 * u + 145) * .18 + grain(.31 * u + 51) * .15;
      const line = ring ** 3 * (.14 + .1 * grain(.33 * u)) + .08 * grain(1.15 * u);
      const bandEdge = Math.abs(w);
      const bandBody = clamp((5.68 - bandEdge) * .74);
      let tone = .04 + figure + line + pores * .085 + texture * .1;
      tone += (.57 - .36 * tone + .12 * grain(y / 21) + line * .6
             + grain(1.62 * w) * .11) * bandBody + .16 * clamp(1 - bandEdge / 11);
      if (distance < 10) {
        const d = distance + .52 * grain(.7 * dx + 71) + .6 * grain(.8 * dy + 22);
        const rim = .2 + .15 * Math.sin(d * 3.25 + dy * .4) + .1 * grain(d * 2);
        const core = 1.03 + texture * .24 + .24 * grain(dx * 2 + dy / 2)
                   + .19 * clamp(1 - Math.abs(dx + dy * .35));
        const knotTone = d < 2.65 ? core
                       : d < 3.5 ? .57 + texture * .24 + .26 * grain(dy)
                       : d < 4.15 ? .88 + .21 * texture : rim;
        tone += (knotTone - tone) * clamp((8.7 - d) / 3.9);
      }
      // Golden sapwood through olive-brown heartwood to the pin knot.
      const t = clamp((tone + .17) * .74);
      pixels[offset++] = 252 - 221 * t * (.68 + .32 * t);
      pixels[offset++] = 227 - 209 * t * (1.17 - .17 * t);
      pixels[offset++] = 179 - 168 * t * (1.56 - .56 * t);
      pixels[offset++] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

// All reported x coordinates refer to the left half of the assembled lid.
// Their reflected partners are at (2 * width - x) on the same horizontal.
function currentLid() {
  const id = checked('sleeve');
  const edge = checked('edge');
  const { band, knot } = sleeves[id];
  const firstOnLeft = edge === 'Right';
  const onLeft = x => firstOnLeft ? x : width - x;
  const knotX = onLeft(knot[0]);
  const bandX = onLeft(band[2]);
  return {
    id, edge, firstOnLeft, knotX, bandX, down: knot[1],
    knotGap: 2 * (width - knotX), bandGap: 2 * (width - bandX)
  };
}

function drawLid({ id, firstOnLeft }) {
  const source = byId(id);
  const lid = byId('lid');
  const ctx = lid.getContext('2d', { alpha: false });
  const seam = source.width;
  ctx.drawImage(source, firstOnLeft ? 0 : seam, 0);
  ctx.save();
  ctx.translate(firstOnLeft ? 2 * seam : seam, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0);
  ctx.restore();
}

function drawRulers({ knotX, bandX, down, knotGap, bandGap }) {
  const farKnot = knotX + knotGap, farBand = bandX + bandGap;
  const y = height / 2;
  byId('dimensions').setAttribute('d',
    `M${knotX} 0V${down}H${farKnot}M${bandX} ${y}H${farBand}`);
  const points = [[knotX, down], [farKnot, down], [bandX, y], [farBand, y]];
  const ends = byId('ends').children;
  points.forEach(([x, y], i) => {
    ends[i].setAttribute('cx', x);
    ends[i].setAttribute('cy', y);
  });
  function place(id, x, y, value) {
    const badge = byId(id);
    badge.style.left = (x / (2 * width)) * 100 + '%';
    badge.style.top = (y / height) * 100 + '%';
    badge.textContent = value + ' mm';
  }
  // Leave clearance between the two labels on a short drop.
  place('down', knotX, down * .4, down);
  place('across', width, down, knotGap);
  place('middle', width, y, bandGap);
}

function pressNote({ id, edge, firstOnLeft, down, knotGap, bandGap }) {
  const first = firstOnLeft ? 'LEFT' : 'RIGHT';
  const second = firstOnLeft ? 'RIGHT' : 'LEFT';
  return [
    'HUSHWELL CASES  /  LID PRESS NOTE',
    '',
    'Sleeve ' + id + '  |  Olive ash  |  One lid',
    'Finished size: 200 mm wide x 140 mm high.',
    'HINGE at the TOP. CATCH at the BOTTOM.',
    '',
    'LAYOUT (viewed from the face)',
    'Leaf 1 on the ' + first + ', face up as traced.',
    'Join its ' + edge.toUpperCase() + ' long edge at the centre seam.',
    'Leaf 2 on the ' + second + '. Flip it over the seam to mirror',
    'leaf 1 from left to right. Keep both tops at the hinge.',
    'Butt the edges together. No gap or trimming.',
    '',
    'RULER CHECKS',
    'Down from hinge to each knot centre: ' + down + ' mm',
    'Between knot centres: ' + knotGap + ' mm',
    'Between band centres at mid-height (70 mm down): ' + bandGap + ' mm',
    ''
  ].join('\r\n');
}

let confirmation;
function resetAction() {
  clearTimeout(confirmation);
  byId('save').classList.remove('started');
  byId('saved').textContent = '';
  byId('file-status').textContent = '';
}
function render() {
  resetAction();
  const lid = currentLid();
  const { id, edge, firstOnLeft, down, knotGap, bandGap } = lid;
  drawLid(lid);
  drawRulers(lid);
  byId('chosen-sleeve').textContent = id;
  byId('hinge-check').textContent = down;
  byId('knot-check').textContent = knotGap;
  byId('band-check').textContent = bandGap;
  const first = 'Leaf 1 <small>Face up</small>';
  const second = 'Leaf 2 <small>Mirrored</small>';
  byId('left').innerHTML = firstOnLeft ? first : second;
  byId('right').innerHTML = firstOnLeft ? second : first;
  const layout = `${id}, ${edge.toLowerCase()} edge joined. Leaf 1 face up on the ${firstOnLeft ? 'left' : 'right'}, leaf 2 mirrored on the ${firstOnLeft ? 'right' : 'left'}.`;
  byId('lid').setAttribute('aria-label', layout + ' Hinge at top, catch at bottom.');
  byId('change').textContent = layout + ` Knot centres ${down} mm below hinge and ${knotGap} mm apart. Band centres ${bandGap} mm apart at mid-height.`;
}

function download() {
  const lid = currentLid();
  const filename = `Hushwell-${lid.id}-${lid.edge.toLowerCase()}-edge.txt`;
  const url = URL.createObjectURL(new Blob([pressNote(lid)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  clearTimeout(confirmation);
  byId('file-status').textContent = 'Download started for ' + filename;
  byId('save').classList.add('started');
  byId('saved').textContent = lid.id + ' · ' + lid.edge + ' edge';
  confirmation = setTimeout(resetAction, 2200);
}

for (const [id, sleeve] of Object.entries(sleeves)) {
  drawLeaf(byId(id), sleeve, Number(id.slice(1)));
  const [x, y] = sleeve.knot;
  byId('details-' + id).textContent =
    `Band sweeps ${sleeve.band[2] > 50 ? 'right' : 'left'} at mid-height. Knot ${x} mm from the left and ${y} mm down.`;
}
document.querySelectorAll('input[type="radio"]').forEach(input => input.addEventListener('change', render));
function toggleRulers() {
  document.querySelector('.overlay').hidden = !byId('show').checked;
}
byId('show').addEventListener('change', toggleRulers);
byId('save').addEventListener('click', download);
// On history navigation, radio values may be restored after the script
// runs, even when the document was recreated rather than kept in memory.
window.addEventListener('pageshow', () => {
  render();
  toggleRulers();
});
