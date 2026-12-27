'use strict';

const {intro, scenes, ending, prompt, agency, rights} = window.story;
const byId = id => document.getElementById(id);
const number = scene => String(scenes.indexOf(scene) + 1).padStart(2, '0');
const sceneFor = id => scenes.find(scene => scene.id === id);
const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><use href="#${name}"/></svg>`;
const photo = scene => `<img src="${scene.src}" width="${scene.width}" height="${scene.height}" alt="${scene.alt}">`;
const sourceLink = (scene, label = scene.credit) =>
  `<a class="source" href="${scene.source}" target="_blank" rel="noopener noreferrer"
      aria-label="${scene.title} 사진 원문, ${scene.credit}, 새 창">${label}${icon('up-right')}</a>`;

// 원본의 왼쪽 위에서 잰 x, y, 가로, 세로. 마지막 두 장은 눈과 수면이 비슷한 높이에 온다.
const details = {
  sand: [157, 153, 684, 513],
  gravel: [180, 148, 608, 836],
  snow: [385, 231, 772, 579],
  mink: [928, 373, 256, 192],
  loon: [474, 331, 544, 408]
};
const thumbnails = {
  sand: [114, 156, 884, 663],
  gravel: [131, 198, 616, 462],
  snow: [356, 200, 800, 600],
  mink: [716, 271, 520, 390],
  loon: [514, 312, 608, 456]
};

function crop(scene, bounds, decorative = false) {
  const [x, y, width, height] = bounds;
  const style = `width:${100 * scene.width / width}%;left:${-100 * x / width}%;top:${-100 * y / height}%`;
  return `<span class="crop" style="--aspect:${width / height}">
    <img src="${scene.src}" width="${scene.width}" height="${scene.height}"
         alt="${decorative ? '' : scene.alt}" style="${style}">
  </span>`;
}

// 확대할 수 없는 사진은 이전 장면 대신 현재 사진의 설명과 원문을 남긴다.
document.addEventListener('error', event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  const box = image.closest('.crop');
  if (!box) return;
  const notice = document.createElement('span');
  notice.setAttribute('role', 'status');
  notice.textContent = image.alt ? '사진을 불러오지 못했어요.' : '사진 없음';
  image.hidden = true;
  box.classList.add('unavailable');
  box.append(notice);
}, true);

function renderScene(scene) {
  return `<section id="${scene.id}" class="scene" aria-labelledby="heading-${scene.id}">
    <figure>
      <button data-open="${scene.id}" aria-haspopup="dialog" type="button"
          aria-label="${scene.title} 사진 가까이 보기" aria-describedby="description-${scene.id}">
        ${photo(scene)}
        <span class="zoom-label">${icon('in')}가까이 보기</span>
      </button>
      <span hidden id="description-${scene.id}">${scene.alt}</span>
      <figcaption>${sourceLink(scene)}</figcaption>
    </figure>
    <div class="narration">
      <div class="chapter">
        <span class="ordinal" aria-hidden="true">${number(scene)}</span>
        <h2 id="heading-${scene.id}">${scene.title}</h2>
      </div>
      <p class="prose">${scene.body}</p>
    </div>
  </section>`;
}

byId('intro').innerHTML = intro.map(line => `<p>${line}</p>`).join('');
byId('land').innerHTML = scenes.slice(0, 3).map(renderScene).join('');
byId('reflections').innerHTML = scenes.slice(3).map(renderScene).join('');
// 문장 사이에서 숨을 고르되, 아주 작은 창에서는 각 구절 안에서도 줄이 바뀐다.
byId('ending').innerHTML = ending.replace(', ', ', <br>').replace('나와 같이', '<span>나와 같이') + '</span>';
byId('prompt').innerHTML = prompt.replace('. ', '. <br>');
byId('credit-info').innerHTML = `${agency}<br>${rights}`;
byId('sources').innerHTML = scenes.map(scene => `<li>
  <span>${number(scene)}</span><span>${scene.title}</span>
  <span>${scene.credit}</span>${sourceLink(scene, '원문')}
</li>`).join('');

// 각 선택지는 사진과 문안을 같은 원고 항목에서 가져온다.
byId('choices').innerHTML = scenes.map(scene => `<label>
  <input type="radio" name="memory" value="${scene.id}" aria-controls="invitation-result">
  ${crop(scene, thumbnails[scene.id], true)}
  <span class="choice-title"><span>${number(scene)}</span>${scene.title}${icon('check')}</span>
</label>`).join('');

const message = byId('message');
const status = document.querySelector('.copy-result');
const choices = Array.from(document.querySelectorAll('input[name="memory"]'));
let selected = null;

function choose(scene) {
  selected = scene || null;
  for (const input of choices) input.checked = input.value === selected?.id;
  status.textContent = '';
  byId('invitation-result').hidden = !selected;
  message.innerHTML = selected ? `
    <h3>${number(scene)} · 「${scene.title}」의 첫마디</h3>
    <p class="words">${scene.firstWords}</p>
    <h4>둘이 해 볼 일</h4>
    <p class="proposal">${scene.walk}</p>` : '';
}

byId('choices').addEventListener('change', event => {
  history.replaceState({...history.state, pick: selected?.id || null}, '', location.href);
  choose(sceneFor(event.target.value));
  history.pushState({pick: selected.id}, '', `#invite-${selected.id}`);
  const result = message.getBoundingClientRect();
  const choicesTop = byId('choices').getBoundingClientRect().top;
  if (result.bottom > innerHeight) {
    const preview = result.bottom - choicesTop < innerHeight ? message : message.querySelector('.words');
    preview.scrollIntoView({block: 'nearest'});
  }
});

byId('copy-message').addEventListener('click', async () => {
  const scene = selected;
  if (!scene) return;
  try {
    await navigator.clipboard.writeText(`${scene.firstWords}\n${scene.walk}`);
    if (selected === scene) status.textContent = '복사했어요.';
  } catch {
    if (selected !== scene) return;
    const range = document.createRange();
    range.selectNodeContents(message);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = '선택된 글을 직접 복사해 주세요.';
  }
});

const dialog = byId('viewer');
const stage = byId('stage');
const prev = byId('prev');
const next = byId('next');
const scale = byId('scale');
const compact = window.matchMedia('(max-width: 42rem) and (orientation: portrait)');
let active = null;
let entire = false;
let opener = null;

function plate(scene, pair) {
  let bounds = details[scene.id];
  if (entire) bounds = [0, 0, scene.width, scene.height];
  else if (!pair && compact.matches) {
    // 작은 창에서 눈과 그 아래의 물을 함께 남긴다.
    if (scene.id === 'mink') bounds = [968, 371, 192, 192];
    if (scene.id === 'loon') bounds = [554, 330, 420, 420];
  }
  const limit = !entire && ['mink', 'loon'].includes(scene.id) ? 820 : scene.width;
  return `<figure class="plate">
    <div class="light-table">
      <button type="button" aria-label="${scene.title} 사진 ${entire ? '가까이 보기' : '전체 보기'}"
          style="--ratio:${bounds[2] / bounds[3]};--limit:${limit}px">
        ${crop(scene, bounds)}
      </button>
    </div>
    <figcaption>${pair ? `${number(scene)} ${scene.title}` : ''}${sourceLink(scene)}</figcaption>
  </figure>`;
}

function renderViewer() {
  const pair = active === 'both';
  const scene = sceneFor(active);
  const action = entire ? `${icon('in')}가까이 보기` : `${icon('lens')}전체 보기`;
  const index = scenes.indexOf(scene);
  const previousPlate = document.activeElement.closest('.plate');
  const focusIndex = previousPlate ? [...stage.children].indexOf(previousPlate) : -1;

  byId('current').innerHTML = pair ? '<span>04 · 05</span> 두 장 나란히 보기' :
    `<span>${number(scene)} / ${String(scenes.length).padStart(2, '0')}</span> ${scene.title}`;
  dialog.classList.toggle('paired', pair);
  dialog.classList.toggle('whole', entire);
  stage.innerHTML = (pair ? scenes.slice(-2) : [scene]).map(item => plate(item, pair)).join('');
  scale.innerHTML = action;
  byId('passage').textContent = pair ? '' : scene.body;
  prev.hidden = next.hidden = pair;
  prev.disabled = index <= 0;
  next.disabled = index >= scenes.length - 1;
  if (focusIndex >= 0) stage.children[focusIndex]?.querySelector('button').focus({preventScroll: true});
  if (dialog.open && (!dialog.contains(document.activeElement) || document.activeElement.disabled)) {
    scale.focus({preventScroll: true});
  }
}

function openViewer(id, full = false) {
  active = id;
  entire = full;
  renderViewer();
  if (!dialog.open) {
    document.documentElement.classList.add('viewing');
    dialog.showModal();
  }
}

function closeViewer() {
  dialog.close();
  document.documentElement.classList.remove('viewing');
  opener?.focus({preventScroll: true});
  stage.replaceChildren();
  active = null;
}

function saveView(method) {
  const hash = `#photo-${active}${entire ? '-full' : ''}`;
  const viewer = method === 'pushState' || Boolean(history.state?.viewer);
  history[method]({viewer, origin: opener?.dataset.open, pick: selected?.id}, '', hash);
}

for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.addEventListener('click', () => {
    opener = trigger;
    openViewer(trigger.dataset.open);
    saveView('pushState');
  });
}

function dismiss() {
  if (history.state?.viewer) {
    history.back();
  } else {
    const target = active === 'both' ? 'reflections' : active;
    history.replaceState({pick: selected?.id}, '', `#${target}`);
    closeViewer();
    byId(target)?.scrollIntoView({block: 'center'});
  }
}

function step(delta) {
  if (active === 'both') return;
  const adjacent = scenes[scenes.indexOf(sceneFor(active)) + delta];
  if (!adjacent) return;
  active = adjacent.id;
  renderViewer();
  saveView('replaceState');
}

function toggleScale() {
  entire = !entire;
  renderViewer();
  saveView('replaceState');
}

scale.addEventListener('click', toggleScale);
stage.addEventListener('click', event => {
  if (event.target.closest('button')) toggleScale();
});
prev.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
byId('dismiss').addEventListener('click', dismiss);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  dismiss();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.classList.contains('light-table')) dismiss();
});
dialog.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  }
});
compact.addEventListener('change', () => {
  if (dialog.open) renderViewer();
});

function sync(initial = false) {
  const match = location.hash.match(/^#photo-([a-z]+)(-full)?$/);
  const pick = location.hash.match(/^#invite-([a-z]+)$/);
  if (match && (match[1] === 'both' || sceneFor(match[1]))) {
    if (initial && history.state?.pick) choose(sceneFor(history.state.pick));
    const original = history.state?.origin || match[1];
    opener = document.querySelector(`[data-open="${original}"]`);
    openViewer(match[1], Boolean(match[2]));
    return;
  }
  if (dialog.open) closeViewer();
  if (pick && sceneFor(pick[1])) {
    choose(sceneFor(pick[1]));
    if (initial) byId('invite').scrollIntoView();
  } else if (initial || Object.hasOwn(history.state || {}, 'pick')) {
    choose(sceneFor(history.state?.pick));
  }
}

if (!history.state) history.replaceState({pick: null}, '', location.href);
sync(true);
window.addEventListener('popstate', () => sync());
