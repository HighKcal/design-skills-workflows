'use strict';

// A small fixed set of paper stars and hillside pines, the same on every visit.
function scenery() {
  let seed = 918;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let stars = '';
  for (let i = 0; i < 258; i++) {
    const x = Math.round(1440 * random());
    const y = Math.round(580 * random());
    if ((x > 360 && x < 1080 && y < 285) || y < 75 && (x < 360 || x > 1120)) continue;
    const radius = (.6 + random() * 1.8).toFixed(1);
    stars += '<circle cx="' + x + '" cy="' + y + '" r="' + radius +
      '" fill="currentColor" opacity="' + (.28 + random() * .67).toFixed(2) + '"/>';
  }
  for (const [x, y, size] of [[102,147,12],[341,112,18],[450,57,10],[384,192,9],[194,177,7],
    [229,115,11],[1090,149,13],[1010,60,12],[1332,148,13],[1267,52,8],[1160,77,9]]) {
    stars += '<use href="#spark" x="' + x + '" y="' + y + '" width="' + size + '" height="' + size * 1.36 + '"/>';
  }
  document.querySelector('.stars').innerHTML = stars;
  let trees = '';
  for (let x = -15; x < 1470; x += 12 + Math.round(random() * 15)) {
    const d = Math.min(x, 1440 - x);
    const y = Math.round(272 + Math.min(118,d * .51) + random() * 31);
    const scale = (.61 + random() * .52 + Math.max(0,150-d) / 200).toFixed(2);
    trees += '<use href="#pine" fill="#0a1e39" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')"/>';
  }
  document.querySelector('.forest').innerHTML = trees;
}
scenery();

const acts = [...document.querySelectorAll('.act')];
const dots = [...document.querySelectorAll('.bullets i')];
const plays = acts.map(act => ({
  title: act.querySelector('h2').firstChild.textContent.trim(),
  place: act.querySelector('h2 span').textContent.trim()
}));
let slide = 0;
function changeAct(delta) {
  slide = (slide + acts.length + delta) % acts.length;
  acts.forEach((act, i) => {
    act.classList.toggle('current', slide === i);
    dots[i].classList.toggle('active', slide === i);
  });
  document.getElementById('gallery-status').textContent =
    (slide + 1) + ' / ' + acts.length + ', ' + plays[slide].title + ', ' + plays[slide].place;
}
document.getElementById('previous').addEventListener('click', () => changeAct(-1));
document.getElementById('next').addEventListener('click', () => changeAct(1));
let touch;
const stage = document.querySelector('.acts');
stage.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' && event.isPrimary && matchMedia('(max-width: 700px)').matches) {
    touch = event;
    stage.setPointerCapture(event.pointerId);
  }
});
stage.addEventListener('pointercancel', () => { touch = null; });
stage.addEventListener('pointerup', event => {
  if (!touch || touch.pointerId !== event.pointerId) return;
  const dx = event.clientX - touch.clientX;
  if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(event.clientY - touch.clientY)) {
    changeAct(dx < 0 ? 1 : -1);
  }
  touch = null;
});

const byId = id => document.getElementById(id);
const clock = minutes => [Math.floor(minutes / 60), minutes % 60]
  .map(value => String(value).padStart(2, '0')).join(':');

const lamps = {
  1140: ['노란색', '#ffda54'],
  1180: ['초록색', '#74d292'],
  1220: ['보라색', '#bc95ed']
};
function itinerary() {
  const start = Number(document.querySelector('[name=departure]:checked').value);
  const route = document.querySelector('[name=route]:checked').value;
  const animal = route === 'whale' ? '고래' : '꽃게';
  const [color, fill] = lamps[start];
  const order = route === 'whale' ? plays : [...plays].reverse();
  return {
    route,
    name: animal + '길',
    start: clock(start),
    meeting: clock(start - 10),
    fill,
    lantern: color + ' ' + animal + ' 모양 종이등',
    shows: order.map(({title, place}, i) => ({
      title, place, begin: clock(start + 15 * i), end: clock(start + 15 * i + 10)
    }))
  };
}

function render() {
  const plan = itinerary();
  byId('choice').textContent = plan.start + ' 출발 · ' + plan.name;
  byId('gathering').textContent = plan.meeting + ' 정문에서 만나요';
  byId('marker').textContent = plan.lantern + ' 아래';
  document.querySelector('.lantern').style.color = plan.fill;
  for (const part of ['lamp-form', 'mask-form']) byId(part).setAttribute('href', '#' + plan.route + '-lamp');
  for (const animal of ['whale','crab']) {
    byId('face-' + animal).style.display = animal === plan.route ? '' : 'none';
  }
  const rows = plan.shows.map(show => {
    const item = document.createElement('li');
    const times = document.createElement('span');
    const title = document.createElement('b');
    const place = document.createElement('span');
    times.textContent = show.begin + ' – ' + show.end;
    title.textContent = show.title;
    place.textContent = show.place;
    item.append(times,title,place);
    return item;
  });
  byId('shows').replaceChildren(...rows);
  byId('finish').textContent = plan.shows[2].end + ' 마지막 공연 자리에서 해산해요.';
}

function saveSchedule() {
  const plan = itinerary();
  const contents = [
    '빨랫줄 바다 · 다래울 마을 그림자 축제',
    '2027년 9월 18일 토요일',
    '다래울 옛 분교 운동장',
    '',
    '출발  ' + plan.start + ' · ' + plan.name,
    '만남  ' + plan.meeting + ' · 정문 ' + plan.lantern + ' 아래',
    '',
    ...plan.shows.map(({title, place, begin, end}, index) =>
      (index + 1) + '. ' + begin + ' – ' + end + '  ' + title + ' · ' + place),
    '',
    '공연 사이 이동은 5분이에요.',
    '마지막 공연이 끝나면 그 자리에서 헤어져요.',
    ''
  ].join('\r\n');
  const blob = new Blob(['\uFEFF', contents], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = '빨랫줄바다_20270918_' + plan.start.replace(':', '') + '_' + plan.name + '.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
document.querySelector('.choices').addEventListener('change', render);
byId('save').addEventListener('click', saveSchedule);
render();
