(() => {
  'use strict';

  const data = window.SERVICE_DATA;
  const byId = id => document.getElementById(id);
  const minute = value => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const clock = value => [Math.floor(value / 60), value % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
  const overlap = (start, finish, session) =>
    Math.max(0, Math.min(finish, minute(session.end)) - Math.max(start, minute(session.start)));
  const text = (tag, value, cls) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  // Reserve a single scale for every duration and every combination of sessions.
  const maxDuration = Math.max(...data.durationsMinutes);
  const ceiling = Math.max(...data.startTimes.map(time => {
    const start = minute(time);
    return data.sessions.reduce((n, s) => n + overlap(start, start + maxDuration, s), 0);
  }));
  const percent = value => (100 * value / ceiling) + '%';

  byId('event-name').textContent = data.event;
  byId('programme').textContent = data.day + ' programme';
  const words = data.demo.split(' ');
  byId('demo').append(words.slice(0, -1).join(' ') + ' ', text('em', words.at(-1)));

  data.durationsMinutes.forEach((duration, i) => {
    const option = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'duration';
    input.value = duration;
    input.checked = i === 0;
    option.append(input, text('span', duration + ' min'));
    byId('lengths').append(option);
  });

  for (let at = 0; at <= ceiling; at += 5) {
    const tick = text('div', undefined, 'tick');
    tick.style.bottom = percent(at);
    if (at % 15 === 0) {
      tick.append(text('span', at));
      tick.classList.add('major');
    }
    byId('plot').append(tick);
  }

  const columns = data.startTimes.map((time, i) => {
    const th = text('th', undefined, 'slot');
    th.scope = 'col';
    th.id = 'slot-' + i;
    const input = document.createElement('input');
    input.name = 'start';
    input.type = 'radio';
    input.id = 'start-' + i;
    input.checked = i === 0;
    input.value = time;
    const label = document.createElement('label');
    const choice = text('span', undefined, 'choice');
    const end = text('span', undefined, 'end');
    choice.append(input, text('span', time));
    label.append(choice, end);
    th.append(label);
    byId('starts').append(th);

    const graphic = text('label', undefined, 'graphic');
    graphic.htmlFor = input.id;
    const stack = text('span', undefined, 'stack');
    const total = text('span', undefined, 'total');
    graphic.append(total, stack);
    byId('plot').append(graphic);
    return {time, input, th, end, stack, total, graphic};
  });

  const rows = data.sessions.map((session, i) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.id = 'row-' + i;
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = true;
    input.setAttribute('aria-label', session.name);
    const name = text('span', session.name, 'session-name');
    name.append(text('span', session.start + '–' + session.end, 'range'));
    label.append(input, text('span', undefined, 'swatch ink-' + i), name);
    th.append(label);
    tr.append(th);
    const cells = columns.map(column => {
      const cell = document.createElement('td');
      cell.headers = th.id + ' ' + column.th.id;
      tr.append(cell);
      return cell;
    });
    byId('sessions').append(tr);
    return {session, input, tr, cells};
  });

  const copy = byId('copy');
  const notice = byId('notice');
  const line = byId('line');
  let revision = 0;

  function render() {
    revision++;
    const duration = +document.querySelector('input[name="duration"]:checked').value;
    const counted = rows.filter(row => row.input.checked);
    const options = columns.map(({time}) => {
      const start = minute(time);
      const finish = start + duration;
      const minutes = rows.map(({session, input}) => input.checked ? overlap(start, finish, session) : null);
      const sum = minutes.reduce((n, n2) => n + (n2 ?? 0), 0);
      return {time, finish: clock(finish), minutes, sum};
    });
    const lowest = counted.length ? Math.min(...options.map(o => o.sum)) : null;
    const winners = options.filter(o => o.sum === lowest).map(o => o.time);
    const summary = byId('recommendation');
    const summaryText = winners.join(', ');
    if (summary.dataset.current !== [summaryText, lowest].join('/')) {
      summary.dataset.current = [summaryText, lowest].join('/');
      if (winners.length) {
        const times = text('p', undefined, 'best-times');
        winners.forEach((time, i) => {
          if (i) times.append(', ');
          times.append(text('span', time));
        });
        summary.replaceChildren(
          text('h2', 'Lowest total', 'winner'), times,
          text('p', lowest + ' clash minutes', 'count')
        );
      } else {
        summary.replaceChildren(text('h2', 'No sessions selected'),
          text('p', 'Pick at least one session to see the lowest total.', 'empty'));
      }
    }
    byId('toggle').textContent = counted.length ? 'Clear all' : 'Select all';
    rows.forEach(({input, tr}) => tr.classList.toggle('excluded', !input.checked));

    columns.forEach(({time, input, th, end, stack, total, graphic}, col) => {
      const {finish, sum, minutes} = options[col];
      const best = sum === lowest;
      end.textContent = finish;
      const description = counted.length ? sum + ' clash minutes' + (best ? ', lowest total' : '') : 'no sessions selected';
      input.setAttribute('aria-label', time + ' to ' + finish + ', ' + description);
      th.classList.toggle('selected', input.checked);
      graphic.classList.toggle('best', best);
      total.replaceChildren(text('b', counted.length ? sum : '–'));
      if (best) total.prepend(text('span', 'Lowest', 'winner'));
      stack.replaceChildren();
      stack.style.height = percent(sum);

      minutes.forEach((value, s) => {
        const cell = rows[s].cells[col];
        const visible = value === null ? '–' : String(value);
        cell.classList.toggle('selected', input.checked);
        cell.classList.toggle('positive', value > 0);
        cell.replaceChildren(visible, text('span', value === null ? ' excluded' : ' min', 'sr'));
        if (value > 0) {
          const cut = text('span', undefined, 'piece ink-' + s);
          cut.style.height = (100 * value / sum) + '%';
          stack.append(cut);
        }
      });
    });

    const picked = options[columns.findIndex(c => c.input.checked)];
    line.textContent = counted.length ? [
      data.demo, picked.time + '–' + picked.finish, picked.sum + ' clash minutes',
      counted.map(r => r.session.name).join(', ')
    ].join(' · ') : 'Pick at least one session to prepare a line.';
    copy.disabled = !counted.length;
    copy.classList.remove('done');
    copy.querySelector('span').textContent = 'Copy line';
    notice.textContent = '';
  }

  document.querySelector('main').addEventListener('change', render);
  byId('toggle').addEventListener('click', () => {
    const select = rows.every(row => !row.input.checked);
    rows.forEach(row => { row.input.checked = select; });
    render();
  });

  function legacyCopy(value) {
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.className = 'sr';
    field.value = value;
    document.body.append(field);
    try {
      field.focus({preventScroll: true});
      field.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      copy.focus({preventScroll: true});
    }
  }

  copy.addEventListener('click', async () => {
    const version = revision;
    const value = line.textContent;
    let success;
    try {
      await navigator.clipboard.writeText(value);
      success = true;
    } catch {
      if (version !== revision) return;
      success = legacyCopy(value);
    }
    if (version !== revision) return;
    if (success) {
      copy.classList.add('done');
      copy.querySelector('span').textContent = 'Copied';
      notice.textContent = 'Running sheet line copied.';
    } else {
      copy.classList.remove('done');
      copy.querySelector('span').textContent = 'Copy line';
      line.focus();
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(line);
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = 'Clipboard unavailable. Copy the selected line manually.';
    }
  });

  render();

  // Draw paper by pulling bands of ink through two vortices, like a marbling comb.
  // Each swatch and its bar share the same print. Heights come only from the minutes.
  function marbledPaper(palette, rotation, border = false) {
    const canvas = document.createElement('canvas');
    const width = canvas.width = border ? 960 : 320;
    const height = canvas.height = border ? 50 : 480;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    const colors = palette.map(hex => hex.match(/../g).map(pair => parseInt(pair, 16)));
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    let seed = 1234;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = (x - width / 2) / (border ? 190 : width);
        const v = (y - height / 2) / (border ? 190 : width);
        let a = u * cos + v * sin;
        let b = v * cos - u * sin;
        for (let i = 0; i < 2; i++) {
          const cx = i ? -.19 : .14, cy = i ? -.31 : .24;
          const dx = a - cx, dy = b - cy;
          const turn = (i ? 2.9 : -3.8) * Math.exp(-12 * (dx * dx + dy * dy));
          const c = Math.cos(turn), s = Math.sin(turn);
          a = cx + dx * c + dy * s;
          b = cy - dx * s + dy * c;
        }
        b += .17 * Math.cos(7 * a + .1) + .033 * Math.sin(15 * a);
        a += .11 * Math.sin(7 * b + 2) + .035 * Math.sin(14 * b + .2);
        const z = (border ? 3 : 3.8) * (b + .18 * Math.sin(9 * a) + .02 * Math.sin(17 * a));
        const pos = z - Math.floor(z);
        const color = colors[Math.floor(pos * colors.length)];
        seed = (seed * 16807) % 2147483647;
        const grain = (seed / 2147483647 - .5) * 17;
        const index = (y * width + x) * 4;
        for (let j = 0; j < 3; j++) image.data[index + j] = color[j] + grain;
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return 'url(' + canvas.toDataURL() + ')';
  }

  const inks = [
    ['d5482f', 'fa8763', 'ffbc8f', 'a6382d'],
    ['28599f', '6498d1', 'b1c9e1', '203e76'],
    ['de8f15', 'ffbf37', 'ffe393', 'a16310'],
    ['13726b', '62b2a0', 'abdbc3', '124c4b']
  ];
  const sheet = document.documentElement.style;
  inks.forEach(([a,b,c,d], i) => {
    sheet.setProperty('--ink-' + i, marbledPaper(
      [a,a,a,b,b,c,b,a,d,a,a,b,c,c,b,a,a,a,d,a], [.55, -.8, .15, 1.35][i]
    ));
  });
  sheet.setProperty('--edge', marbledPaper([
    '203e76','28599f','6498d1','f9f5e8','de8f15','ffbf37','d5482f','d5482f',
    'ffbc8f','f9f5e8','13726b','13726b','62b2a0','abdbc3','124c4b','203e76'
  ], .38, true));
})();
