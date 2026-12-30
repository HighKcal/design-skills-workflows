import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const [dest,brief] = process.argv.slice(2);
const D = await photographicDeck('Black Han Sans',dest);
const scene = D.layout('Stage',{});
const picture = async file => {
  const blob = await fs.readFile(path.join(brief,file));
  return {blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
};
const ink = '#07216B';
const full = box(0,0,1280,720);
const action = [56,90,1480];
const frame = async (file, name, alt, crop, cue) => {
  const slide = scene('#FFCF00',{});
  D.photo(slide,await picture(file),name,alt,full,crop);
  D.notes(slide,[cue],['의뢰인 제공 자료 ' + file + ' · OpenAI ImageGen으로 만든 나무 새 집게의 콘셉트 이미지']);
  return slide;
};
const words = (slide,name,value,rect,size) =>
  D.text(slide,name,value,rect,D.style(size,ink,{wrap:'none'}));

const start = await frame(
  'rest.png','인사하러 나온 새',
  '파란 나무 새의 동그란 눈과 꼭 다문 주황 부리가 화면 오른쪽에서 크게 나타난다.',
  [105,350,708],
  '[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]'
);
words(start,'부리 위 첫마디','공연이',box(64,25,740,253),165);
words(start,'부리 아래 첫마디','끝나면',box(64,424,740,253),165);

await frame(
  'tip.png','꼬리 끝에 닿은 손가락',
  '파란 나무 새가 책상에 앉아 있다. 오른쪽으로 솟은 꼬리 끝에 손가락이 살짝 닿아 있고 왼쪽의 긴 부리는 닫혀 있다.',
  action,
  '[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]'
);
await frame(
  'open.png','꼬리가 내려가고 부리가 열리는 순간',
  '오른쪽 손가락이 꼬리 끝을 아래로 누른다. 배와 아래 부리는 그대로 있고 위 부리가 활짝 들렸다.',
  action,
  '[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]'
);
await frame(
  'feed.png','아래 부리에 얹은 표 한 장',
  '오른쪽에서 한 손이 꼬리를 계속 누르는 동안 왼쪽에서 다른 손이 분홍 표 한 장의 끝을 아래 부리에 얹는다.',
  action,
  '[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]'
);
await frame(
  'catch.png','표를 문 새',
  '두 손이 떠났다. 꼬리가 다시 올라가고 닫힌 주황 부리 끝에 분홍 표가 매달려 있다.',
  action,
  '[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]'
);

const end = await frame(
  'catch.png','쫑긋의 마지막 인사',
  '쫑긋의 눈과 주황 부리, 작은 구멍이 줄지어 난 분홍 표가 가까이 보인다.',
  [0,230,1048],
  '[0:36~0:45] “쫑긋, 오늘의 표를 부탁해. 꺼낼 땐 꼬리를 다시 꾹!” [인사한다.]'
);
words(end,'새 이름','쫑긋',box(62,12,580,248),182);
words(end,'마지막 인사','오늘의 표를 부탁해',box(74,267,582,78),39);
await D.save(6);

