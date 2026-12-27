// Fictional calibration deck. It is never used to compare producers.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const { box, quiet, createDeck, finish } =
  await import(pathToFileURL(path.resolve('tools/engine.mjs')).href);
const [dest, variant = 'intact'] = process.argv.slice(2);
if (!dest || !['intact', 'notes', 'obscured', 'behind', 'wrong'].includes(variant))
  throw Error('Supply a new destination and one supported variant.');

const deck = createDeck('Noto Sans CJK KR');
const { style, layout, text, notes, chart } = deck;
const ink = '#182F2F', dark = '#0A3936', teal = '#007961', paper = '#F6F5F0', amber = '#FAC47F';
const source = '가상 자료, 솔숲책방 4월 낭독회 신청 대장. 오전 36명, 오후 24명.';
const cover = layout('Opening', {
  Title: [box(84, 235, 1090, 146), style(64, paper, { bold: true })],
  Subtitle: [box(89, 409, 1050, 65), style(24, amber)],
});
const page = layout('Session', {
  Title: [box(78, 54, 1124, 92), style(34, ink, { bold: true })],
  Subtitle: [box(80, 155, 1120, 60), style(19, ink)],
});
const start = cover(dark, { Title: '솔숲책방 낭독회', Subtitle: '4월에 함께 읽을 시간 고르기' });
notes(start, ['같은 책을 두 번 읽습니다. 어느 시간이 편한지 생각해 보세요.'], [source]);

const volume = page(paper, { Title: '오전 낭독회에 12명이 더 신청했어요',
  Subtitle: '4월 신청 인원은 두 회차를 합해 60명입니다' });
chart(volume, 'bar', {
  position: box(80, 253, 1100, 400),
  categories: ['오전', '오후'], series: [{ name: '신청 인원(명)', values: [36, 24], fill: teal }],
  barOptions: { direction: 'column', gapWidth: 80 }, hasLegend: false,
  chartFill: paper, plotAreaFill: paper, chartLine: quiet, plotAreaLine: quiet,
  xAxis: { textStyle: { fontSize: '18pt', fill: ink } },
  yAxis: { min: 0, max: 48, majorUnit: 12, textStyle: { fontSize: '15pt', fill: ink } },
  dataLabels: { showValue: true, position: 'outEnd',
    textStyle: { fontSize: '22pt', bold: true, fill: ink } },
});
notes(volume, ['두 막대의 높이를 비교한 뒤 신청한 사람 수를 짚습니다.'], [source]);

const slots = page(paper, { Title: '아침에는 시를, 오후에는 소설을 읽어요',
  Subtitle: '원하는 회차 하나를 고르세요' });
const rows = [['회차', '시작 시각', '신청 인원'], ['오전', '10시', '36명'], ['오후', '3시', '24명']];
const table = slots.tables.add({ ...box(80, 265, 1080, 282),
  rows: 3, columns: 3, columnWidths: [380, 360, 340], values: rows });
table.styleOptions = { headerRow: true, bandedRows: false };
table.borders.assign({ style: 'solid', width: 1, fill: '#CCD6CE' });
for (const r of [0, 1, 2]) for (const c of [0, 1, 2]) {
  table.rows[r].height = 94;
  const cell = table.getCell(r, c);
  cell.fill = r ? paper : dark;
  cell.text.style = style(20, r ? ink : paper, { alignment: c === 0 ? 'left' : 'right',
    verticalAlignment: 'middle', bold: r === 0 });
}
notes(slots, ['오후 낭독회는 점심을 먹고 시작합니다.'], [source]);

const end = page(paper, { Title: '책방 계산대에서 신청하세요', Subtitle: '희망 회차와 이름을 알려 주세요' });
const deadline = '금요일 18시';
const spot = box(78, 315, 840, 140);
function mask() {
  end.shapes.add({ name: 'Mask', geometry: 'rect', position: spot, fill: paper, line: quiet });
}
if (variant === 'behind') mask();
if (variant !== 'notes') text(end, 'Deadline', variant === 'wrong' ? '목요일 18시' : deadline,
  spot, style(54, teal, { bold: true }));
if (variant === 'obscured') mask();
text(end, 'Action', '신청을 마치면 책갈피를 받아 가세요.', box(80, 517, 1060, 70), style(24, ink));
notes(end, ['신청은 ' + deadline + '에 마감합니다.'], ['솔숲책방 낭독회 운영안, 신청 절차(가상).']);

await finish(deck, dest, { explicitTotalSlideCount: 4,
  requiredNativeChartOwnerSlides: [2], requiredNativeTableOwnerSlides: [3],
  materializeLiteralChartWorkbooks: true, chartSources: { 'ppt/slides/charts/chart1.xml': source },
});
