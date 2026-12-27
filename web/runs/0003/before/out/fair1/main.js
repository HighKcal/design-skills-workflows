'use strict';

const fair = window.SERVICE_DATA;
const byId = id => document.getElementById(id);
const clock = minutes =>
  [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':');

function minutes(time) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function overlap(start, end, session) {
  const earlierEnd = Math.min(end, minutes(session.end));
  const laterStart = Math.max(start, minutes(session.start));
  return Math.max(0, earlierEnd - laterStart);
}

function compare(length, counted) {
  return fair.startTimes.map(startTime => {
    const start = minutes(startTime);
    const end = start + length;
    const clashes = fair.sessions.map((session, i) =>
      counted[i] ? overlap(start, end, session) : null
    );
    const total = clashes.reduce((sum, value) => sum + (value ?? 0), 0);
    return { startTime, endTime: clock(end), clashes, total };
  });
}

// Keep one scale across changes of length and session filters.
const chartMax = Math.max(1, ...fair.durationsMinutes.flatMap(duration =>
  compare(duration, fair.sessions.map(() => true)).map(entry => entry.total)
));

const badge = `<span class="badge">
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path fill="currentColor" d="M10 0 12 6 17 3 14 8 20 10 14 12 17 17 12 14 10 20 8 14 3 17 6 12 0 10 6 8 3 3 8 6Z"/>
  </svg>
  Fewest
</span>`;

byId('fair').textContent = fair.event;
byId('day').textContent = fair.day;
const split = fair.demo.indexOf(' ');
const italic = document.createElement('em');
italic.textContent = fair.demo.slice(split + 1);
byId('demo').append(fair.demo.slice(0, split) + ' ', italic);

byId('lengths').innerHTML = fair.durationsMinutes.map((duration, i) => `
  <label>
    <input type="radio" name="duration" value="${duration}" ${i === 0 ? 'checked' : ''}>
    <span>${duration} min</span>
  </label>`).join('');

const headers = fair.startTimes.map((start, index) => {
  const th = document.createElement('th');
  th.scope = 'col';
  th.innerHTML = `
    <label class="start">
      <input type="radio" name="start" value="${start}" ${index === 0 ? 'checked' : ''}>
      <span class="times"><strong>${start}</strong>
        <span class="end"><span class="end-label">Ends </span><span class="finish"></span></span>
      </span>
    </label>`;
  byId('starts').append(th);
  return th;
});

const rows = fair.sessions.map((session, index) => {
  const row = byId('sessions').insertRow();
  row.className = 'ink-' + index;
  row.innerHTML = `
    <th scope="row">
      <label class="session">
        <input type="checkbox" name="session" value="${index}" checked>
        <span>${session.name}<span class="range">${session.start}–${session.end}</span></span>
      </label>
    </th>`;
  for (const time of fair.startTimes) {
    row.insertCell().innerHTML = '<span class="value"></span>';
  }
  return row;
});

const totals = fair.startTimes.map(() => {
  const cell = byId('totals').insertCell();
  cell.innerHTML = `
    <div class="sum"><strong></strong>${badge}</div>
    <div class="bar" aria-hidden="true">${fair.sessions.map((_, i) =>
      `<span class="ink-${i}"></span>`).join('')}</div>`;
  return cell;
});

const line = byId('line');
const copy = byId('copy');
const feedback = byId('feedback');
let generation = 0;
let timer;

function resetCopy() {
  generation++;
  clearTimeout(timer);
  copy.classList.remove('copied');
  copy.querySelector('span').textContent = 'Copy line';
  feedback.className = 'sr';
  feedback.textContent = '';
}

function render() {
  resetCopy();
  const duration = Number(document.querySelector('[name="duration"]:checked').value);
  const counted = rows.map(row => row.querySelector('input').checked);
  const names = fair.sessions.filter((_, i) => counted[i]).map(s => s.name);
  const hasSessions = names.length > 0;
  const options = compare(duration, counted);
  const lowest = hasSessions ? Math.min(...options.map(o => o.total)) : null;
  const bestTimes = [];

  byId('toggle').textContent = hasSessions ? 'Clear all' : 'Select all';
  rows.forEach((row, i) => row.classList.toggle('excluded', !counted[i]));
  options.forEach(({ startTime, endTime, clashes, total }, column) => {
    const best = total === lowest;
    if (best) bestTimes.push(startTime);
    const header = headers[column];
    header.classList.toggle('best', best);
    header.querySelector('.finish').textContent = endTime;
    header.querySelector('input').setAttribute('aria-label',
      `Start ${startTime}, ends ${endTime}` +
      (hasSessions ? `, ${total} clash minutes${best ? ', fewest' : ''}` : '')
    );

    const footer = totals[column];
    footer.classList.toggle('best', best);
    footer.querySelector('strong').textContent = hasSessions ? total : '—';
    const bar = footer.querySelector('.bar');
    bar.hidden = !hasSessions;
    clashes.forEach((clash, i) => {
      const cell = rows[i].cells[column + 1];
      cell.classList.toggle('best', best);
      const value = cell.querySelector('.value');
      value.classList.toggle('positive', clash > 0);
      value.textContent = clash ?? '—';
      bar.children[i].style.width = (clash ?? 0) * 100 / chartMax + '%';
    });
  });

  const selectedStart = document.querySelector('[name="start"]:checked').value;
  const selected = options.find(o => o.startTime === selectedStart);
  const reminder = 'Select at least one session to compare start times.';
  byId('explanation').classList.toggle('empty', !hasSessions);
  byId('note').textContent = hasSessions
    ? 'A minute shared with two sessions counts twice. Back-to-back times don’t clash.'
    : reminder;
  byId('result').textContent = hasSessions
    ? `Fewest clash minutes: ${lowest} at ${bestTimes.join(', ')}. Selected: ${selectedStart}, ${selected.total} clash minutes.`
    : reminder;
  copy.disabled = !hasSessions;
  line.textContent = hasSessions
    ? `${fair.demo} · ${selectedStart}–${selected.endTime} · ${selected.total} clash minutes · Counted: ${names.join(', ')}`
    : 'Choose sessions to prepare your line.';
}

document.querySelector('main').addEventListener('change', render);
byId('toggle').addEventListener('click', () => {
  const boxes = rows.map(row => row.querySelector('input'));
  const selectAll = boxes.every(box => !box.checked);
  boxes.forEach(box => { box.checked = selectAll; });
  render();
});

function selectLine() {
  const range = document.createRange();
  range.selectNodeContents(line);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

copy.addEventListener('click', async () => {
  resetCopy();
  const request = generation;
  let success = false;
  try {
    await navigator.clipboard.writeText(line.textContent);
    success = true;
  } catch {
    if (generation !== request) return;
    selectLine();
    try {
      success = document.execCommand('copy');
    } catch {
      success = false;
    }
    if (success) window.getSelection().removeAllRanges();
  }
  if (generation !== request) return;
  if (success) {
    copy.classList.add('copied');
    copy.querySelector('span').textContent = 'Copied';
    feedback.textContent = 'Running sheet line copied.';
    timer = setTimeout(resetCopy, 2500);
  } else {
    feedback.className = 'manual';
    feedback.textContent = 'Clipboard blocked. Copy the selected line manually.';
  }
});

render();

// Marbled swatches: bend successive ribbons of ink around two eddies.
function marble(ink, wash, phase) {
  const colours = [ink, wash, ink, '#fff7da', ink, '#fff7da', wash, ink, '#fff7da'];
  const widths = [4.2, 2.3, 1.1, 1.5, 3.1, 0.9, 4.2, 1.4, 2.9];
  const paths = [];
  let y = -140;
  for (let i = 0; y < 53; i++) {
    let path = '';
    for (let x = -84; x <= 84; x += 1.7) {
      let u = x + 6 * Math.sin(y / 19 + phase);
      let v = y + 7 * Math.cos(u / 12 + phase) + 0.32 * u;
      for (const [cx, cy, twist] of [[-12, -73, 3.7], [16, -26, -3.1]]) {
        const a = u - cx, b = v - cy;
        const angle = twist * Math.exp(-(a * a + b * b) / 570);
        u = cx + a * Math.cos(angle) - b * Math.sin(angle);
        v = cy + a * Math.sin(angle) + b * Math.cos(angle);
      }
      path += (path ? 'L' : 'M') + u.toFixed(1) + ',' + v.toFixed(1);
    }
    paths.push(`<path fill="${colours[i % colours.length]}" d="${path}L100 100H-100Z"/>`);
    y += widths[i % widths.length] * (1.18 + Math.cos(y / 7 + phase) * 0.37);
  }
  return paths.join('');
}

const swatches = [
  [34, '#da5032', '#f7a16a'],
  [0, '#126955', '#7ec7b4'],
  [-34, '#213eb8', '#8ca9ef']
];
byId('swatches').innerHTML = swatches.map(([angle, ink, wash], i) => `
  <g transform="rotate(${angle})">
    <rect x="-37" y="-104" width="78" height="119" rx="2" fill="#111b3c" opacity=".16"/>
    <g clip-path="url(#paper)">${marble(ink, wash, 2 * i)}</g>
    <rect x="-39" y="-106" width="78" height="119" rx="2" stroke="#17203a" stroke-width=".95" fill="none"/>
  </g>`).join('');
