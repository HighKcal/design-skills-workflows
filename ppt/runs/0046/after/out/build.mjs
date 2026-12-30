import fs from 'node:fs/promises';
import path from 'node:path';
const { photographicDeck, box } = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Diphylleia', dest, { portrait:true });
const paper = '#FFF0D5';
const wool = '#A31019';
const night = '#042534';
const page = D.layout('인사',{});
const ends = D.layout('한 켤레',{});
const station = D.layout('기차역',{});
const poemCredit = '글은 이 작품을 위해 직접 쓴 원고입니다.';
const photoCredit = '사진은 이 작품을 위해 OpenAI ImageGen으로 만든 가상 장면입니다.';

async function picture(slide, file, name, alternative, frame, crop) {
  const blob = await fs.readFile(path.join(brief, file));
  const source = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
  D.photo(slide, source, name, alternative, frame, crop);
  slide.speakerNotes.text = [poemCredit,photoCredit].join('\n');
}

function verse(slide, name, words, frame, size, color, alignment='center') {
  D.text(slide,name,words,frame,D.style(size,color,{alignment,verticalAlignment:'middle'}));
}

function greetings(departure) {
  const slide = page(departure ? night : wool,{});
  const shades = departure ? ['#FFF2D8','#D0E1DE','#ACCFD8','#93B8C4'] : ['#FFF3DC','#FFE5B7','#FFD6AB','#FBC49F'];
  for (let i=0; i<4; i++) {
    const k = departure ? i : 3-i;
    const size = 168 - 42*k;
    const left = 46 + 170*k;
    const top = (departure ? 192 : 115) + 279*i - .30*size;
    verse(slide,'인사 '+(i+1),'안녕',box(left,top,3*size,1.68*size),size,shades[k],'left');
  }
  slide.speakerNotes.text = poemCredit;
}

const pair = ends(paper,{});
await picture(pair,'pair.png','좌석 위의 한 켤레',
  '짙푸른 기차 좌석에 흰 줄무늬가 있는 빨간 벙어리장갑 두 짝이 손목을 맞대고 놓여 있다.',
  box(0,328,720,952),[0,172,1024]);
verse(pair,'제목','한 켤레',box(20,33,680,234),136,wool);

const glass = station(night,{});
await picture(glass,'glass.png','창 안의 한 짝',
  '눈이 쌓인 기차 창문 안쪽으로 빨간 벙어리장갑을 낀 손이 올라와 있다.',
  box(0,0,720,1280),[64,0,864]);
verse(glass,'기차 안','한 짝은\n기차를 탔다',box(180,108,490,218),52,paper,'left');

greetings(true);

const platform = station(night,{});
await picture(platform,'platform.png','승강장의 한 짝',
  '눈 내리는 승강장에서 외투 소매 아래로 빨간 벙어리장갑이 보이고 멀리 기차 불빛이 두 점 비친다.',
  box(0,0,720,1280),[43,0,864]);
verse(platform,'기차 밖','한 짝은\n마중을 나갔다',box(170,108,490,218),52,paper,'right');

greetings(false);

const pocket = ends(paper,{});
await picture(pocket,'home.png','주머니 속의 한 켤레',
  '눈이 묻은 짙은 외투 한 주머니 위로 흰 줄이 든 빨간 장갑의 손목 두 개가 나란히 솟아 있다.',
  box(0,0,720,952),[0,102,1024]);
verse(pocket,'마지막 행','이제 한 주머니',box(20,1046,680,132),66,wool);

await D.save(6);

