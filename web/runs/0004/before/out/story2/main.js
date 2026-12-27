'use strict';

const { scenes, intro, ending, prompt, agency, rights } = window.story;
const $ = (query, container = document) => container.querySelector(query);
const number = i => String(i + 1).padStart(2, '0');
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const image = (scene, alt = '') =>
  `<img src="${scene.src}" width="${scene.width}" height="${scene.height}" alt="${alt}">`;
const source = scene =>
  `<a class="source" href="${scene.source}" target="_blank" rel="noopener noreferrer"
    aria-label="${scene.credit}, ${agency} 사진 원문 새 창에서 열기">
    <span>${scene.credit}</span>${icon('external')}</a>`;

const index = $('#index');
const viewer = $('#viewer');
const stage = $('.stage');
const photo = $('#photo');
const response = $('#response');
const film = $('.film');
const pair = $('.pair');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

$('#intro').innerHTML = intro.map(line => `<p>${line}</p>`).join('');
$('.ending p').textContent = ending;
const split = prompt.indexOf('. ') + 2;
const questionLine = document.createElement('span');
questionLine.textContent = prompt.slice(split);
$('#question').append(prompt.slice(0, split), questionLine);
$('.sources').textContent = $('#attribution').textContent = `사진 제공  ${agency}  ·  ${rights}`;

scenes.forEach((scene, i) => {
  const section = i ? document.createElement('section') : $('.lead');
  if (i) {
    section.id = scene.id;
    section.className = i === 2 ? 'spread' : 'spread reverse';
    $('#scenes').append(section);
  }
  section.setAttribute('aria-labelledby', 'chapter-' + (i + 1));
  section.insertAdjacentHTML('beforeend', `
    <figure>
      ${image(scene, scene.alt)}
      <figcaption>
        <button class="inspect" aria-label="${scene.title} 사진 크게 보기" aria-haspopup="dialog">
          ${icon('glass')}크게 보기
        </button>
        ${source(scene)}
      </figcaption>
    </figure>
    <div class="copy">
      <h2 id="chapter-${i + 1}"><span class="number">${number(i)}</span>${scene.title}</h2>
      <p>${scene.body}</p>
      <div class="tools">
        <button class="look" aria-label="${scene.title} 손끝이 멎은 곳 확대" aria-haspopup="dialog">
          ${icon('detail')}손끝이 멎은 곳
        </button>
        ${i >= 3 ? `<button class="compare" aria-haspopup="dialog">${icon('switch')}두 사진 번갈아 보기</button>` : ''}
      </div>
    </div>`);
  const inspect = $('.inspect', section);
  inspect.addEventListener('click', () => openViewer(i));
  // A tap on the print carries its point into the large view.
  $('figure img', section).addEventListener('click', event => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    inspect.focus({ preventScroll: true });
    openViewer(i);
    transform(3, frame.left + x * frame.w, frame.top + y * frame.h, frame.sw / 2, frame.sh / 2);
  });
  $('.look', section).addEventListener('click', () => openViewer(i, true));
  $('.compare', section)?.addEventListener('click', () => openViewer(i, false, true));

  const jump = i === 0 ? '#chapter-1' : '#' + scene.id;
  $('ol', index).insertAdjacentHTML('beforeend', `
    <li><a class="jump" href="${jump}">${image(scene)}<em>${number(i)}</em>${scene.title}</a>
    ${source(scene)}</li>`);
  film.insertAdjacentHTML('beforeend', `
    <button aria-label="${number(i)} ${scene.title} 사진">${image(scene)}</button>`);
  if (i >= 3) {
    pair.insertAdjacentHTML('beforeend', `
      <button><em>${number(i)}</em>${scene.title}</button>`);
  }

  const choice = document.createElement('button');
  choice.style.setProperty('--ratio', scene.width / scene.height);
  choice.setAttribute('aria-label', number(i) + ' ' + scene.title + ' 사진 선택');
  choice.setAttribute('aria-pressed', 'false');
  choice.setAttribute('aria-controls', 'response');
  choice.innerHTML = `${image(scene)}
    <span class="check">${icon('tick')}</span>
    <span class="label"><em>${number(i)}</em><span>${scene.title}</span></span>`;
  choice.addEventListener('click', () => {
    $('.choices [aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    choice.setAttribute('aria-pressed', 'true');
    response.innerHTML = `<h3>“${scene.firstWords}”</h3><p>${scene.walk}</p>`;
    response.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  $('.choices').append(choice);
});

$('#open-index').addEventListener('click', () => index.showModal());
document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => button.closest('dialog').close());
});
index.addEventListener('click', e => {
  const bounds = index.getBoundingClientRect();
  const backdrop = e.target === index && (e.clientX < bounds.left || e.clientX > bounds.right ||
    e.clientY < bounds.top || e.clientY > bounds.bottom);
  if (e.target.closest('.jump') || backdrop) index.close();
});

// Each rectangle is described in pixels of the unmodified photograph.
// The last two keep the animal's eye and the water below it in view together.
const details = [
  { x: 425, y: 351, width: 500, height: 360 },
  { x: 509, y: 545, width: 475, height: 490 },
  { x: 735, y: 513, width: 545, height: 365 },
  { x: 1056, y: 465, width: 260, height: 220 },
  { x: 745, y: 539, width: 260, height: 317 }
];
const maxZoom = 10;
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const initialView = () => ({ x: .5, y: .5, zoom: 1, guided: false });
let active = 0;
let comparing = false;
let positions = [];
let frame;
const pointers = new Map();
let moved = false;

function openViewer(i, guided = false, two = false) {
  positions = scenes.map(initialView);
  comparing = two;
  $('.turn').hidden = two;
  pair.hidden = !two;
  positions[i].guided = guided;
  viewer.showModal();
  showPhoto(i);
}

function showPhoto(i) {
  if (i < (comparing ? 3 : 0) || i >= scenes.length) return;
  pointers.clear();
  active = i;
  const scene = scenes[i];
  $('#photo-title').innerHTML = `<em>${number(i)}</em>${scene.title}`;
  photo.alt = scene.alt;
  photo.src = scene.src;
  $('#before').disabled = i === 0;
  $('#after').disabled = i === scenes.length - 1;
  Array.from(film.children).forEach((button, n) => button.setAttribute('aria-current', n === i));
  Array.from(pair.children).forEach((button, n) => button.setAttribute('aria-pressed', n + 3 === i));
  draw();
}

function draw() {
  if (!viewer.open) return;
  const sw = stage.clientWidth;
  const sh = stage.clientHeight;
  if (!sw || !sh) return;
  const scene = scenes[active];
  const fit = Math.min(sw / scene.width, sh / scene.height);
  const current = positions[active];
  if (current.guided) {
    const detail = details[active];
    current.zoom = clamp(Math.min(sw / detail.width, sh / detail.height) / fit, 1, maxZoom);
    current.x = detail.x / scene.width;
    current.y = detail.y / scene.height;
  }
  const w = scene.width * fit * current.zoom;
  const h = scene.height * fit * current.zoom;
  // Center the short side and stop a pan precisely at the photograph's edges.
  const left = w <= sw ? (sw - w) / 2 : clamp(sw / 2 - current.x * w, sw - w, 0);
  const top = h <= sh ? (sh - h) / 2 : clamp(sh / 2 - current.y * h, sh - h, 0);
  current.x = (sw / 2 - left) / w;
  current.y = (sh / 2 - top) / h;
  frame = { w, h, left, top, sw, sh };
  photo.style.width = w + 'px';
  photo.style.transform = `translate(${left}px,${top}px)`;
  const zoomed = current.zoom > 1.001;
  stage.classList.toggle('zoom', zoomed);
  $('#percent').textContent = Math.round(current.zoom * 100) + '%';
  $('#less').disabled = !zoomed;
  $('#more').disabled = current.zoom >= maxZoom;
  $('#fit-button').disabled = !zoomed;
  $('#detail-button').setAttribute('aria-pressed', current.guided);
  $('#explore').textContent = zoomed
    ? '끌어서 이동하고, 사진을 누르면 전체로 돌아갑니다.'
    : '사진에서 더 가까이 보고 싶은 곳을 눌러 보세요.';
}

function resetView() {
  positions[active] = initialView();
  if (comparing) positions[active === 3 ? 4 : 3] = initialView();
  draw();
}

function showDetail() {
  if (positions[active].guided) return resetView();
  positions[active].guided = true;
  if (comparing) positions[active === 3 ? 4 : 3].guided = true;
  draw();
}

function transform(zoom, fromX, fromY, toX = fromX, toY = fromY) {
  const current = positions[active];
  const limited = clamp(zoom, 1, maxZoom);
  const ratio = limited / current.zoom;
  current.guided = false;
  current.x = (fromX - frame.left + (frame.sw / 2 - toX) / ratio) / frame.w;
  current.y = (fromY - frame.top + (frame.sh / 2 - toY) / ratio) / frame.h;
  current.zoom = limited;
  draw();
}

function changeZoom(multiplier, x = frame.sw / 2, y = frame.sh / 2) {
  transform(positions[active].zoom * multiplier, x, y);
}

function pan(dx, dy) {
  transform(positions[active].zoom, 0, 0, dx, dy);
}

new ResizeObserver(draw).observe(stage);
$('#more').addEventListener('click', () => changeZoom(1.5));
$('#less').addEventListener('click', () => changeZoom(1 / 1.5));
$('#fit-button').addEventListener('click', resetView);
$('#detail-button').addEventListener('click', showDetail);
$('#before').addEventListener('click', () => showPhoto(active - 1));
$('#after').addEventListener('click', () => showPhoto(active + 1));
Array.from(film.children).forEach((b, i) => b.addEventListener('click', () => showPhoto(i)));
Array.from(pair.children).forEach((b, i) => b.addEventListener('click', () => showPhoto(i + 3)));
viewer.addEventListener('close', () => pointers.clear());

function localPoint(event) {
  const bounds = stage.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function gesture() {
  const [a,b] = pointers.values();
  if (!b) return { ...a, distance: 1 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  };
}

stage.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointers.size >= 2) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, localPoint(event));
  moved = pointers.size > 1;
});

stage.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId)) return;
  const before = gesture();
  const point = localPoint(event);
  if (!moved && Math.hypot(before.x - point.x, before.y - point.y) < 5) return;
  moved = true;
  pointers.set(event.pointerId, point);
  const after = gesture();
  transform(positions[active].zoom * after.distance / before.distance,
    before.x, before.y, after.x, after.y);
});

stage.addEventListener('pointerup', event => {
  if (!pointers.delete(event.pointerId) || moved) return;
  const { x,y } = localPoint(event);
  if (x < frame.left || x > frame.left + frame.w || y < frame.top || y > frame.top + frame.h) return;
  if (positions[active].zoom > 1) resetView();
  else transform(3, x, y, frame.sw / 2, frame.sh / 2);
});
stage.addEventListener('lostpointercapture', event => pointers.delete(event.pointerId));
stage.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const { x,y } = localPoint(event);
  changeZoom(Math.exp(-clamp(event.deltaY, -150, 150) * .0035), x, y);
}, { passive: false });

viewer.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  if (key === '+' || key === '=') changeZoom(1.5);
  else if (key === '-') changeZoom(1 / 1.5);
  else if (key === '0') resetView();
  else if (key === 'ArrowLeft') event.shiftKey ? pan(55, 0) : showPhoto(active - 1);
  else if (key === 'ArrowRight') event.shiftKey ? pan(-55, 0) : showPhoto(active + 1);
  else if (key === 'ArrowUp') pan(0, 55);
  else if (key === 'ArrowDown') pan(0, -55);
  else return;
  event.preventDefault();
});
