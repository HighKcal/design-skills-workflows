import path from 'node:path';
import assert from 'node:assert/strict';

const { box, createDeck, finish, quiet } = await import(path.resolve('tools/engine.mjs'));
const dest = process.argv[2];
if (!dest) throw new Error('새 출력 폴더 경로를 지정하세요.');

const family = 'Noto Serif CJK KR';
const deck = createDeck(family);
const { layout, text, style, chart, notes } = deck;
const ink = '#191B2B', stock = '#FBF4E1', accent = '#AD321F', bright = '#FF7048';
const bold = { bold: true };
const cover = layout('표지', {
  Title: [box(62, 229, 1156, 302), style(141, stock, { ...bold, alignment: 'center' })],
  Audience: [box(76, 55, 570, 60), style(22, stock, bold), 'body'],
  Date: [box(564, 593, 640, 62), style(26, stock, { italic: true, alignment: 'right' }), 'date'],
  Venue: [box(76, 593, 445, 62), style(26, stock), 'body'],
});
const sheet = layout('운영 안내', {
  Title: [box(68, 34, 1144, 95), style(44, ink, bold)],
  Subtitle: [box(71, 134, 1138, 55), style(19, ink)],
  Footnote: [box(71, 655, 1138, 34), style(11, ink, { italic: true }), 'footer'],
});
const attendance = [38, 54, 96, 72, 20];
const hours = attendance.map((_, i) => `${18+i}~${19+i}시`);
const sum = list => list.reduce((a, b) => a + b, 0);
const total = sum(attendance), busy = sum(attendance.slice(2, 4));
const share = 100 * busy / total;
assert.equal(share, 60);
const source = '한밤의 인쇄소 운영팀의 2026년 10월 17일 시간대별 입장 기록(가상 자료). 첫 입장만 집계했습니다.';

{
  const page = cover(ink, {
    Title: '한밤의 인쇄소', Audience: '운영진 사전 안내',
    Date: '2027년 10월 16일 토요일', Venue: '모퉁이 활판공방',
  });
  page.placeholders.items.find(s => s.name === 'Title').text.get('밤').color = bright;
  text(page, '사례 구분', '가상 행사', box(850, 61, 354, 46),
    style(17, stock, { alignment: 'right' }));
  notes(page, [
    '입구에서 받은 엽서가 누구의 손을 거쳐 관객에게 돌아오는지 먼저 짚어 봅시다.',
    '입구 두 조가 함께 일할 시간과 각자 모일 곳도 확인해 주세요.',
  ], ['모퉁이 활판공방과 이번 행사는 운영 연습을 위해 설정한 가상 사례입니다.']);
}
{
  const page = sheet(stock, {
    Title: '한 글자 엽서 체험 순서',
    Subtitle: '관객은 18시부터 23시까지 입장하고, 엽서는 자정까지 찾아갈 수 있습니다',
  });
  text(page, '고를 수 있는 활자', '달\n별\n밤', box(66, 227, 208, 460),
    style(98, accent, { ...bold, lineSpacing: 0.89, alignment: 'center' }));
  const stages = [
    ['입구', '엽서와 번호표의 번호를 맞춰 한 쌍씩 건네세요.\n번호표는 엽서를 찾을 때까지 보관해 달라고 안내하세요.'],
    ['활자실', '“달, 별, 밤 중에 어떤 글자를 찍어 볼까요?”\n고른 활자를 틀에 끼워 엽서와 함께 인쇄대로 보내세요.'],
    ['인쇄대', '관객 앞에서 엽서에 한 글자를 찍어 주세요.\n엽서를 건조대에 놓고 관객에게 찾을 시간을 알려 주세요.'],
    ['건조대', '잉크가 마르면 번호표와 엽서의 번호를 맞춰 보세요.\n번호표를 받고 엽서를 봉투에 넣어 건네세요.'],
  ];
  for (const [i, [room, instruction]] of stages.entries()) {
    const y = 222 + i * 115;
    text(page, 'Panel heading', room, box(333, y - 6, 155, 70), style(26, ink, bold));
    text(page, room + ' 안내', instruction, box(500, y, 720, 88), style(18.5, ink));
  }
  notes(page, [
    '번호표와 엽서 한 쌍을 들어 보여 주세요. 관객은 번호표를 보관하고, 체험 담당은 엽서를 받아 인쇄 담당에게 건넵니다.',
    '인쇄 담당은 그날 시험 인쇄한 엽서가 마르는 데 걸린 시간을 기준으로 수령 시각을 안내합니다.',
  ], ['가상 행사 운영안에 따라 관객 한 명당 엽서 한 장을 준비합니다.']);
}
{
  const page = sheet(stock, {
    Title: '20~22시에는 두 조가 입구를 맡습니다',
    Subtitle: `작년 관객 ${total}명 중 ${busy}명(${share}%)이 이 두 시간에 입장했습니다`,
    Footnote: source,
  });
  text(page, 'Panel heading', '2026년 시간대별 입장객 수(명)', box(71, 230, 650, 52), style(19, ink, bold));
  chart(page, 'bar', {
    position: box(60, 286, 702, 330), categories: hours,
    series: [{
      name: '첫 입장객 수(명)', values: attendance, valuesFormatCode: '0',
      fill: ink, line: quiet, points: [2, 3].map(idx => ({ idx, fill: accent, line: quiet })),
    }],
    barOptions: { direction: 'column', grouping: 'clustered', gapWidth: 52, varyColors: false },
    hasLegend: false, chartFill: stock, plotAreaFill: stock, chartLine: quiet, plotAreaLine: quiet,
    xAxis: {
      textStyle: { typeface: family, fontSize: '15pt', fill: ink },
      majorGridlines: null, minorGridlines: null, line: { style: 'solid', width: 1, fill: ink },
    },
    yAxis: { min: 0, max: 115, visible: false, tickLabelPosition: 'none',
      majorGridlines: null, minorGridlines: null, line: quiet },
    dataLabels: {
      showValue: true, showLegendKey: false, showCategoryName: false, showSeriesName: false,
      showBubbleSize: false, showPercent: false, position: 'outEnd',
      numberFormatCode: '0', numberFormatSourceLinked: false,
      textStyle: { typeface: family, fontSize: '20pt', bold: true, fill: ink },
    },
  });
  text(page, 'Panel heading', '올해 입구 교대 제안', box(814, 230, 412, 52), style(19, ink, bold));
  text(page, '두 조가 만나는 시각', '20:00', box(811, 295, 393, 82), style(37, accent, bold));
  text(page, '공동 근무', '1조가 엽서와 번호표를 건네고\n2조가 대기 줄을 안내합니다.', box(813, 380, 417, 92), style(18, ink));
  text(page, '인계 시각', '22:00', box(811, 471, 393, 82), style(37, accent, bold));
  text(page, '교대 후 근무', '2조가 남은 엽서를 넘겨받아\n23시까지 입장을 맡습니다.', box(813, 556, 417, 92), style(18, ink));
  notes(page, [
    '올해도 작년처럼 저녁 여덟 시부터 두 시간 동안 관객이 몰린다고 가정했습니다. 줄이 일찍 길어지면 2조가 도착하는 대로 합류해 주세요.',
    '1조는 교대 전에 마지막으로 나간 번호와 남은 엽서 수를 2조에 알려 주세요.',
  ], [source, `20시부터 두 시간 동안 ${attendance[2]}명과 ${attendance[3]}명이 들어왔습니다. 합계 ${busy}명은 전체 ${total}명의 ${share}%입니다.`]);
}
{
  const page = sheet(stock, {
    Title: '담당별 집결 시각과 장소',
    Subtitle: '현장에 도착하면 운영진 단체 대화방에 이름과 담당을 남겨 주세요',
  });
  const rows = [
    ['담당', '집결 시각', '집결 장소', '도착 후 할 일'],
    ['인쇄', '17:20', '인쇄대', '시험 인쇄를 하고 잉크가 마르는 시간 재기'],
    ['체험', '17:30', '활자실', '활자를 글자별로 나누고 틀 준비하기'],
    ['수령', '17:40', '건조대', '엽서를 번호순으로 놓을 자리와 봉투 준비하기'],
    ['입구 1조', '17:50', '공방 정문', '엽서와 번호표를 짝지어 18시에 문 열기'],
    ['입구 2조', '19:50', '공방 정문', '대기 줄을 확인하고 20시부터 관객 안내하기'],
  ];
  const heights = [59, 76, 76, 76, 76, 76];
  const table = page.tables.add({
    ...box(70, 220, 1140, sum(heights)), rows: rows.length, columns: 4,
    columnWidths: [181, 151, 206, 602], values: rows,
  });
  table.styleOptions = { headerRow: false, firstColumn: false, bandedRows: false, bandedColumns: false };
  const rule = { style: 'solid', fill: '#C3B8A1', width: 1 };
  for (const [i, row] of rows.entries()) {
    table.rows[i].height = heights[i];
    for (let j = 0; j < row.length; j++) {
      const cell = table.getCell(i, j);
      cell.fill = stock;
      cell.anchor = 'center';
      cell.margins = { left: j >= 2 ? 43 : 0, right: 4, top: 1, bottom: 1 };
      cell.borders = { top: quiet, left: quiet, right: quiet, bottom: i === 0 ?
        { style: 'solid', width: 2, fill: ink } : rule };
      cell.text.style = style(i === 0 ? 16 : j === 1 ? 24 : 18, i > 0 && j === 1 ? accent : ink,
        { bold: i === 0 || j < 2, alignment: j === 1 ? 'right' : 'left', verticalAlignment: 'middle' });
    }
  }
  notes(page, [
    '집결 시각에는 이미 담당 장소에 도착해 있어야 합니다. 늦을 때는 도착 예정 시각을 먼저 알려 주세요.',
    '입구 2조는 관객을 안내하기 전 10분 동안 1조와 대기 줄의 위치를 확인합니다.',
  ], ['가상 행사 운영안에서 준비에 필요한 시간을 감안해 정한 집결 시각입니다.']);
}
await finish(deck, dest, {
  materializeLiteralChartWorkbooks: true,
  chartSources: { 'ppt/slides/charts/chart1.xml': source },
  requiredNativeChartOwnerSlides: [3], requiredNativeTableOwnerSlides: [4],
  explicitTotalSlideCount: 4, layoutArgs: ['--cover-role', 'cover'],
});
