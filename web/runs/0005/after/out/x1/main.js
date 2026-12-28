'use strict';

const rods = [
  {cm: 50, hooks: 4},
  {cm: 70, hooks: 6},
  {cm: 90, hooks: 8},
];

const teal = '청록', red = '주홍', left = '왼쪽', right = '오른쪽';
const patterns = [
  {name: '물수제비', slots: [
    [teal, left, 10], [red, right, 20], [red, left, 20], [teal, right, 10],
  ]},
  {name: '물장구', slots: [
    [teal, right, 10], [red, left, 20], [red, right, 20], [teal, left, 10],
  ]},
  {name: '윤슬', slots: [
    [teal, left, 20], [red, right, 10], [red, left, 10], [teal, right, 10],
  ]},
  {name: '여울', slots: [
    [red, right, 10], [teal, right, 20], [teal, left, 20], [teal, right, 20],
  ]},
];
const $ = selector => document.querySelector(selector);
const ink = color => color === teal ? '#00837d' : '#ec542f';
const sign = head => head === left ? 1 : -1;

function miniature(slots) {
  const fish = slots.map(([color, head, cm], i) => {
    const x = 12 + i * 25;
    const y = 1.13 * cm;
    return `<path d="M${x} 0v${y}" stroke="#ad8b5c" stroke-width="1.6"/>
      <use href="#small-fish" color="${ink(color)}"
        transform="translate(${x} ${y - 1}) scale(${sign(head) * .5} .54) translate(-22 0)"/>`;
  });
  return `<svg viewBox="0 0 100 36" aria-hidden="true">${fish.join('')}</svg>`;
}

const check = '<svg class="icon check" viewBox="0 0 24 24" aria-hidden="true"><use href="#tick"/></svg>';
$('#rods').innerHTML = rods.map(({cm, hooks}) => `<label>
  <input type="radio" name="rod" value="${cm}" ${cm === 70 ? 'checked' : ''}>
  <span><b>${cm}cm</b> <small>고리 ${hooks}개</small>${check}</span>
</label>`).join('');
$('#motifs').innerHTML = patterns.map(({name, slots}, i) => `<label>
  <input type="radio" name="pattern" value="${name}" aria-describedby="detail-${i}" ${i === 0 ? 'checked' : ''}>
  <span>${miniature(slots)}<b>${name}</b>${check}</span>
</label>
<span id="detail-${i}" hidden>왼쪽부터 ${slots.map(([color, head, cord]) =>
  `${color} 머리 ${head} 끈 ${cord}cm`).join(", ")}</span>`).join('');

// 창 밖에서 왼쪽부터 읽은 순서를 그림, 수량, 조립 순서와 메모에 함께 쓴다.
function selection() {
  const {name, slots} = patterns.find(pattern => pattern.name === $('input[name="pattern"]:checked').value);
  const {cm, hooks} = rods.find(rod => rod.cm === Number($('input[name="rod"]:checked').value));
  const order = Array.from({length: hooks}, (_, i) => {
    const [color, head, cord] = slots[i % slots.length];
    return {no: i + 1, color, head, cord};
  });
  const fish = [teal, red].map(color => ({
    color,
    label: `${color} 물고기`,
    count: order.filter(entry => entry.color === color).length,
    unit: '마리',
  }));
  const cords = [10, 20].map(length => ({
    label: `${length}cm 끈`,
    count: order.filter(entry => entry.cord === length).length,
    unit: '개',
  }));
  return {name, cm, hooks, order, fish, cords};
}

function describe({no, color, head, cord}) {
  return `${no}번  ${color} 물고기 / 머리 ${head} / 끈 ${cord}cm`;
}

function makeNote({name, cm, hooks, order, fish, cords}) {
  const list = items => items.map(({label, count, unit}) => `${label} ${count}${unit}`);
  return [
    '헤엄집 · 우산천 물고기 발 조립 메모',
    '',
    `무늬  ${name}`,
    `봉 길이  ${cm}cm (고리 ${hooks}개)`,
    '',
    '준비물',
    ...list(fish),
    ...list(cords),
    '',
    '길에서 창을 바라볼 때 왼쪽부터 오른쪽 끝까지',
    '고리마다 끈 하나와 물고기 한 마리씩 달아요.',
    '물고기는 모두 길이 8cm이고 양면이라 뒤집어 머리 방향을 맞출 수 있어요.',
    '',
    ...order.map(describe),
    '',
  ].join('\r\n');
}

let fileURL;
function setDownload(current) {
  const txt = new Blob(['\uFEFF', makeNote(current)], {type: 'text/plain;charset=utf-8'});
  const old = fileURL;
  fileURL = URL.createObjectURL(txt);
  for (const link of document.querySelectorAll('.save')) {
    link.download = `헤엄집_${current.name}_${current.cm}cm_조립메모.txt`;
    link.href = fileURL;
  }
  if (old) URL.revokeObjectURL(old);
}

function paintWindow({name, cm, hooks, order}) {
  // 같은 창에서 봉과 끈의 1cm는 도면 8단위, 물고기의 8cm는 64단위다.
  const scale = 8;
  const width = cm * scale;
  const start = 440 - width / 2;
  const end = start + width;
  const pitch = width / hooks;
  const rod = `
    ${[start + 12, end - 12].map(x => `
      <path d="M${x} 72v72" stroke="#906138" stroke-width="4.6"/>
      <path d="M${x - .7} 72v70" stroke="#efc68a" stroke-width="2"/>
      <circle cx="${x}" cy="73" r="7" fill="url(#brass)" stroke="#705124" stroke-width="1.3"/>
      <path d="M${x - 2} 75l4-4" stroke="#704d28" stroke-width="2"/>
    `).join('')}
    <rect x="${start}" y="141" width="${width}" height="17" rx="7" fill="url(#rod)"/>
    <path d="M${start + 12} 144.8h${width * .33}m14 0h${width * .36}m8 0h${width * .17}"
      stroke="#ffda91" stroke-width="1.5" opacity=".66"/>
    <path d="M${start + 33} 151l${width * .28} -1.2m40 2h${width * .32}" stroke="#85491e" opacity=".56"/>
    ${[start + 12, end - 12].map(x => `
      <path d="M${x - 3} 142v16M${x + 2} 142v16" stroke="#844722" stroke-width="2.7"/>
      <path d="M${x - 1} 142v16" stroke="#f3cc85" stroke-width="1.4"/>
    `).join('')}`;
  const strings = [], tags = [];
  for (const {no, color, head, cord} of order) {
    const x = start + (no - .5) * pitch;
    const length = scale * cord;
    const y = 177 + length;
    const direction = sign(head);
    strings.push(`
      <g transform="translate(${x} 0)">
        <path d="M-4 157q4 27 8 0" stroke="#68431f" stroke-width="4" fill="none"/>
        <path d="M-4 157q4 25 8 0" stroke="#e2ad5b" stroke-width="1.8" fill="none"/>
        <rect x="-6" y="137" width="12" height="26" rx="6" fill="url(#brass)" stroke="#84501c" stroke-width="1"/>
        <path d="M0 174V${y}" stroke="#775532" stroke-width="3.3"/>
        <path d="M-.7 174V${y}" stroke="#ffefbf" stroke-width="1.3" stroke-dasharray="3 2" opacity=".8"/>
        <path d="M-2 171h4m-4 4h4m-4 ${length - 2}h4m-4 4h4" stroke="#85552a" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M0 ${y}q-8 0-7 8m7-8q8 0 7 8" stroke="#74552e" stroke-width="2.7" fill="none"/>
        <use href="#fish" color="${ink(color)}" transform="translate(0 ${y + 23}) scale(${direction * .5} .5) translate(-64 0)"/>
      </g>`);
    tags.push(`
      <path d="M20 0h-40m12-11L-20 0l12 11" fill="none" stroke="#265147" stroke-width="4.5"
        stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y + 58}) scale(${direction} 1)"/>
      <g transform="translate(${x} ${177 + length * .5})">
        <g class="tag">
          <rect x="-42" y="-20" width="84" height="40" rx="12" fill="#fffcec" stroke="#c3bda2" stroke-width="1.5"/>
          <text y="9" text-anchor="middle" font-size="29" font-weight="bold" fill="#3c422f">${cord}<tspan font-size="23">cm</tspan></text>
        </g>
      </g>`);
  }
  $('#hanging').innerHTML = rod + strings.join('');
  $('#measurements').innerHTML = tags.join('');
  $('#view-title').textContent = `길에서 바라본 창, ${name}, 봉 ${cm}cm, 고리 ${hooks}개`;
  $('#view-detail').textContent = '왼쪽부터 ' + order.map(describe).join(', ');
}

function fishIcon(color, head = left) {
  return `<svg viewBox="0 0 128 84" color="${ink(color)}" aria-hidden="true">
    <use href="#fish" transform="translate(64 42) scale(${sign(head)} 1) translate(-64 0)"/>
  </svg>`;
}

function paintTally({cm, name, fish, cords}) {
  $('#chosen').textContent = `${name} · ${cm}cm`;
  const coil = '<svg aria-hidden="true" viewBox="-2 -3 48 28"><use href="#cord"/></svg>';
  $('#tally').innerHTML = fish.concat(cords).map(({color, label, count, unit}) => `
    <div><dt>${color ? fishIcon(color) : coil}${label}</dt><dd><b>${count}</b>${unit}</dd></div>`).join('');
}

function paintGuide({cm, name, hooks, order}) {
  $('#guide-choice').textContent = `${name} · 봉 ${cm}cm · 고리 ${hooks}개`;
  $('#order').innerHTML = order.map(({no, color, head, cord}) => `
    <tr>
      <th scope="row">${no}번</th>
      <td>${fishIcon(color, head)}${color}</td>
      <td><span aria-hidden="true">${head === left ? '←' : '→'}</span> ${head}</td>
      <td>${cord}cm</td>
    </tr>`).join('');
}

function render() {
  const current = selection();
  paintWindow(current);
  paintTally(current);
  paintGuide(current);
  setDownload(current);
}

$('.choices').addEventListener('change', render);
$('#lengths').addEventListener('click', event => {
  const button = event.currentTarget;
  const show = button.getAttribute('aria-checked') === 'false';
  button.setAttribute('aria-checked', String(show));
  $('#window').classList.toggle('measured', show);
});
const dialog = $('dialog');
$('#open-guide').addEventListener('click', () => {
  dialog.showModal();
  dialog.scrollTop = 0;
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

render();
window.addEventListener('pageshow', event => {
  if (event.persisted) render();
});
