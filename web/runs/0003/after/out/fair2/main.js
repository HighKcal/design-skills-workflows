(() => {
  'use strict';

  const {event, day, demo, startTimes, durationsMinutes, sessions} = window.SERVICE_DATA;
  const get = selector => document.querySelector(selector);
  const minutes = clock => {
    const [h, m] = clock.split(':').map(Number);
    return h * 60 + m;
  };
  const clock = time => [Math.floor(time / 60), time % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
  const amount = n => n + ' clash minute' + (n === 1 ? '' : 's');

  function compare(duration, counted) {
    return startTimes.map(start => {
      const begin = minutes(start);
      const end = begin + duration;
      const parts = sessions.map((session, index) => {
        if (!counted[index]) return 0;
        const from = Math.max(begin, minutes(session.start));
        const until = Math.min(end, minutes(session.end));
        return Math.max(0, until - from);
      });
      return {start, end:clock(end), parts, total:parts.reduce((a,b) => a + b, 0)};
    });
  }

  // Fix one scale across every combination of length and session choices.
  const fullest = compare(Math.max(...durationsMinutes), sessions.map(() => true));
  const limit = Math.ceil(Math.max(...fullest.map(item => item.total)) / 15) * 15;
  const percent = n => (n * 100 / limit) + '%';
  const ticks = Array.from({length:limit/15+1}, (_,i) => i*15);

  get('#event').textContent = event;
  get('#day').textContent = day + ' programme';
  get('#durations').innerHTML = durationsMinutes.map((length,i) =>
    `<label><input type="radio" name="duration" value="${length}" ${i ? '' : 'checked'}>
      <span>${length} min</span></label>`).join('');

  get('#starts').insertAdjacentHTML('beforeend', startTimes.map((start,i) =>
    `<th scope="col" role="columnheader">
      <label class="time">
        <input type="radio" name="start" id="slot-${i}" value="${i}" ${i ? '' : 'checked'}>
        <span class="range"><strong>${start}</strong><span class="finish"></span></span>
      </label>
    </th>`).join(''));

  get('.scale').innerHTML = ticks.map(n =>
    `<span style="bottom:${percent(n)}">${n}</span>`).join('');
  get('#totals').insertAdjacentHTML('beforeend', startTimes.map((_,j) =>
    `<td role="cell">
      <label class="plot" for="slot-${j}">
        <span class="track">
          ${ticks.map(n => `<i aria-hidden="true" style="bottom:${percent(n)}"></i>`).join('')}
          <span class="stack" aria-hidden="true"></span>
          <span class="tip"></span>
        </span>
      </label>
    </td>`).join(''));

  get('#sessions').innerHTML = sessions.map((session,i) =>
    `<tr role="row">
      <th scope="row" role="rowheader">
        <label class="session">
          <input type="checkbox" name="session" checked>
          <span class="info"><strong>${session.name}</strong>
            <span class="hours">${session.start}–${session.end}</span>
          </span>
          <span class="swatch swatch-${i}" aria-hidden="true"></span>
        </label>
      </th>
      ${startTimes.map(() => '<td role="cell"></td>').join('')}
    </tr>`).join('');

  const choices = Array.from(document.querySelectorAll('.time'));
  const plots = Array.from(document.querySelectorAll('.plot'));
  const rows = Array.from(document.querySelectorAll('#sessions tr'));
  const line = get('#line');
  const copy = get('#copy');
  const manual = get('#manual');
  const message = get('#message');
  const empty = 'Pick at least one session';
  let revision = 0;
  let timer;

  function resetFeedback() {
    clearTimeout(timer);
    manual.hidden = true;
    copy.querySelector('span').textContent = 'Copy line';
    message.textContent = '';
  }

  function render() {
    revision++;
    resetFeedback();
    const duration = Number(get('[name=duration]:checked').value);
    const selected = Number(get('[name=start]:checked').value);
    const counted = rows.map(row => row.querySelector('input').checked);
    const names = sessions.filter((_, i) => counted[i]).map(session => session.name);
    const active = names.length > 0;
    const results = compare(duration, counted);
    const lowest = Math.min(...results.map(slot => slot.total));
    const best = results.filter(slot => slot.total === lowest).map(slot => slot.start);
    get('.section-title').textContent = active ? 'Clash minutes' : empty;
    get('#chart').classList.toggle('empty', !active);

    results.forEach(({start, end, total, parts}, j) => {
      const low = active && total === lowest;
      const choice = choices[j];
      choice.querySelector('.finish').textContent = end;
      choice.querySelector('input').setAttribute('aria-label',
        start + ' to ' + end + (active ? ', ' + amount(total) + (low ? ', lowest' : '') : ''));
      const plot = plots[j];
      const tip = plot.querySelector('.tip');
      tip.style.bottom = percent(total);
      tip.innerHTML = (low ? '<span class="low"><span aria-hidden="true">★</span> Lowest</span>' : '') +
        (active ? `<span class="number">${total}<small> min</small></span>` : '—');
      plot.querySelector('.stack').innerHTML = parts.map((v,i) => v ?
        `<span class="swatch-${i}" style="height:${percent(v)}"></span>` : '').join('');
    });

    rows.forEach((row,i) => {
      row.classList.toggle('excluded', !counted[i]);
      results.forEach((slot,j) => {
        const value = slot.parts[i];
        const cell = row.cells[j+1];
        cell.classList.toggle('zero', !value);
        cell.innerHTML = counted[i]
          ? value + '<span class="unit"> min</span>'
          : '<span aria-hidden="true">—</span><span class="sr">Excluded</span>';
      });
    });

    const pick = results[selected];
    copy.disabled = !active;
    if (active) {
      const range = document.createElement('strong');
      range.textContent = `${pick.start}–${pick.end}`;
      const divider = document.createElement('span');
      divider.className = 'sr';
      divider.textContent = ' · ';
      const countText = document.createElement('span');
      countText.id = 'counted';
      countText.textContent = 'Counting ' + names.join(', ');
      line.replaceChildren(demo + ' · ', range, ' · ' + amount(pick.total), divider, countText);
    } else {
      line.textContent = 'Select a session to compare times and copy a line.';
    }
    get('#announce').textContent = active ?
      `Lowest at ${best.join(' and ')}, ${amount(lowest)}. Selected ${pick.start} to ${pick.end}, ${amount(pick.total)}.`
      : empty + ' before choosing a demo time.';
  }

  function selectLine(text) {
    manual.value = text;
    manual.hidden = false;
    manual.focus({preventScroll:true});
    manual.select();
    manual.setSelectionRange(0,text.length);
  }

  copy.addEventListener('click', async () => {
    if (copy.disabled) return;
    resetFeedback();
    const ticket = ++revision;
    const text = line.textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (ticket !== revision) return;
      selectLine(text);
      let success = false;
      try { success = document.execCommand('copy'); } catch { /* Keep the selected text. */ }
      if (!success) {
        message.textContent = 'Automatic copy is unavailable. Copy the selected line manually.';
        manual.scrollIntoView({block:'nearest'});
        return;
      }
      manual.hidden = true;
      copy.focus({preventScroll:true});
    }
    if (ticket !== revision) return;
    copy.querySelector('span').textContent = 'Copied!';
    message.textContent = 'Running sheet line copied.';
    timer = setTimeout(resetFeedback, 2300);
  });

  document.addEventListener('change', e => {
    if (e.target.matches('input')) render();
  });
  render();

  // Printed endpaper. Bend adjacent ink ribbons through the same swirls.
  function printEndpaper() {
    const paper = get('#print');
    const colours = ['#2549ad','#f8efd7','#e96841','#efb43f','#1e806f','#162f6d'];
    const ribbons = [[0,24],[1,3],[0,5],[1,3],[5,7],[1,2],[2,14],[1,4],[3,8],
      [1,2],[2,4],[1,9],[4,12],[5,3],[1,3],[4,5],[1,3],[0,13],[5,10],[0,4],
      [1,3],[3,11],[1,6],[2,4],[1,3]];
    function bend(x,y) {
      y += 44*Math.sin(x/77) + 12*Math.sin(x/23) - .16*x + 40;
      x += 21*Math.sin(y/32);
      for (const [cx,cy,r,spin] of [
        [74,41,112,-2.85],[212,158,107,3.56],[318,-17,110,-2.56],
        [475,82,111,3.98],[630,183,101,-3.1],[385,227,64,-2]
      ]) {
        const dx = x-cx, dy = y-cy;
        const a = spin*Math.exp(-(dx*dx+dy*dy)/(r*r));
        x = cx + dx*Math.cos(a) - dy*Math.sin(a);
        y = cy + dx*Math.sin(a) + dy*Math.cos(a);
      }
      return x.toFixed(1) + ' ' + y.toFixed(1);
    }
    let shapes = '';
    let y = -165;
    for (let i = 0; y < 410; i++) {
      const [ink,width] = ribbons[i%ribbons.length];
      let d = 'M';
      for (let x = -220; x <= 850; x += 2.5) d += bend(x,y) + ' ';
      shapes += `<path d="${d}L900 600H-280Z" fill="${colours[ink]}"/>`;
      y += width;
    }
    paper.innerHTML = shapes;
  }
  printEndpaper();
})();
