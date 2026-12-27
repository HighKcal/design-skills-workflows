(() => {
  'use strict';

  const { event, day, demo, sessions, startTimes, durationsMinutes } = window.SERVICE_DATA;
  const byId = id => document.getElementById(id);
  const minutes = time => {
    const [h, m] = time.split(':').map(Number);
    return 60 * h + m;
  };
  const pad = value => String(value).padStart(2, '0');
  const clock = time => pad(Math.floor(time / 60)) + ':' + pad(time % 60);

  const intervals = sessions.map(s => [minutes(s.start), minutes(s.end)]);
  function overlap(start, duration, [from, until]) {
    return Math.max(0, Math.min(start + duration, until) - Math.max(start, from));
  }
  const sum = list => list.reduce((total, value) => total + value, 0);

  // All bars share one scale, including after a duration or session change.
  const scale = Math.max(1, ...startTimes.map(time => sum(intervals.map(session =>
    overlap(minutes(time), Math.max(...durationsMinutes), session)
  ))));

  const title = document.querySelector('h1');
  const word = document.createElement('em');
  const split = demo.lastIndexOf(' ') + 1;
  word.textContent = demo.slice(split);
  title.append(demo.slice(0, split), word);
  byId('event').textContent = event;
  byId('day').textContent = day + ' programme';

  const lengths = durationsMinutes.map((duration, index) => {
    const label = document.createElement('label');
    label.innerHTML = '<input type="radio" name="duration">' + duration + ' min';
    byId('lengths').append(label);
    const input = label.querySelector('input');
    input.value = duration;
    input.checked = index === 0;
    return input;
  });

  const rows = sessions.map((session, index) => {
    const row = byId('sessions').insertRow();
    const header = document.createElement('th');
    header.scope = 'row';
    header.innerHTML = [
      '<label><input type="checkbox" name="session">',
      '<span class="box"><svg aria-hidden="true"><use href="#check"/></svg></span>',
      '<span class="name"><small></small></span></label>'
    ].join('');
    header.querySelector('.name').prepend(session.name);
    header.querySelector('small').textContent = session.start + '–' + session.end;
    row.append(header);
    const input = header.querySelector('input');
    input.value = index;
    input.checked = true;
    return { row, input, paint: getComputedStyle(row).getPropertyValue('--paint') };
  });

  const starts = startTimes.map((time, index) => {
    const header = document.createElement('th');
    header.scope = 'col';
    header.innerHTML = [
      '<label><input type="radio" name="start"><span class="radio"></span>',
      '<span><b></b><small><span class="long">Ends </span><span class="short">to </span><span class="end"></span></small></span></label>'
    ].join('');
    header.querySelector('b').textContent = time;
    byId('times').append(header);
    const input = header.querySelector('input');
    input.value = time;
    input.checked = index === 0;
    const cells = rows.map(({ row }) => {
      const cell = row.insertCell();
      cell.innerHTML = '<span class="value"></span>';
      return cell;
    });
    const footer = byId('totals').insertCell();
    footer.innerHTML = [
      '<div class="total"><strong></strong>',
      '<span class="flag"><svg width="15" height="15" aria-hidden="true">',
      '<use href="#prize"/></svg>Lowest</span></div>',
      '<div class="bar" aria-hidden="true"></div>'
    ].join('');
    const all = [header, ...cells, footer];
    all.forEach(cell => cell.dataset.col = index);
    return { time, start: minutes(time), input, header, cells, footer, all };
  });

  const copy = byId('copy');
  const manual = byId('manual');
  const message = byId('message');
  let line = '';
  let feedbackTimer;
  let revision = 0;

  function clearFeedback() {
    clearTimeout(feedbackTimer);
    copy.classList.remove('copied');
    byId('copy-text').textContent = 'Copy line';
    message.textContent = '';
    message.className = '';
    manual.hidden = true;
    manual.value = '';
  }

  function drawColumn(option, hasSessions, lowest) {
    const { header, footer, input, total, finish, time } = option;
    const wins = hasSessions && total === lowest;
    option.all.forEach(cell => cell.classList.toggle('chosen', input.checked));
    header.querySelector('.end').textContent = finish;
    input.setAttribute('aria-label', 'Start ' + time + ', ends ' + finish
      + (hasSessions ? ', ' + total + ' clash minutes' : '')
      + (wins ? ', lowest total' : ''));

    const bar = footer.querySelector('.bar');
    bar.replaceChildren();
    option.cells.forEach((cell, index) => {
      const amount = option.amounts[index];
      const included = rows[index].input.checked;
      const value = cell.querySelector('.value');
      value.classList.toggle('positive', amount > 0);
      value.textContent = included ? amount : '–';
      const label = document.createElement('span');
      label.className = amount > 0 ? 'long' : 'visually-hidden';
      label.textContent = included ? ' min' : ' not counted';
      value.append(label);
      if (amount) {
        const segment = document.createElement('span');
        segment.style.width = (amount * 100 / scale) + '%';
        segment.style.backgroundColor = rows[index].paint;
        bar.append(segment);
      }
    });
    const number = footer.querySelector('strong');
    number.textContent = hasSessions ? total : '–';
    if (hasSessions) {
      const unit = document.createElement('small');
      unit.textContent = ' min';
      number.append(unit);
    }
    footer.classList.toggle('lowest', wins);
    footer.querySelector('.flag').hidden = !wins;
    bar.hidden = !hasSessions;
  }

  function render() {
    revision++;
    clearFeedback();
    const duration = Number(lengths.find(item => item.checked).value);
    const counted = sessions.filter((_, i) => rows[i].input.checked);
    const hasSessions = counted.length > 0;
    const options = starts.map(option => {
      const finish = clock(option.start + duration);
      const amounts = intervals.map((interval, index) =>
        rows[index].input.checked ? overlap(option.start, duration, interval) : 0);
      return { ...option, finish, amounts, total: sum(amounts) };
    });
    const lowest = Math.min(...options.map(option => option.total));
    const best = byId('best');
    const preview = byId('preview');
    const choice = options.find(option => option.input.checked);
    byId('count').textContent = counted.length + ' of ' + sessions.length + ' included';
    rows.forEach(({ row, input }) => row.classList.toggle('off', !input.checked));
    options.forEach(option => drawColumn(option, hasSessions, lowest));
    best.parentElement.classList.toggle('empty', !hasSessions);
    copy.disabled = !hasSessions;
    if (!hasSessions) {
      best.textContent = 'Choose at least one session to compare starts.';
      preview.textContent = 'Select a session before copying your chosen time.';
      line = '';
      return;
    }

    const ties = options.filter(option => option.total === lowest).map(option => option.time);
    const times = document.createElement('b');
    times.textContent = ties.join(', ');
    const result = document.createElement('span');
    result.textContent = ' · ' + lowest + ' min';
    if (lowest === 0) best.replaceChildren('No clashes at ', times);
    else best.replaceChildren('Fewest clashes at ', times, result);

    const main = demo + ' · ' + choice.time + '–' + choice.finish + ' · ' + choice.total + ' clash minutes';
    const names = 'Counted sessions — ' + counted.map(session => session.name).join(', ');
    line = main + ' · ' + names;
    const details = document.createElement('span');
    details.textContent = names;
    preview.replaceChildren(main, details);
  }

  document.querySelector('main').addEventListener('change', event => {
    if (event.target.matches('input')) render();
  });
  document.querySelector('table').addEventListener('click', event => {
    const cell = event.target.closest('td[data-col]');
    if (!cell) return;
    const input = starts[Number(cell.dataset.col)].input;
    input.focus({ preventScroll: true });
    input.click();
  });

  // Some local-file browsers expose only the older selection-based copy method.
  function copySelection() {
    manual.value = line;
    manual.hidden = false;
    manual.style.height = 'auto';
    manual.style.height = (manual.scrollHeight + 2) + 'px';
    manual.focus({ preventScroll: true });
    manual.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) {
      manual.hidden = true;
      copy.focus({ preventScroll: true });
    } else {
      message.textContent = 'Copy was blocked. Copy the selected line below manually.';
      manual.scrollIntoView({ block: 'nearest' });
    }
    return copied;
  }

  copy.addEventListener('click', async () => {
    if (!line) return;
    const request = ++revision;
    clearFeedback();
    try {
      await navigator.clipboard.writeText(line);
    } catch {
      if (request !== revision || !copySelection()) return;
    }
    if (request !== revision) return;
    copy.classList.add('copied');
    byId('copy-text').textContent = 'Copied';
    message.className = 'visually-hidden';
    message.textContent = 'Running sheet line copied.';
    feedbackTimer = setTimeout(clearFeedback, 2400);
  });

  render();

  // A sheet of marbled paper made from bands of ink combed through six swirls.
  function marble(canvas) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const { width, height } = canvas;
    const sheet = context.createImageData(width, height);
    const ink = [
      [21, 40, 101], [41, 73, 182], [242, 235, 212], [237, 117, 65],
      [244, 177, 88], [68, 142, 144], [136, 181, 198]
    ];
    const bands = [
      [0, 36], [1, 81], [2, 13], [1, 11], [2, 5], [0, 18],
      [6, 84], [2, 24], [3, 56], [4, 18], [3, 31], [2, 53],
      [1, 38], [0, 11], [1, 108], [2, 9], [1, 20], [0, 17],
      [5, 66], [6, 40], [5, 18], [2, 56], [0, 42], [2, 4],
      [0, 10], [1, 23], [6, 31], [2, 17], [4, 28], [3, 40],
      [2, 27], [1, 58], [2, 11], [0, 22]
    ].flatMap(([colour, n]) => Array(n).fill(ink[colour]));
    const swirls = [
      [.14, .95, .46, -3.7], [.60, .26, .42, 3.6], [1.19, .86, .56, 3.2],
      [1.58, .10, .39, -2.3], [2.26, .59, .49, -4.8], [2.92, .12, .52, 4.7]
    ];
    const { cos, sin, exp } = Math;
    let i = 0;
    let seed = 48;
    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        let x = px / height, y = py / height;
        for (const [cx, cy, radius, spin] of swirls) {
          const dx = x - cx, dy = y - cy;
          const angle = spin * exp(-(dx * dx + dy * dy) / (radius * radius));
          const c = cos(angle), s = sin(angle);
          x = cx + c * dx - s * dy;
          y = cy + c * dy + s * dx;
        }
        const raised = y + .16 * sin(6 * x + y) + .035 * sin(16 * x - 5 * y)
          + .012 * sin(28 * x + 13 * y) + .005 * sin(53 * x - y);
        const position = 10 + raised * .86 + .14 * sin(4 * y + 2 * x);
        const pigment = bands[Math.floor((position % 1) * bands.length)];
        seed = Math.imul(1664525, seed) + 1013904223 | 0;
        const grain = (seed >>> 28) - 7;
        sheet.data[i++] = pigment[0] + grain;
        sheet.data[i++] = pigment[1] + grain;
        sheet.data[i++] = pigment[2] + grain;
        sheet.data[i++] = 255;
      }
    }
    context.putImageData(sheet, 0, 0);
  }
  marble(document.querySelector('canvas'));
})();
