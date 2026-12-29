'use strict';

const patterns = ['Peacock', 'Stone', 'French curl'];
const projects = [
  { name: 'Pocket ledger', size: '120 × 170 mm', codes: ['P11', 'P12', 'P13'] },
  { name: 'Cloth journal', size: '160 × 230 mm', codes: ['J21', 'J22', 'J23'] },
  { name: 'Atlas case', size: '210 × 290 mm', codes: ['A31', 'A32', 'A33'] }
];
const orders = { Nell: [12, 4, 0], Ivo: [0, 10, 8], 'Rémy': [6, 0, 14] };
const benches = ['Skylight', 'Long Oak', 'Window'];
const sessions = [
  { time: '09:20', tutors: ['Nell', 'Ivo', 'Rémy'] },
  { time: '11:40', tutors: ['Rémy', 'Nell', 'Ivo'] },
  { time: '14:10', tutors: ['Ivo', 'Rémy', 'Nell'] }
];

const byId = id => document.getElementById(id);
const sum = numbers => numbers.reduce((a, b) => a + b, 0);
const form = document.querySelector('form');
let currentPlan;

function buildPlan(projectIndex, sessionIndex) {
  const project = projects[projectIndex];
  const { time, tutors } = sessions[sessionIndex];
  const drawers = patterns.map((name, i) => ({
    id: i, name, code: project.codes[i], count: sum(tutors.map(t => orders[t][i]))
  }));
  const drops = tutors.map((tutor, i) => ({
    bench: benches[i], tutor,
    items: drawers.map(d => ({ ...d, count: orders[tutor][d.id] })).filter(d => d.count),
    subtotal: sum(orders[tutor])
  }));
  const total = sum(drawers.map(d => d.count));
  return { project, time, drawers, total, drops };
}

function radio(name, index, label) {
  return '<label><input type="radio" name="' + name + '" value="' + index + '"' +
    (index ? '' : ' checked') + '><span class="option"><span>' + label + '</span></span></label>';
}
byId('projects').innerHTML = projects.map((p, i) =>
  radio('project', i, p.name + '<small>' + p.size + '</small>')).join('');
byId('sessions').innerHTML = sessions.map((s, i) => radio('session', i, s.time)).join('');

const paper = d => '<span class="paper print-' + d.id + '" aria-hidden="true"></span>';
const code = d => '<span class="code">' + d.code + '</span>';
const quantity = n => '<span class="quantity"><strong>' + n + '</strong> sheets</span>';

function render(projectIndex, sessionIndex) {
  currentPlan = buildPlan(projectIndex, sessionIndex);
  const { project, time, drawers, total, drops } = currentPlan;
  form.elements.project.value = String(projectIndex);
  form.elements.session.value = String(sessionIndex);
  byId('route').textContent = drops.map(d => d.tutor).join(' → ');
  byId('active').textContent = project.name + ' · ' + time;
  byId('total').textContent = total + ' sheets total';
  byId('pulls').innerHTML = drawers.map(d =>
    '<li class="pull">' + paper(d) + '<div>' + code(d) + '<h3>' + d.name +
    '</h3></div>' + quantity(d.count) + '</li>').join('');
  byId('drops').innerHTML = drops.map(({ bench, tutor, items, subtotal }, i) =>
    '<li class="drop"><div class="drop-heading"><span class="number" aria-hidden="true">' + (i + 1) +
    '</span><div class="drop-name"><h3>' + bench + '</h3><span class="tutor">' +
    '<svg aria-hidden="true"><use href="#person"/></svg><span class="sr-only">Tutor </span>' +
    tutor + '</span></div>' + quantity(subtotal) + '</div><ul class="items">' +
    items.map(d => '<li class="item">' + paper(d) + code(d) + '<span>' + d.name +
      '</span><span class="amount">' + d.count + '<span class="sr-only"> sheets</span></span></li>').join('') +
    '</ul></li>').join('');
  byId('summary').textContent = [project.name, project.size, time, total + ' sheets',
    ...drops.map(d => d.bench + ', ' + d.tutor + ', ' + d.subtotal + ' sheets')].join('. ');
}

// Keep both selections in the current history entry. Returning to the page
// restores one complete plan, even if the browser also restores form fields.
let choice = { project: 0, session: 0 };
function restore() {
  const saved = history.state;
  if (saved && Number.isInteger(saved.project) && projects[saved.project] &&
      Number.isInteger(saved.session) && sessions[saved.session]) choice = saved;
  render(choice.project, choice.session);
  requestAnimationFrame(() => {
    form.elements.project.value = String(choice.project);
    form.elements.session.value = String(choice.session);
  });
}
form.addEventListener('change', () => {
  choice = { project: Number(form.elements.project.value), session: Number(form.elements.session.value) };
  render(choice.project, choice.session);
  history.replaceState(choice, '');
});
// Mobile shortcuts keep the current history entry intact.
document.querySelectorAll('.jump').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = document.querySelector(link.hash);
    target.focus({ preventScroll: true });
    if (target.id === 'plan-title') window.scrollTo(0, 0);
    else target.scrollIntoView({ block: 'start' });
  });
});
window.addEventListener('pageshow', restore);
window.addEventListener('popstate', restore);
restore();

function toText({ project, time, drawers, total, drops }) {
  const item = d => d.code + '  ' + d.name + ' — ' + d.count + ' sheets';
  const lines = [
    'Fenloop Marbled Papers', 'Open studio · 16 May 2027', 'Session: ' + time,
    'Project: ' + project.name, 'Cut size: ' + project.size, '',
    'PULL BY DRAWER', ...drawers.map(item), 'Grand total: ' + total + ' sheets', '',
    'BENCH DROPS — walking order from the stairs'
  ];
  drops.forEach(({ bench, tutor, items, subtotal }, i) => {
    lines.push('', (i + 1) + '. ' + bench + ' — ' + tutor, ...items.map(d => '   ' + item(d)),
      '   Subtotal: ' + subtotal + ' sheets');
  });
  return lines.join('\r\n') + '\r\n';
}
byId('save').addEventListener('click', () => {
  const plan = currentPlan;
  const url = URL.createObjectURL(new Blob([toText(plan)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fenloop-2027-05-16-' + plan.time.replace(':', '') + '-' +
    plan.project.name.toLowerCase().replace(' ', '-') + '.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});

// Paint the three papers locally. Work at a fixed resolution to keep memory
// bounded on phones, then reuse the same print in every matching drop.
function drawPaper(kind) {
  let seed = 823 + kind;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const palette = [
    ['112f3b', '216064', '258980', '84b59d', 'ece4b8', 'd69b46', 'b45531', '163f50'],
    ['6d2f32', 'b14e38', 'd76f4d', 'ea946b', 'efc899', 'f7e6c6', '87362e', 'dcab66'],
    ['202f55', '3c5981', '7e9bb1', 'f3e7cb', 'bb843f', 'c55e42', '284264', 'd9b575']
  ][kind].map(hex => hex.match(/../g).map(s => parseInt(s, 16)));
  const canvas = document.createElement('canvas');
  const w = canvas.width = 560, h = canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const { sin, cos, sqrt, floor, pow } = Math;

  // Successive drops displace the earlier colours in a bath.
  const stones = [];
  if (kind === 1) {
    for (let n = 0; n < 285; n++) {
      const r = n < 130 ? 7.5 + 10.5 * random() : 1.2 + random() * 4;
      const color = [1, 1, 2, 2, 3, 4, 5, 6, 7][floor(random() * 9)];
      stones.unshift([random() * 322 - 21, random() * 202 - 21, r * r, color]);
    }
  }
  function stone(x, y) {
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      const dx = x - s[0], dy = y - s[1], sq = dx * dx + dy * dy;
      if (sq < s[2]) return sq > s[2] * .946 ? 5 : s[3];
      const scale = sqrt(1 - s[2] / sq);
      x = s[0] + scale * dx;
      y = s[1] + scale * dy;
    }
    return 0;
  }

  // Offsetting successive comb passes gives the peacock's feathered arches.
  const plume = [0, 7, 7, 1, 2, 2, 3, 4, 1, 0, 0, 4, 5, 5, 6, 0, 1, 2, 2, 1, 7, 0, 4, 3, 2, 7];
  function peacock(x, y) {
    x += 4 * sin(y * .06) + .11 * y;
    const row = floor(y / 23);
    for (let n = row; n >= row - 2; n--) {
      const mid = ((x + n * 18 + 720) % 36) - 18;
      const q = mid / 18;
      const d = y - n * 23 - 20 * (1 - sqrt(1 - q * q));
      if (d >= 0) {
        const phase = d * (1.11 - q * q * .58) + 2 * sin(q * 3.14) + 1.8 * sin(x * .12 + y * .1);
        return plume[floor(phase + 52) % plume.length];
      }
    }
    return 1;
  }

  // Turn the combed bands around each curl, leaving the edges continuous.
  const bands = [0, 0, 6, 1, 2, 1, 1, 3, 3, 4, 0, 5, 7, 3, 1, 1, 6, 2, 3, 0, 0, 2, 1, 1, 3, 7];
  function curl(x, y) {
    const row = Math.round(y / 43);
    for (let n = row + 1; n >= row - 1; n--) {
      const dy = y - 43 * n;
      const dx = ((x + 27 * n + 540 + 27) % 54) - 27;
      const radius = sqrt(dy * dy + dx * dx);
      if (radius < 32) {
        const angle = 13.4 * pow(1 - radius / 32, 1.52);
        x += dx * (cos(angle) - 1) - dy * sin(angle);
        y += dy * (cos(angle) - 1) + dx * sin(angle);
      }
    }
    const phase = x * .69 + 2.8 * sin(y * .13 + x * .065) + 2.1 * sin(.12 * x + .07 * y) + y * .14;
    return bands[floor(phase + 260) % bands.length];
  }
  const pigment = [peacock, stone, curl][kind];
  const scale = [2.5, 2, 3.3][kind];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / scale, v = y / scale;
      const rough = random() * .22;
      const a = u + sin(v * .15 + u * .04) * 1.4 + .45 * sin(u * .58 - v * .5) + sin(u * .92 + v) * .14;
      const b = v + sin(u * .12 + v * .1) * 1.5 + .45 * sin(u * .6 + v * .4) + .22 * sin(1.1 * u);
      const rgb = palette[pigment(a + rough, b + rough)];
      const grain = (random() - .5) * 18 + 3 * sin(.23 * a + .64 * b);
      const pos = (y * w + x) * 4;
      for (let i = 0; i < 3; i++) image.data[pos + i] = rgb[i] + grain;
      image.data[pos + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  // Make a magnified detail for the runner's tiny swatches.
  const detail = document.createElement('canvas');
  detail.width = 72;
  detail.height = 42;
  const mini = detail.getContext('2d');
  mini.imageSmoothingQuality = 'high';
  mini.drawImage(canvas, 185, 100, 180, 105, 0, 0, 72, 42);
  document.documentElement.style.setProperty('--detail-' + kind,
    'url("' + detail.toDataURL('image/png') + '")');
  return 'url("' + canvas.toDataURL('image/jpeg', .95) + '")';
}
patterns.forEach((_, i) => {
  document.documentElement.style.setProperty('--print-' + i, drawPaper(i));
});
