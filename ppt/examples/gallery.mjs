// Five editable slides for a Korean family tour. Reuse three intact public-domain prints.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const { box, createDeck, finish } = await import(path.resolve('tools/engine.mjs'));
const work = path.resolve(process.argv[2]);
assert(work.startsWith(path.resolve('.work') + path.sep));
assert.equal(await fs.realpath(path.dirname(work)), path.dirname(work));
await fs.mkdir(work);
const src = path.resolve('runs/0002/frozen/brief');
const family = 'Noto Serif CJK KR';
const deck = createDeck(family);
const { layout, notes, style } = deck;
const ink = '#102C48', paper = '#FBF6E9', red = '#963B2C';
const [wave, clear, storm] = await Promise.all([
  ['큰 파도', 'DP130155.jpg', 3859, 2594, 'JP1847', 45434],
  ['붉은 후지', 'DP141053.jpg', 3905, 2674, 'JP2960', 55736],
  ['산 아래 소나기', 'DP141054.jpg', 3859, 2636, 'JP2961', 56229],
].map(async ([name, file, w, h, id, item]) => ({
  blob: await fs.readFile(path.join(src, file)), w, h, name,
  ref: '〈' + name + '〉, 뉴욕 메트로폴리탄미술관 ' + id + '. https://www.metmuseum.org/art/collection/search/' + item,
})));
const words = JSON.parse(await fs.readFile('tests/fixtures/gallery_words.json', 'utf8'));
const spoken = [...words.after.slice(0, 5), ...words.before.slice(7)];
const descriptions = [];
function show(slide, work, name, position, region) {
  const alt = spoken[descriptions.length];
  assert(alt && !descriptions.some(item => item.name === name));
  descriptions.push({ name, alt });
  const options = { blob: work.blob, contentType: 'image/jpeg', position, alt };
  if (region) {
    const [x, y, width] = region, height = width * position.height / position.width;
    assert(x >= 0 && y >= 0 && x + width <= work.w && y + height <= work.h);
    options.crop = { left: x / work.w, top: y / work.h, right: 1 - (x + width) / work.w,
      bottom: 1 - (y + height) / work.h };
  } else {
    assert(Math.abs(work.w / work.h - position.width / position.height) < 0.0001);
    options.fit = 'contain';
  }
  const picture = slide.images.add(options);
  picture.name = name;
  picture.lockAspectRatio = true;
}
const talk = (slide, script, ...prints) => notes(slide, script, [
  '가쓰시카 호쿠사이, 《후지산 36경》, 약 1830~1832년. 종이에 먹과 채색으로 찍은 일본 목판화.',
  ...prints.map(print => print.ref),
]);
const title = (size, color, alignment = 'center') => style(size, color, { alignment, bold: true });
const start = layout('첫 단서', {
  Title: [box(62, 235, 564, 190), title(48, ink, 'left')],
  Subtitle: [box(62, 433, 552, 55), style(21, red)],
});
const whole = layout('한 작품', { Title: [box(30, 16, 1220, 68), title(33, paper)] });
const detail = layout('확대', {
  Title: [box(60, 606, 910, 85), title(35, ink, 'left')],
  Caption: [box(970, 630, 252, 53), style(19, red, { alignment: 'right' }), 'body'],
});
const pair = layout('두 작품', { Title: [box(30, 57, 1220, 82), title(35, paper)] });
const caption = x => [box(x, 585, 384, 70), style(21, paper, { alignment: 'center' }), 'body'];
const close = layout('내가 고른 선', {
  Title: [box(30, 48, 1220, 89), title(35, paper)],
  Left: caption(42), Center: caption(448), Right: caption(854),
});

{
  const s = start(paper, { Title: '같은 산이 어디에\n숨었을까요?', Subtitle: '호쿠사이의 《후지산 36경》' });
  show(s, wave, '표지의 흰 모양', box(640, 0, 640, 720), [845, 1050, 960]);
  talk(s, [
    '[0:00~0:30] “호쿠사이의 목판화예요. 나무판에 새긴 그림을 종이에 찍었어요.”',
    '“짙푸른 바탕에 흰 모양이 솟았어요. 위는 둥글고 아래는 넓어요. 뭐가 떠오르나요?”',
    '[5초 기다린다. 답이 나오면 그 표현을 한 번만 되받는다. 답이 없으면 그대로 넘어간다.]',
    '“이제 전체를 볼게요.”',
  ], wave);
}
{
  const s = whole(ink, { Title: '어디가 산꼭대기일까요?' });
  const h = 608, w = h * wave.w / wave.h;
  show(s, wave, '파도와 배가 있는 그림 전체', box((1280 - w) / 2, 88, w, h));
  talk(s, [
    '[0:30~1:15] “큰 파도가 오른쪽으로 휘어요. 아래엔 배가 세 척 있어요.”',
    '“배 옆에 흰 세모가 두 개 있어요. 왼쪽은 크고 오른쪽은 작아요. 어느 쪽이 후지산일까요?”',
    '“혼자 먼저 골라 보세요.” [손을 내리고 9초 기다린다.]',
    '“이제 옆 사람과 답을 나눠 보세요.”',
    '[7초 동안 두 사람이 답을 나눈다. 정답은 잠시 미뤄 둔다.]',
    '“배를 크게 볼게요.”',
  ], wave);
}
{
  const s = detail(paper, { Title: '어느 쪽 세모가 배 뒤에 있나요?', Caption: '〈큰 파도〉 부분' });
  show(s, wave, '배와 두 흰 세모', box(0, 0, 1280, 553), [280, 1100, 2840]);
  talk(s, [
    '[1:15~2:10] “왼쪽 배의 윗선은 큰 세모를 만나면 끊겨요. 오른쪽 배의 윗선은 작은 세모 아래로 쭉 이어져요.”',
    '“어느 쪽 세모가 배 뒤에 있을까요?”',
    '[6초 기다린다. 한 사람이 답을 고르면 이어서 묻는다.]',
    '“어떻게 알았나요?”',
    '[이유를 하나 듣는다. 답이 없으면 두 선을 다시 짚고 아래 설명으로 잇는다.]',
    '“왼쪽은 흰 세모가 배를 가려요. 아래에 물거품이 돌돌 말렸죠. 처음 본 건 이 물결이에요.”',
    '“오른쪽은 배가 세모의 밑을 가려요. 배 뒤의 작은 봉우리가 후지산이에요.”',
  ], wave);
}
{
  const s = pair(ink, { Title: '두 그림에서 다른 점을 찾아볼까요?' });
  for (const [x, print] of [[24, clear], [652, storm]]) {
    const w = 604, h = w * print.h / print.w;
    show(s, print, (x === 24 ? '왼쪽 ' : '오른쪽 ') + print.name + ' 전체', box(x, 391 - h / 2, w, h));
  }
  talk(s, [
    '[2:10~3:15] “같은 후지산이 이번엔 두 그림에 꽉 차요. 왼쪽 산은 붉고, 구름이 길게 뻗어요. 오른쪽 산 아래는 어둡고, 구름이 둥글게 모였어요.”',
    '“가장 기억에 남는 차이가 뭔가요?”',
    '[6초 혼자 생각한다.]',
    '“가족에게 말하거나 손으로 그려 보세요.”',
    '[12초 기다린다.]',
    '[시간이 밀리면 다음 질문과 응답은 건너뛴다.] “한 가족의 이야기를 들어 볼까요?”',
    '[한 가족의 답을 한 문장만 듣는다.]',
    '“오른쪽 그림 아래 붉은 선이 꺾였어요. 번개예요. 세 그림의 선을 가까이 볼게요.”',
  ], clear, storm);
}
{
  const s = close(ink, { Title: '다시 보고 싶은 선을 하나 골라 볼까요?',
    Left: '〈큰 파도〉 부분', Center: '〈붉은 후지〉 부분', Right: '〈산 아래 소나기〉 부분' });
  for (const [i, print, region, name] of [
    [0, wave, [890, 111, 1460], '말려드는 물거품'],
    [1, clear, [1875, 184, 1740], '붉은 비탈의 흰 줄'],
    [2, storm, [2450, 1220, 1290], '꺾이는 붉은 번개'],
  ]) show(s, print, name, box(42 + i * 406, 174, 384, 384), region);
  talk(s, [
    '[3:15~4:00] “왼쪽은 손가락처럼 휜 물거품, 가운데는 비탈을 타고 내리는 흰 줄, 오른쪽은 꺾인 번개예요.”',
    '“어떤 선이 좋았나요? 손끝으로 그리거나 말해 보세요.”',
    '[10초 기다린다. 가까이에서 들은 말과 선의 위치를 짚는다. 답이 없으면 왼쪽의 물거품을 따라 그린다.]',
    '“그 선을 함께 따라가 볼까요?”',
    '[3초 동안 말없이 함께 따라간다.]',
    '“같이 봐 주셔서 고맙습니다.”',
  ], wave, clear, storm);
}
assert.equal(descriptions.length, 8);
const output = path.join(work, 'author');
await finish(deck, output, { explicitTotalSlideCount: 5, layoutArgs: ['--cover-role', 'cover'],
  requiredNativeTableOwnerSlides: [], requiredNativeChartOwnerSlides: [] });
const original = path.join(output, 'out/deck.pptx');
const reduced = path.join(work, 'reduced.pptx');
const save = path.join(work, 'descriptions.json');
const script = 'runs/0003/frozen/draft/scripts/picture_text.py';
const py = (...args) => execFileSync('python3', ['-B', ...args], {encoding: 'utf8'});
py('tools/compact_media.py', original, reduced);
const form = JSON.parse(py(script, reduced));
assert.deepEqual(form.pictures.map(p => p.name), descriptions.map(p => p.name));
form.pictures.forEach((picture, i) => { picture.description = descriptions[i].alt; });
await fs.writeFile(save, JSON.stringify(form, null, 2));
py(script, reduced, '--descriptions', save, '--save-as', path.join(work, 'candidate.pptx'));
execFileSync(process.execPath, ['tools/refinalize.mjs', work, original, family, '12192000,6858000',
  '5', '-', '-', '--review'], { stdio: 'inherit' });
const final = JSON.parse(py(script, path.join(work, 'out/deck.pptx')));
assert.deepEqual(final.pictures, form.pictures);
