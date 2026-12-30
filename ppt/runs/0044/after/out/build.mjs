import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box} = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Black Han Sans', dest);
const film = D.layout('경기장', {});
const rally = D.layout('객석 랠리', {});
const court = '#00412E';
const ball = '#FFF3DB';
const band = '#FF964E';

async function still(file, name, alt, top) {
  const blob = await fs.readFile(path.join(brief, file));
  const frame = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
  const slide = film(court, {});
  D.photo(slide, frame, name, alt, box(0,0,1280,720), [0,top,1536]);
  return slide;
}

function word(slide, name, words, center, top, width, size, ink = ball) {
  const bounds = box(center-width/2, top, width, Math.ceil(size*1.62));
  D.text(slide, name, words, bounds, D.style(size, ink, {alignment:'center', wrap:'none'}));
}

function script(slide, cue, file) {
  const credits = ['원고는 이 작품을 위해 직접 썼습니다.'];
  if (file) credits.push(`이 작품을 위해 OpenAI ImageGen으로 가상 장면을 만들었습니다. (${file})`);
  D.notes(slide, [cue], credits);
}

function play(second) {
  const slide = rally(court, {});
  const centers = [108,466,728,922,1066,1172];
  const x = second ? centers.map(n => 1280 - n).reverse() : centers;
  ['핑','퐁','핑','퐁','핑','퐁'].forEach((hit, index) => {
    word(slide, `제${index+1}구`, hit, x[index], index%2 ? 307 : 265, 106, 89);
  });
  return slide;
}

{
  const slide = await still('eyes.png', '탁구대 너머의 두 선수',
    '주황색 머리띠를 두른 두 선수가 탁구대 양쪽 끝에서 눈만 내밀고 빈 상판을 노려본다.', 0);
  word(slide, '제목 앞말', '첫', 480, 2, 316, 252, band);
  word(slide, '제목 뒷말', '공', 800, 2, 316, 252);
  script(slide, '[0:00~0:06] “첫 공을 칠 시간입니다. 그런데요.” [탁구대 위를 둘러본다.]', 'eyes.png');
}
{
  const slide = await still('rackets.png', '나란히 놓인 라켓 두 개',
    '초록 탁구대 오른편에 빨간 라켓과 검은 라켓이 나란히 놓여 있고 왼편은 텅 비었다.', 0);
  word(slide, '라켓', '라켓은', 260, 201, 390, 105);
  word(slide, '개수', '둘인데', 260, 326, 390, 105, band);
  script(slide, '[0:06~0:18] “공이 없어요. 찾는 동안 대신 쳐 주세요. 손을 내리면 다 같이 읽어요.” [손을 든다.]', 'rackets.png');
}
script(play(false), '[0:18~0:25] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]');
{
  const slide = await still('seek.png', '탁구대 아래의 두 선수',
    '주황색 머리띠를 두른 두 선수가 탁구대 아래로 기어 들어와 입을 벌리고 서로 다른 쪽을 살핀다.', 131);
  word(slide, '횟수', '한 판', 269, 146, 377, 120);
  word(slide, '제안', '더?', 269, 288, 377, 166, band);
  script(slide, '[0:25~0:31] “아직 찾고 있네요. 한 판 더 갈까요?” [손을 다시 든다.]', 'seek.png');
}
script(play(true), '[0:31~0:38] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]');
{
  const slide = await still('find.png', '탁구대 아래 고리에 걸린 공',
    '탁구대 상판 바로 아래, 초록색 쇠고리 위에 흰 탁구공 한 개가 얌전히 얹혀 있다.', 0);
  word(slide, '발견', '찾았다!', 890, 209, 716, 156, band);
  script(slide, '[0:38~0:45] “찾았다! 자, 이제 선수들 차례입니다.” [공을 가리키고 퇴장한다.]', 'find.png');
}

await D.save(6);
