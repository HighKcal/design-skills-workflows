// Deliberately controlled diagnostic. No test item or skill comparison is derived from this deck.
import path from 'node:path';
import assert from 'node:assert/strict';

const { box, createDeck, finish } = await import(path.resolve('tools/engine.mjs'));
const [dest, mode] = process.argv.slice(2);
assert(dest && ['all', 'grow', 'replace', 'reverse'].includes(mode));
const deck = createDeck('Noto Sans CJK KR');
const { layout, text, style, notes } = deck;
const paper = '#FFFCF4', ink = '#152F37', signal = '#A82E18', muted = '#41595D';
const bold = { bold: true };
const question = layout('편성 회의', {
  Title: [box(64, 50, 1158, 88), style(41, ink, bold)],
  Subtitle: [box(66, 151, 1152, 64), style(25, muted)],
  Footnote: [box(66, 635, 1148, 44), style(15, muted), 'footer'],
});
const cases = [
  ['한 줄 사연은 언제 방송할까요?', '정오에 도착한 사연입니다. 무엇을 더 확인해야 할까요?',
    '먼저 도착 시각을 확인합니다. 정오에 온 사연은 어느 쪽으로 갈까요?'],
  ['사연을 읽는 데 꼭 2분이 걸린다면요?', '정오에 도착한 이 사연은 어느 방송에 나갈까요?',
    '사연을 읽는 데 2분이 걸린다면 언제 나갈까요? 이유까지 생각해 보세요.'],
];
for (const [index, [title, sub, utterance]] of cases.entries()) {
  const first = index === 0 || mode !== 'replace';
  const second = index === 1 || ['all', 'reverse'].includes(mode);
  const page = question(paper, {
    Title: title, Subtitle: sub, Footnote: '골목 라디오 편성 연습을 위한 가상 규칙',
  });
  const node = (value, x, y, w, result = false) => text(page, value, value, box(x, y, w, 77),
    style(30, result ? signal : ink, { ...bold, alignment: 'center', verticalAlignment: 'middle' }));
  function link(from, to, value, label, down = false, reversed = false) {
    const edge = page.shapes.connect(from, to, {
      kind: 'straight', fromSide: down ? 'bottom' : 'right', toSide: down ? 'top' : 'left',
      line: { style: 'solid', fill: muted, width: 4 },
      [reversed ? 'head' : 'tail']: { type: 'triangle', width: 'lg', length: 'lg' },
    });
    edge.name = value + ' 경로';
    text(page, value + ' 조건', value, label, style(18, ink, {
      alignment: down ? 'left' : 'center', verticalAlignment: 'middle',
    }));
  }
  const length = node('낭독 시간', 511, 260, 242);
  if (first) {
    const arrival = node('도착 시각', 54, 260, 242);
    const later = node('내일 재검토', 54, 493, 242, true);
    link(arrival, length, '정오까지', box(300, 238, 207, 50));
    link(arrival, later, '정오가 지난 뒤', box(198, 387, 280, 53), true);
  }
  if (second) {
    const today = node('오늘 생방송', 955, 260, 275, true);
    const weekend = node('주말 녹음 방송', 460, 493, 344, true);
    link(length, today, '2분 이내', box(757, 238, 194, 50), false, mode === 'reverse');
    link(length, weekend, '2분 초과', box(654, 387, 200, 53), true);
  }
  notes(page, ['“' + utterance + '” 5초간 대답을 기다립니다.'],
    ['골목 라디오 연구용 가상 사례. 정오까지 도착하고 낭독 시간이 2분 이내인 사연은 당일 생방송에 배정한다.']);
}
await finish(deck, dest, {
  explicitTotalSlideCount: cases.length,
});
