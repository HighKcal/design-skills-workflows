import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const [dest, brief, resources] = process.argv.slice(2);
assert(dest && brief && resources);
const { createDeck, finish, box } = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const { layout, style, notes, presentation } = deck;
const cream = '#FFF1D7', carmine = '#AC103D', ink = '#302122';
const inventory = {
  three: [1831, 82, 45727, '황토, 빨강, 파랑 세 색'],
  carmine: [1841, 83, 45728, '카민만 찍은 종이'],
  four: [1846, 84, 45729, '카민을 더한 네 색'],
  black: [1838, 85, 45730, '검정만 찍은 종이'],
  wedding: [1679, 86, 45731, '다섯 판을 찍은 완성본'],
};
const photos = {};
for (const key of Object.keys(inventory)) {
  photos[key] = await fs.readFile(path.join(brief, key + '.jpg'));
}
const colorOrder = 'National Gallery of Art 전시 목록 5~6쪽, 색과 순서. https://www.nga.gov/sites/default/files/2026-12/tinker_tinker_checklist.pdf#page=5';
const blackProcess = 'Rijksmuseum Bulletin 404쪽, 윤곽판에 명암을 더하고 마지막에 검정으로 찍는 과정. https://bulletin.rijksmuseum.nl/article/download/9771/10268/16090#page=13';
function source(key) {
  const [, id, item, label] = inventory[key];
  return label + ' (1958.8.' + id + '). National Gallery of Art, Washington, Rosenwald Collection. CC0. https://www.nga.gov/artworks/' + item + '-noce-de-village-village-wedding';
}
const used = new Map();
const descriptions = [];
function plate(slide, key, position, alt, frame) {
  const [width] = inventory[key];
  const [x, y, w] = frame ?? [0, 0, width];
  const h = w * position.height / position.width;
  const crop = { left: x / width, top: y / 2400, right: 1 - (x + w) / width, bottom: 1 - (y + h) / 2400 };
  assert(Object.values(crop).every(v => v >= 0 && v < 1));
  const picture = slide.images.add({ blob: photos[key], contentType: 'image/jpeg', alt, position, crop });
  picture.lockAspectRatio = true;
  descriptions.push({ slide: presentation.slides.items.length, alt });
  if (!used.has(slide)) used.set(slide, new Set());
  used.get(slide).add(key);
}
function guide(slide, cues, extra = []) {
  notes(slide, cues, [...Array.from(used.get(slide), source), ...extra]);
}
function page(name, slots) {
  const add = layout(name, slots);
  return (background, values) => {
    assert(Object.keys(values).length === Object.keys(slots).length);
    assert(Object.values(values).every(value => !/[.]$/.test(value.trim())));
    return add(background, values);
  };
}
const centered = size => style(size, cream, { bold: true, alignment: 'center' });
const opening = page('결혼식 초대장', {
  Title: [box(730, 171, 525, 364), style(88, cream, { bold: true })],
  Subtitle: [box(735, 595, 505, 70), style(23, cream)],
});
const gathering = page('잔칫날', {
  Title: [box(35, 633, 1210, 81), centered(37)],
});
const pair = page('같은 자리에서 비교하기', {
  Title: [box(14, 632, 608, 82), centered(38)],
  'Panel heading': [box(658, 632, 608, 82), centered(38), 'body'],
});
const ending = page('우리의 판화실', {
  Title: [box(622, 171, 636, 355), style(84, cream, { bold: true })],
  Subtitle: [box(624, 588, 620, 72), style(24, cream)],
});

// The same shoulder and cheek line up across separate impressions.
// Source coordinates are original JPEG pixels. Each frame retains its aspect ratio.
const portraits = {
  three: [511, 1534, 225], four: [521, 1529, 227],
  carmine: [513, 1540, 226], black: [517, 1528, 225], wedding: [475, 1369, 199],
};
const description = {
  three: '세 색으로 찍은 판화에서 신부의 얼굴과 어깨를 확대했다. 옆을 바라보는 신부의 가슴에 파란 리본이 있다.',
  four: '네 색으로 찍은 판화에서 같은 신부의 얼굴부터 파란 리본까지 보인다. 옆 그림과 같은 부분을 비교할 수 있다.',
  carmine: '네 번째 색만 찍은 종이의 같은 부분이다. 진한 분홍 꽃잎과 그 오른쪽 위에 옅은 뺨 모양이 남아 있다.',
  black: '검정만 찍은 신부의 얼굴과 어깨. 눈매와 머리카락, 꽃잎 사이에 검은 선과 그늘이 보인다.',
  wedding: '다섯 판을 모두 찍은 신부의 얼굴과 어깨. 분홍빛 뺨 위로 눈매가 또렷하고 머리카락의 결이 보인다.',
};
function compare(bg, first, second, left, right) {
  const slide = pair(bg, { Title: left, 'Panel heading': right });
  plate(slide, first, box(0, 0, 636, 612), description[first], portraits[first]);
  plate(slide, second, box(644, 0, 636, 612), description[second], portraits[second]);
  return slide;
}
{
  const slide = opening(carmine, { Title: '분홍은\n어디에?', Subtitle: '1785년 〈마을 결혼식〉' });
  plate(slide, 'black', box(0, 0, 668, 720),
    '검정만 찍은 〈마을 결혼식〉 아래쪽을 확대했다. 모자 쓴 아이들 앞에 강아지가 서서 오른쪽을 본다.', [635, 1792, 504]);
  guide(slide, [
    '[0:00~0:13] “결혼식에 강아지도 왔네요. 어디를 보고 있나요?”',
    '[4초 동안 아이들이 강아지의 눈길을 따라가게 둔다.]',
    '“강아지를 따라가 봐요.” [손으로 넘긴다.]',
  ], ['Charles-Melchior Descourtis, Nicolas Antoine Taunay의 그림을 바탕으로 만든 〈마을 결혼식〉(Noce de Village), 1785년.']);
}
{
  const slide = gathering(ink, { Title: '하얀 옷을 입은 신부가 보이나요?' });
  plate(slide, 'three', box(0, 0, 1280, 612),
    '세 색으로 찍은 판화의 아래쪽 잔치 장면. 앞에 강아지와 아이들이 있고 왼쪽 뒤에 흰옷을 입은 신부가 서 있다.', [56, 1498, 1716]);
  guide(slide, [
    '[0:13~0:33] “황토, 빨강, 파랑으로 찍은 판화예요. 강아지 뒤에서 신부를 찾아볼까요?”',
    '[6초 동안 먼저 가리키지 않고 아이들이 찾기를 기다린다.]',
    '“신부를 가까이서 봐요.” [아이들이 찾은 곳을 짚고 넘긴다.]',
  ], [colorOrder]);
}
{
  const slide = compare(ink, 'three', 'four', '세 가지 색', '네 가지 색');
  guide(slide, [
    '[0:33~1:02] “따로 찍은 두 장이에요. 오른쪽엔 색이 하나 더 있어요.”',
    '“오른쪽 그림에서 달라진 곳 하나를 손가락으로 짚어 볼래요?” [8초 동안 아무 곳도 짚지 말고 조용히 기다린다.]',
    '[5초 동안 한 아이의 말을 듣는다. 어려워하면 두 그림의 파란 리본을 먼저 찾아보게 한다.]',
    '“손가락은 그대로!” [오른쪽 그림을 가리지 않고 넘긴다.]',
  ], [colorOrder]);
}
{
  const slide = compare(carmine, 'carmine', 'four', '카민만 찍은 종이', '네 가지 색');
  guide(slide, [
    '[1:02~1:25] “왼쪽은 네 번째 색만 찍은 종이예요. 아까 찾은 자리가 보이나요?”',
    '[6초 동안 두 그림에서 같은 자리를 번갈아 보게 한다. 아이가 짚은 곳부터 확인한다.]',
    '“이 분홍을 카민이라고 해요. 꽃잎에도, 뺨에도 있네요.” [왼쪽과 오른쪽의 꽃잎, 뺨을 차례로 짚고 넘긴다.]',
  ], [colorOrder]);
}
{
  const slide = compare(ink, 'black', 'wedding', '검정만 찍은 종이', '다섯 색을 찍은 판화');
  guide(slide, [
    '[1:25~1:44] “신부의 눈을 찾아보세요.” [4초 동안 검정으로 찍은 눈매와 완성한 판화를 비교하게 한다.]',
    '“이 판화는 검정을 맨 끝에 찍었어요. 선과 그늘이 더해지니 눈매가 또렷하죠?”',
    '[2초 동안 신부의 눈을 짚은 뒤 넘긴다.]',
  ], [blackProcess]);
}
{
  const slide = ending(carmine, { Title: '내가 찍을\n색은?', Subtitle: '고른 색을 옆 사람에게 말해 보세요' });
  plate(slide, 'wedding', box(55, 40, 1679 * 640 / 2400, 640),
    '완성한 〈마을 결혼식〉 전체와 아래 글자. 넓은 하늘 아래 천막과 신부, 아이들과 강아지가 보인다.');
  guide(slide, [
    '[1:44~2:00] “이제 우리 차례예요. 어디에 어떤 색을 찍고 싶어요?”',
    '[4초 동안 각자 한 색을 고르게 한다.]',
    '[5초 동안 가족끼리 답을 나누게 하고 판화 체험을 시작한다.]',
  ]);
}
assert.equal(presentation.slides.items.length, 6);
await fs.mkdir(dest);
const native = path.join(dest, 'native');
await finish(deck, native, { explicitTotalSlideCount: 6, requiredNativeTableOwnerSlides: [], requiredNativeChartOwnerSlides: [] });

// Restore descriptions when the export drops the original picture alt text.
const sourceDeck = path.join(native, 'out', 'deck.pptx');
const script = path.join(resources, 'scripts', 'picture_text.py');
const inventoryOf = pptx => JSON.parse(execFileSync('python3', [script, pptx], { encoding: 'utf8' }));
const reviewed = inventoryOf(sourceDeck);
assert.equal(reviewed.pictures.length, descriptions.length);
let changed = false;
reviewed.pictures.forEach((item, index) => {
  const { slide, alt } = descriptions[index];
  assert.equal(item.slide, slide);
  if (alt !== item.description) changed = true;
  item.description = alt;
});
const candidate = path.join(dest, 'candidate.pptx');
if (changed) {
  const manifest = path.join(native, 'private', 'picture-text.json');
  await fs.writeFile(manifest, JSON.stringify(reviewed, null, 2));
  execFileSync('python3', [script, sourceDeck, '--descriptions', manifest, '--save-as', candidate], { stdio: 'inherit' });
} else {
  await fs.copyFile(sourceDeck, candidate);
}
execFileSync(process.execPath, [path.resolve('tools/refinalize.mjs'), dest, sourceDeck, 'Noto Serif CJK KR',
  '12192000,6858000', '6', '-', '-', '--review'], { stdio: 'inherit' });
assert.deepEqual(inventoryOf(path.join(dest, 'out', 'deck.pptx')).pictures, reviewed.pictures);

