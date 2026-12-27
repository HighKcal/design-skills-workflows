(() => {
  'use strict';

  const article = window.ARTICLE_DATA;
  const { rehearsal: rehearsals, puppets, openingDistanceCm } = article;
  const opening = rehearsals.find(row => row.lampToScreenCm === openingDistanceCm);
  const ceiling = Math.max(...rehearsals.flatMap(row => Object.values(row.shadowHeightCm)));
  const $ = selector => document.querySelector(selector);
  const percent = cm => cm * 100 / ceiling + '%';
  const signed = cm => (cm >= 0 ? '+' : '') + cm + 'cm';

  for (const key of ['magazine', 'byline', 'series', 'intro', 'setup', 'castingRule', 'note']) {
    $('#' + key).textContent = article[key];
  }
  $('#closing').textContent = article.closing.slice(article.closing.indexOf('?') + 1).trim();

  // Each cutout touches the top edge and the floor of a 100-unit drawing.
  const drawings = {
    rabbit: {
      width: 76,
      art: `
        <path d="M25 43Q8 23 11 5Q12 0 17 0Q26 0 34 34L35 39 38 39Q39 1 51 1Q67 1 50 41Q63 47 57 58Q54 65 46 66L47 68Q56 73 61 64Q63 58 67 60Q74 62 68 72Q63 79 51 78L59 88Q57 90 49 91L50 94Q60 93 60 98Q60 100 56 100H44Q41 100 42 92H33L31 99Q29 100 27 100H17Q13 100 14 97Q15 93 25 94L25 90Q18 90 14 86L23 75Q14 79 9 72Q3 65 7 62Q11 59 14 65Q17 70 27 67Q15 63 15 54Q15 46 25 43Z"/>
        <circle cx="16" cy="82" r="7"/>
        <g class="holes">
          <path d="M28 39Q11 10 17 7Q21 5 31 36ZM42 36Q46 7 51 7Q55 10 46 37Z"/>
          <ellipse cx="34" cy="50" rx="2" ry="2.7"/><ellipse cx="48" cy="49" rx="2" ry="2.7"/>
          <path d="M38 54Q42 52 46 54L42 57Z"/>
          <path d="M42 56Q43 61 47 58M42 56Q42 61 37 59" fill="none" stroke="var(--light)" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M26 57l2-2m0 3 2-2" stroke="var(--light)" stroke-width="1"/>
          <path d="M31 67Q35 66 39 69Q43 66 47 67L45 73Q41 73 39 70Q35 74 32 73Z"/>
          <circle cx="39" cy="77" r="1.4"/>
          <path d="M24 84Q37 89 52 85" fill="none" stroke="var(--light)" stroke-width="1.7"/>
        </g>`
    },
    cat: {
      width: 77,
      art: `
        <path d="M24 32 25 3Q25 0 27 0Q30 0 41 12Q48 9 55 12L68 1Q71 0 71 4L70 33Q72 43 63 47L55 50Q62 57 68 50Q73 47 75 51Q78 59 66 63Q62 65 59 63L63 82L60 84 61 92Q72 92 72 98Q72 100 68 100H55Q52 100 52 86L43 87 41 96Q41 100 39 100H25Q22 100 23 96Q25 92 34 92V84Q18 85 9 76Q-2 65 4 49Q6 42 12 45Q16 47 13 54Q7 71 30 74L33 63Q19 68 18 59Q19 54 24 55Q32 58 37 49Q20 46 24 32Z"/>
        <path d="M27 32 13 29M26 36 12 38M66 32 76 29M65 35 76 38" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        <g class="holes">
          <path d="m29 8 8 8-8 4ZM67 8 60 16 67 20Z"/>
          <ellipse cx="36" cy="28" rx="2.3" ry="3.3"/><ellipse cx="55" cy="28" rx="2.3" ry="3.3"/>
          <path d="M41 32H49L45 36Z"/>
          <path d="M45 35Q45 41 51 38M45 35Q45 41 39 38" fill="none" stroke="var(--light)" stroke-width="1.7" stroke-linecap="round"/>
          <path d="M37 50 55 50 52 54 40 54Z"/>
          <circle cx="46" cy="57" r="2"/>
          <use href="#spark" transform="translate(46 70) rotate(9) scale(.74)"/>
          <path d="m6 55 5 1M5 61l5-1m-3 7 4-2" fill="none" stroke="var(--light)" stroke-width="1.8"/>
        </g>`
    },
    chick: {
      width: 62,
      art: `
        <path d="M14 49Q6 38 11 25Q14 16 24 14Q13 7 17 4Q21 1 28 10Q25 0 30 0Q35 0 34 10Q42 2 45 7Q47 10 38 14Q56 18 56 36Q56 46 51 50Q53 58 52 65L57 61Q59 72 50 75Q48 82 40 84L41 94Q51 91 53 96Q55 100 51 100H38Q36 100 36 97L35 86H25L23 95Q22 100 20 100H6Q2 99 5 96Q8 93 18 94L19 84Q5 79 6 65Q6 57 14 49Z"/>
        <path d="M13 34 1 40 14 44Z"/>
        <g class="holes">
          <ellipse cx="22" cy="31" rx="2.6" ry="3.5"/><ellipse cx="40" cy="31" rx="2.6" ry="3.5"/>
          <path d="M24 37 31 41 22 44 17 41Z"/>
          <path d="M18 50Q30 54 47 50L46 54Q30 58 19 54Z"/>
          <path d="M37 61Q40 69 50 65Q48 73 41 71Q40 76 35 74Q28 72 29 65" stroke="var(--light)" fill="none" stroke-width="2.3" stroke-linecap="round"/>
          <path d="m42 41 3-4m0 5 3-4" stroke="var(--light)" stroke-width="1.4" fill="none"/>
        </g>`
    }
  };

  const cutout = id => {
    const { width, art } = drawings[id];
    return `<svg class="cutout" viewBox="0 0 ${width} 100" aria-hidden="true" focusable="false">${art}</svg>`;
  };

  for (let cm = 0; cm <= ceiling; cm += 5) {
    $('.ruler').insertAdjacentHTML('beforeend', `
      <div class="gridline" style="bottom:${percent(cm)}"><span>${cm}</span></div>`);
  }

  const actors = puppets.map(puppet => {
    const { id, name, heightCm, distanceFromScreenCm } = puppet;
    const start = opening.shadowHeightCm[id];
    $('#actors').insertAdjacentHTML('beforeend', `
      <div class="lane" style="--start:${percent(start)}">
        <div class="reference"></div>
        <div class="height-marker"></div>
        <div class="shadow">${cutout(id)}</div>
        <div class="gain"></div>
        <div class="value"></div>
      </div>`);
    $('#readings').insertAdjacentHTML('beforeend', `
      <div class="reading">
        <strong class="name">${name}</strong><span class="sr-only current"></span>
        <div class="comparison">
          <span class="sr-only">처음 키 </span><span class="initial">${start}cm</span>
          <span class="sr-only">자란 길이 </span><span class="difference"></span>
        </div>
      </div>`);
    $('.rail').insertAdjacentHTML('beforeend', `
      <div class="position ${id}">
        <div class="miniature" style="--size:${heightCm}">${cutout(id)}</div>
        <strong>${name}</strong>
        <span><span class="sr-only">막에서 </span>${distanceFromScreenCm}cm</span>
        <span>키 ${heightCm}cm</span>
      </div>`);
    return {
      ...puppet, start, lane: $('#actors').lastElementChild, reading: $('#readings').lastElementChild
    };
  });

  function display(row) {
    const { lampToScreenCm: distance, shadowHeightCm: heights } = row;
    const tallest = Math.max(...Object.values(heights));
    const stars = [];
    for (const { id, name, start, lane, reading } of actors) {
      const cm = heights[id];
      const gain = cm - start;
      if (cm === tallest) stars.push(name);
      lane.style.setProperty('--now', percent(cm));
      lane.style.setProperty('--extra', percent(gain));
      lane.classList.toggle('grown', gain > 0);
      lane.classList.toggle('lead', cm === tallest);
      lane.querySelector('.value').innerHTML = `${cm}<small>cm</small>`;
      reading.querySelector('.current').textContent = ` 그림자 키 ${cm}cm. `;
      reading.querySelector('.difference').textContent = signed(gain);
    }
    const subjects = stars.join('와 ');
    const verdict = stars.length === 1
      ? `${subjects}가 ${tallest}cm로 오늘 밤 거인이에요!`
      : `${subjects}가 ${tallest}cm로 함께 거인이에요!`;
    $('#cast').innerHTML = `<span class="sr-only">조명 ${distance}cm. </span><span class="phrase">“${verdict}”</span>`;
  }

  for (const row of rehearsals) {
    const distance = row.lampToScreenCm;
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="distance" value="${distance}" aria-label="${distance}cm">
      <span class="ticket" aria-hidden="true">${distance}<small>cm</small></span>`;
    const radio = label.querySelector('input');
    radio.checked = row === opening;
    radio.addEventListener('change', () => { if (radio.checked) display(row); });
    $('.stops').append(label);
  }
  display(opening);
})();
