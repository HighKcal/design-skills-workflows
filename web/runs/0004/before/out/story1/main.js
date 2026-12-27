'use strict';

const story = window.story;
const scenes = story.scenes;
const get = selector => document.querySelector(selector);
const num = index => String(index + 1).padStart(2, '0');
const icon = (id, css = '') =>
  `<svg class="icon ${css}" aria-hidden="true"><use href="#${id}"/></svg>`;
const photo = (scene, alt = '', id = '') =>
  `<img ${id ? `id="${id}"` : ''} src="${scene.src}" alt="${alt}" width="${scene.width}" height="${scene.height}" draggable="false">`;
const credit = scene => `<a class="credit" href="${scene.source}" target="_blank" rel="noopener noreferrer"
  title="${scene.title} 사진 원문 · ${story.agency}"
  aria-label="${scene.title} 원문, ${scene.credit}, ${story.agency}, 새 창">
  ${scene.credit}${icon('external')}</a>`;

// Small drawings made for the five pauses in the text.
const marks = [
  `<g fill="currentColor" stroke="none" transform="rotate(-19 40 22)">
    <ellipse cx="23" cy="13" rx="4.3" ry="6.4" transform="rotate(-12 23 13)"/>
    <ellipse cx="34" cy="8" rx="4.2" ry="6.4"/>
    <ellipse cx="45" cy="9" rx="4" ry="6.2" transform="rotate(10 45 9)"/>
    <ellipse cx="55" cy="15" rx="4" ry="6" transform="rotate(25 55 15)"/>
    <path d="M29 23Q38 10 47 24C57 33 52 42 44 39Q38 37 32 39C23 41 19 33 29 23Z"/>
    </g>`,
  `<path d="M3 36c19 3 49-7 22-14C-3 14 40 13 50 8Q62 2 44 3M51 27l23-6m-11 3 4-7m-9 8 8 4"/>
    <path stroke-dasharray="1 5" d="M2 42c25-1 43-12 35-17S8 21 21 14 70 9 59 1"/>`,
  `<path d="M40 37C41 19 59 12 75 7 68 19 59 30 47 33M38 37C37 17 18 11 4 7Q13 25 31 32M45 33 68 14M32 31 11 14M38 38l2 4 2-4"/>
    <path d="M59 27l-2-5 8-7m-46 9 3-3 1-5M50 29l2-7M28 26l-1-7"/>`,
  `<path d="M2 22c14-6 22 5 38-1s21 5 37-1M16 15c8-1 14 3 19 1m9 10c6-2 12-1 21 0"/>
    <circle cx="51" cy="9" r="4" fill="currentColor"/><circle cx="51" cy="35" r="3.5" fill="currentColor"/>`,
  `<path d="M2 22c14-6 22 5 38-1s21 5 37-1M16 15c8-1 14 3 19 1m9 10c6-2 12-1 21 0M16 35c6-3 16 1 24-1m-23 5 13 1"/>
    <circle cx="26" cy="8" r="4" fill="currentColor"/>`
];
const drawing = index => `<svg class="drawing" viewBox="0 0 80 44" aria-hidden="true">${marks[index]}</svg>`;

get('.intro-copy').innerHTML = story.intro.map((line, index) => {
  const breaks = [0, line.indexOf('. ') + 2];
  if (index === 0) breaks.push(line.lastIndexOf(', ') + 2);
  const phrases = breaks.map((start, i) => `<span>${line.slice(start, breaks[i + 1])}</span>`);
  return `<p>${phrases.join('')}</p>`;
}).join('');
get('#last-line').textContent = story.ending;
const split = story.prompt.indexOf('. ') + 1;
get('#invitation-lead').textContent = story.prompt.slice(0, split);
get('#prompt').textContent = story.prompt.slice(split).trim();
get('#agency').textContent = `${story.agency} · ${story.rights}`;

scenes.forEach((scene, index) => {
  const chapter = index ? document.createElement('section') : get('.first');
  if (index) {
    chapter.className = 'chapter';
    chapter.id = scene.id;
    get('#chapters').append(chapter);
  }
  chapter.setAttribute('aria-labelledby', `heading-${scene.id}`);
  chapter.insertAdjacentHTML('beforeend', `
    <figure class="plate">
      <button type="button" class="print" data-view="${index}" aria-haspopup="dialog"
        aria-label="${scene.title} 사진 확대" aria-describedby="description-${scene.id}">
        ${photo(scene, scene.alt, `description-${scene.id}`)}
      </button>
      <figcaption>
        ${credit(scene)}
        <button class="text-button detail" data-view="${index}" aria-label="${scene.title} 가까이 보기" aria-haspopup="dialog">
          ${icon('lens')}가까이 보기
        </button>
      </figcaption>
    </figure>
    <div class="prose" ${index ? '' : 'id="sand"'}>
      <div class="folio" aria-hidden="true"><i>${num(index)}</i>${drawing(index)}</div>
      <h2 id="heading-${scene.id}">${scene.title}</h2>
      <p>${scene.body}</p>
      ${index >= 3 ? `<button class="text-button compare" data-view="${index}" data-together aria-haspopup="dialog">
        ${icon('pair')}마지막 두 장 함께 보기</button>` : ''}
    </div>`);

  get('#contents ol').insertAdjacentHTML('beforeend', `
    <li><a href="#${scene.id}">${photo(scene)}<i>${num(index)}</i>${scene.title}${icon('arrow')}</a></li>`);
  get('#sources').insertAdjacentHTML('beforeend', `
    <li><span>${num(index)}&nbsp; ${scene.title}</span>${credit(scene)}</li>`);
  get('.choices').insertAdjacentHTML('beforeend', `
    <button type="button" data-choice="${index}" aria-pressed="false" aria-controls="response"
      aria-label="${num(index)} ${scene.title}">
      <span class="thumbnail">${photo(scene)}</span>
      <span class="choice-name"><i>${num(index)}</i>${scene.title}</span>
    </button>`);
});

// The invitation stays on the reader's device. No external requests or account.
const response = get('#response');
const choices = get('.choices');
choices.addEventListener('click', event => {
  const button = event.target.closest('[data-choice]');
  if (!button) return;
  const index = Number(button.dataset.choice);
  const scene = scenes[index];
  choices.querySelectorAll('button').forEach(choice => {
    choice.setAttribute('aria-pressed', String(choice === button));
  });
  response.innerHTML = `
    <div class="postcard">
      <div class="stamp" aria-hidden="true">${drawing(index)}<span>동네 산책</span></div>
      <h3>첫마디<span class="sr"> · ${scene.title}</span></h3>
      <p class="greeting">“${scene.firstWords}”</p>
      <h3>둘이 해 볼 일</h3>
      <p>${scene.walk}</p>
    </div>`;
  response.scrollIntoView({ block: 'nearest' });
});

const contents = get('#contents');
get('#open-index').addEventListener('click', () => contents.showModal());
contents.addEventListener('click', event => {
  if (event.target.closest('button, a')) {
    contents.close();
    return;
  }
  if (event.target === contents) {
    const rect = contents.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) contents.close();
  }
});

// Fractional coordinates on each uncropped original. Each pair of eyes or
// tracks should fit together in the first enlarged view, even in portrait.
const details = [
  { x: 0.35, y: 0.36, w: 0.38, h: 0.41 },
  { x: 0.45, y: 0.355, w: 0.50, h: 0.28 },
  { x: 0.59, y: 0.608, w: 0.43, h: 0.38 },
  { x: 0.811, y: 0.614, w: 0.22, h: 0.33 },
  { x: 0.579, y: 0.648, w: 0.23, h: 0.43 }
];
const viewer = get('#viewer');
const frames = get('.frames');
const prev = get('#prev');
const next = get('#next');
const together = get('#show-pair');
const fit = get('#fit');
const closeViewer = get('#exit');
let current = 0;
let paired = false;
let step = 3;
let panels = [];
const savedViews = new Map();

// Keep the original images decoded when switching between two details.
const allPanels = scenes.map((scene, index) => {
  const figure = document.createElement('figure');
  figure.innerHTML = `
    <div class="port" tabindex="0" role="region" aria-label="${scene.title}" aria-describedby="pan-tip">
      ${photo(scene, scene.alt)}
    </div>
    <figcaption>
      <span><i>${num(index)}</i> ${scene.title}</span>
      ${credit(scene)}
    </figcaption>`;
  const port = figure.querySelector('.port');
  const image = port.querySelector('img');
  image.decoding = 'sync';
  attachPanning(port);
  image.addEventListener('click', event => {
    if (step) return;
    const rect = image.getBoundingClientRect();
    const locations = [];
    locations[panels.findIndex(panel => panel.index === index)] = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height
    };
    step = 3;
    positionViews(true, locations);
  });
  return { index, figure, port, image };
});

function centerOf(port, target) {
  return {
    x: port.scrollWidth > port.clientWidth ?
      (port.scrollLeft + port.clientWidth / 2) / port.scrollWidth : target.x,
    y: port.scrollHeight > port.clientHeight ?
      (port.scrollTop + port.clientHeight / 2) / port.scrollHeight : target.y
  };
}

function positionViews(reset = false, locations = []) {
  panels.forEach(({ index, port, image }, i) => {
    const scene = scenes[index];
    const target = details[index];
    const where = locations[i] || (reset ? target : centerOf(port, target));
    const sx = port.clientWidth / scene.width;
    const sy = port.clientHeight / scene.height;
    const full = Math.min(sx, sy);
    const detail = Math.min(sx / target.w, sy / target.h, Math.max(1.65, full * 1.5));
    const scale = step <= 3 ?
      full * Math.pow(detail / full, step / 3) : detail * Math.pow(1.4, step - 3);
    image.style.width = Math.floor(scene.width * scale) + 'px';
    image.style.height = Math.floor(scene.height * scale) + 'px';
    port.scrollLeft = where.x * image.offsetWidth - port.clientWidth / 2;
    port.scrollTop = where.y * image.offsetHeight - port.clientHeight / 2;
    port.classList.toggle('draggable', step > 0);
  });
  get('#less').disabled = step === 0;
  get('#more').disabled = step === 6;
  fit.textContent = step ? '전체 보기' : '손끝 보기';
  get('#pan-tip').textContent = step ? '사진을 끌거나 방향키로 움직여 보세요.' : '더 보고 싶은 곳을 눌러 보세요.';
}

function attachPanning(port) {
  let drag;
  port.addEventListener('pointerdown', event => {
    // Stop where the fingertip stops, so the next tap can immediately zoom out.
    if (!event.isPrimary || event.button !== 0 || !step) return;
    port.setPointerCapture(event.pointerId);
    drag = { x: event.clientX + port.scrollLeft, y: event.clientY + port.scrollTop };
  });
  port.addEventListener('pointermove', event => {
    if (!drag || !port.hasPointerCapture(event.pointerId)) return;
    port.scrollLeft = drag.x - event.clientX;
    port.scrollTop = drag.y - event.clientY;
  });
  port.addEventListener('lostpointercapture', () => { drag = null; });
}

function renderViewer(index, pairMode = false) {
  if (viewer.open) {
    savedViews.set(paired ? 'both' : current, {
      step, locations: panels.map(p => centerOf(p.port, details[p.index]))
    });
  } else {
    savedViews.clear();
    step = 3;
  }
  current = index;
  paired = pairMode;
  const prior = savedViews.get(paired ? 'both' : current);
  step = prior?.step ?? (step ? 3 : 0);
  const shown = paired ? [3, 4] : [index];
  get('#view-title').innerHTML = paired ? '마지막 두 장' :
    `<i>${num(index)}</i> ${scenes[index].title}`;
  together.hidden = index < 3 || paired;
  frames.classList.toggle('paired', paired);
  panels = shown.map(i => allPanels[i]);
  panels.forEach(p => { p.figure.querySelector('figcaption span').hidden = !paired; });
  frames.replaceChildren(...panels.map(p => p.figure));
  prev.querySelector('span').textContent = paired ? '04만 보기' : '이전 사진';
  next.querySelector('span').textContent = paired ? '05만 보기' : '다음 사진';
  prev.disabled = !paired && index === 0;
  next.disabled = !paired && index === scenes.length - 1;
  if (!viewer.open) viewer.showModal();
  positionViews(true, prior?.locations);
  const active = document.activeElement;
  if (!viewer.contains(active) || active.disabled || active.hidden) closeViewer.focus();
}

get('#chapters').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (button) renderViewer(Number(button.dataset.view), button.hasAttribute('data-together'));
});
prev.addEventListener('click', () => renderViewer(paired ? 3 : current - 1));
next.addEventListener('click', () => renderViewer(paired ? 4 : current + 1));
together.addEventListener('click', () => renderViewer(current, true));
closeViewer.addEventListener('click', () => viewer.close());
fit.addEventListener('click', () => { step = step ? 0 : 3; positionViews(true); });
get('#less').addEventListener('click', () => { step--; positionViews(); });
get('#more').addEventListener('click', () => { step++; positionViews(); });
window.addEventListener('resize', () => { if (viewer.open) positionViews(true); });
viewer.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const delta = { ArrowRight: [52, 0], ArrowLeft: [-52, 0], ArrowUp: [0, -52], ArrowDown: [0, 52] };
  if (event.key in delta) {
    event.preventDefault();
    const port = event.target.closest('.port') || panels[0].port;
    port.scrollBy(...delta[event.key]);
  }
  if (event.key === '+' || event.key === '=') get('#more').click();
  if (event.key === '-') get('#less').click();
});
