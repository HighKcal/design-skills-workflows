import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box} = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Diphylleia', dest, {portrait:true});

const blue = '#031D29', paper = '#F7EDDD';
const print = D.layout('한 켤레', {});
const station = D.layout('겨울 역', {});
const greeting = D.layout('인사', {});
const poem = '글은 이 작품을 위해 직접 쓴 원고입니다.';

function credit(slide, ...sources) {
  D.notes(slide, [], sources);
  slide.speakerNotes.text = String(slide.speakerNotes.text).replace(/^Sources(?=\r?\n)/, '출처');
}

async function image(slide, file, title, alt, frame, crop) {
  const blob = await fs.readFile(path.join(brief, file));
  const photo = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
  D.photo(slide, photo, title, alt, frame, crop);
  credit(slide, poem, '사진은 이 작품을 위해 OpenAI ImageGen으로 만든 가상 장면입니다.');
}

async function pair(file, title, alt, crop, line, size) {
  const slide = print(paper, {});
  await image(slide, file, title, alt, box(48, 48, 624, 850), crop);
  D.text(slide, line, line, box(32, 950, 656, 242),
    D.style(size, blue, {alignment:'center', verticalAlignment:'middle'}));
}

async function train(file, title, alt, crop, line) {
  const slide = station(blue, {});
  await image(slide, file, title, alt, box(0, 0, 720, 1280), crop);
  D.text(slide, line, line, box(133, 142, 557, 82),
    D.style(39, paper, {alignment:'left', verticalAlignment:'middle'}));
}

function hello(welcome) {
  const slide = greeting(welcome ? paper : blue, {});
  const ink = welcome
    ? ['#BB160D', '#A8362B', '#805047', '#38525D']
    : ['#FF5F4E', '#FB926F', '#E1B8A9', '#B8CCCE'];
  const sizes = [157, 107, 69, 42];
  for (let i = 0; i < 4; i++) {
    const k = welcome ? 3-i : i;
    const p = sizes[k];
    // 이 서체의 첫 획을 기준으로 크기에 따라 달라지는 글자 여백을 보정한다.
    const frame = box(136 - .11*p, 163 + i*258 - .35*p, 3*p, 1.72*p);
    D.text(slide, (welcome ? '마중 ' : '작별 ') + (i+1), '안녕', frame,
      D.style(p, ink[k], {alignment:'left', verticalAlignment:'middle'}));
  }
  credit(slide, poem);
}

await pair('pair.png', '나란히 놓인 두 짝',
  '눈 결정이 묻은 빨간 벙어리장갑 두 짝이 짙은 청록색 기차 좌석에 손목을 맞대고 있다.',
  [0, 118, 1024], '한 켤레', 108);
await train('glass.png', '창 안쪽의 한 짝',
  '눈 내리는 차창 너머로 흰 줄이 있는 빨간 벙어리장갑 한 짝이 유리 가까이 들려 있다.',
  [80, 0, 864], '한 짝은 기차를 탔다');
hello(false);
await train('platform.png', '승강장의 한 짝',
  '눈 쌓인 승강장에 빨간 벙어리장갑을 낀 손이 보이고 멀리서 기차의 두 불빛이 다가온다.',
  [92, 0, 864], '한 짝은 마중을 나갔다');
hello(true);
await pair('home.png', '한 주머니 속의 두 짝',
  '짙은 외투 주머니 하나에서 빨간 벙어리장갑 두 짝의 흰 줄무늬 손목이 나란히 보인다.',
  [0, 58, 1024], '이제 한 주머니', 54);

await D.save(6);

