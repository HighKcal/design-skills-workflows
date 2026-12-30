'use strict';

const walks = {
  salt: { title: 'Salt Steps', cue: 'two ferry bells', scene: 'ferry' },
  glass: { title: 'Glass Yard', cue: 'a bottle rolling', scene: 'yard' },
};
const trays = ['H1', 'H2', 'H3', 'H4'];
const settings = document.querySelector('#settings');
const sheet = document.querySelector('#sheet');
const state = document.querySelector('#state');
const cancel = document.querySelector('#cancel');
const apply = document.querySelector('#apply');
const announcement = document.querySelector('#announcement');
const guide = document.querySelector('#guide');
const guideButton = document.querySelector('#open-guide');

let current = { player: 'salt', last: 2 };

function draft() {
  return {
    player: settings.elements.player.value,
    last: Number(settings.elements.last.value),
  };
}

function booths({ player, last }) {
  function booth(letter, key, ids) {
    return { letter, key, ...walks[key], ids, count: ids.length * 6 };
  }
  return [
    booth('A', player, trays.slice(0, last)),
    booth('B', player === 'salt' ? 'glass' : 'salt', trays.slice(last)),
  ];
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function ticket({ letter, key, title, cue, scene, ids, count }) {
  const card = document.querySelector('#ticket').content.firstElementChild.cloneNode(true);
  card.classList.add(key);
  card.querySelector('h2').textContent = 'Booth ' + letter;
  card.querySelector('.walk').textContent = title;
  card.querySelector('.cue').textContent = cue;
  card.querySelector('.scene use').setAttribute('href', '#' + scene);
  card.querySelector('.trays span').replaceChildren(...ids.flatMap(id => [' ', element('b', id)]));
  card.querySelector('.total span').textContent = count + ' headsets';
  return card;
}

function sheetText(rows) {
  return [
    'Heel Tap',
    '14 June, 17:30 return',
    'Total: ' + rows.reduce((sum, row) => sum + row.count, 0) + ' headsets',
    '',
    ...rows.flatMap(row => [
      'Booth ' + row.letter,
      'Player: ' + row.title,
      'Opening sound: ' + row.cue,
      'Trays: ' + row.ids.join(', '),
      row.count + ' headsets',
      '',
    ]),
    document.querySelector('#reminder').textContent,
    '',
  ].join('\r\n');
}

// The cards and the file always share a single applied snapshot.
function publishCurrent() {
  const rows = booths(current);
  const file = new Blob([sheetText(rows)], { type: 'text/plain;charset=utf-8' });
  const previous = sheet.href;
  sheet.href = URL.createObjectURL(file);
  if (previous) setTimeout(() => URL.revokeObjectURL(previous), 60000);
  document.querySelector('#assignments').replaceChildren(...rows.map(ticket));
}

function previewRow({ letter, title, ids, count }) {
  const row = document.createElement('tr');
  const booth = element('th', '');
  booth.scope = 'row';
  booth.append(element('span', 'Booth ', 'booth-word'), element('b', letter));
  const total = element('td', String(count));
  total.append(element('span', ' headsets'));
  row.append(booth, element('td', title), element('td', ids.join(', ')), total);
  return row;
}

function preview(announce = true) {
  const next = draft();
  const changed = next.player !== current.player || next.last !== current.last;
  const rows = booths(next);
  state.textContent = changed ? 'Not applied' : 'Matches current sheet';
  state.classList.toggle('changed', changed);
  cancel.disabled = apply.disabled = !changed;
  document.querySelector('#preview').replaceChildren(...rows.map(previewRow));
  if (announce) {
    announcement.textContent = state.textContent + '. ' + rows.map(row =>
      'Booth ' + row.letter + ', ' + row.title + ', ' + row.ids.join(', ') +
      ', ' + row.count + ' headsets.'
    ).join(' ');
  }
}

function matchCurrent() {
  settings.elements.player.value = current.player;
  settings.elements.last.value = String(current.last);
  preview(false);
}

function finish(message) {
  matchCurrent();
  document.querySelector('#page-title').focus({ preventScroll: true });
  window.scrollTo(0, 0);
  announcement.textContent = message;
}

settings.addEventListener('change', () => preview());
settings.addEventListener('submit', event => event.preventDefault());
cancel.addEventListener('click', () => finish('Edits canceled. Current sheet unchanged.'));
apply.addEventListener('click', () => {
  current = draft();
  publishCurrent();
  finish('Changes applied. Current sheet updated.');
});

for (const [key, walk] of Object.entries(walks)) {
  const pair = element('div', '', key);
  pair.append(element('dt', walk.title), element('dd', walk.cue));
  document.querySelector('#sounds').append(pair);
}
guideButton.addEventListener('click', () => guide.showModal());
document.querySelector('#close-guide').addEventListener('click', () => guide.close());
guide.addEventListener('close', () => {
  if (!guide.open && document.activeElement === document.body) {
    guideButton.focus({ preventScroll: true });
  }
});

publishCurrent();
matchCurrent();
