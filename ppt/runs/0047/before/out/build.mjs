import fs from 'node:fs/promises';
import path from 'node:path';
const { photographicDeck, box } = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Diphylleia', dest, {portrait:true});
const night = '#02222F';
const wool = '#9F1A18';
const ivory = '#FFF1DB';
const spread = D.layout('한 켤레', {});
const station = D.layout('겨울역', {});
const words = D.layout('인사', {});
const source = '글 · 이 작품을 위해 직접 쓴 원고';
const credit = '사진 · 이 작품을 위해 OpenAI ImageGen으로 만든 가상 장면';

async function photograph(slide, file, title, alt, frame, crop) {
  const blob = await fs.readFile(path.join(brief, file));
  const image = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
  D.photo(slide, image, title, alt, frame, crop);
  slide.speakerNotes.text = [source, credit].join('\n');
}

function line(slide, name, value, frame, pt, alignment='center') {
  D.text(slide, name, value, frame, D.style(pt, ivory, {alignment}));
}

function greeting(welcome) {
  const slide = words(welcome ? wool : night, {});
  const tones = welcome
    ? ['#FFECD3', '#FEE4C6', '#FFDDBD', '#FCD1AE']
    : [ivory, '#F4EDE3', '#D2E3E7', '#ADCFDF'];
  for (let i=0; i<4; i++) {
    const distance = welcome ? 3-i : i;
    const pt = [191,119,71,42][distance];
    // 네 첫 획을 같은 보폭으로 놓는다. 글꼴의 왼쪽과 위쪽 여백은 크기에 따라 보정한다.
    const x = 67 + 151*distance - .124*pt;
    const y = (welcome ? 104 : 182) + 282*i - .286*pt;
    D.text(slide, '인사 '+(i+1), '안녕', box(x,y,2.84*pt,1.56*pt), D.style(pt,tones[distance]));
  }
  slide.speakerNotes.text = source;
}

const pair = spread(night, {});
await photograph(pair, 'pair.png', '기차 좌석 위의 한 켤레',
  '푸른 좌석에 빨간 털실 벙어리장갑 한 켤레가 손목을 맞대고 있다. 흰 줄이 들어간 두 장갑에 눈송이가 남아 있다.',
  box(48,366,624,816), [0,89,1024]);
line(pair, '제목', '한 켤레', box(26,92,668,213), 126);

const window = station(night, {});
await photograph(window, 'glass.png', '기차 창 안쪽',
  '눈 내리는 역에서 바라본 기차 창. 물방울 맺힌 유리 안쪽에 빨간 벙어리장갑을 낀 손이 들려 있다.',
  box(0,0,720,1280), [60,0,864]);
line(window, '기차', '한 짝은\n기차를 탔다', box(157,147,500,194), 45, 'left');

greeting(false);

const platform = station(night, {});
await photograph(platform, 'platform.png', '승강장의 불빛',
  '눈 덮인 승강장 왼쪽에 밝은색 외투 아래로 빨간 벙어리장갑을 낀 손이 보인다. 오른쪽 멀리 기차의 두 불빛이 다가온다.',
  box(0,0,720,1280), [72,0,864]);
line(platform, '마중', '한 짝은\n마중을 나갔다', box(209,147,449,194), 45, 'right');

greeting(true);

const pocket = spread('#091419', {});
await photograph(pocket, 'home.png', '외투 주머니의 한 켤레',
  '짙은 외투의 한 주머니에 빨간 장갑 두 짝이 함께 꽂혀 있다. 주머니 밖으로 보이는 두 손목의 흰 줄이 거의 이어진다.',
  box(48,98,624,816), [0,146,1024]);
line(pocket, '한 주머니', '이제 한 주머니', box(32,1039,656,126), 58);

await D.save(6);

