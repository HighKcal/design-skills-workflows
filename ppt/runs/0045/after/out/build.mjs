import fs from 'node:fs/promises';
import path from 'node:path';

const { photographicDeck, box } = await import(path.resolve('examples/photographs.mjs'));
const [dest, brief] = process.argv.slice(2);
const D = await photographicDeck('Black Han Sans', dest);
const film = D.layout('경기 장면', {});
const rally = D.layout('관객의 랠리', {});
const felt = '#003E30';
const ivory = '#FFF3DA';
const scriptSource = '진행문과 화면 문구는 개막 공연 〈첫 공〉을 위해 직접 쓴 원고입니다.';

async function scene(file, name, description, crop, cue) {
  const slide = film(felt, {});
  const blob = await fs.readFile(path.join(brief, file));
  const photo = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
  D.photo(slide, photo, name, description, box(0, 0, 1280, 720), crop);
  D.notes(slide, [cue], [scriptSource, '사진은 이 작품을 위해 OpenAI ImageGen으로 만든 가상 장면입니다. (' + file + ')']);
  return slide;
}

function caption(slide, name, words, pt, cx, cy, width, height) {
  const frame = box(cx - width / 2, cy - height / 2, width, height);
  D.text(slide, name, words, frame, D.style(pt, ivory, {
    alignment:'center', verticalAlignment:'middle', wrap:'none'
  }));
}

function volley(reverse, cue) {
  const slide = rally(felt, {});
  const points = [104, 465, 734, 932, 1076, 1184];
  const centers = reverse ? points.map(x => 1280 - x).reverse() : points;
  centers.forEach((x, i) => {
    caption(slide, '타구 ' + (i + 1), i % 2 ? '퐁' : '핑', 87, x, 358, 108, 150);
  });
  D.notes(slide, [cue], [scriptSource]);
}

const start = await scene('eyes.png', '탁구대 위의 눈싸움',
  '주황색 머리띠를 한 두 선수가 탁구대 양 끝에서 눈만 내밀고 정면을 노려본다. 둘 사이 흰 중앙선 위에는 공이 없다.',
  [0, 0, 1536], '[0:00~0:06] “첫 공을 칠 시간입니다. 그런데요.” [탁구대 위를 둘러본다.]');
caption(start, '공연 제목', '첫 공', 258, 636, 196, 900, 390);

const missing = await scene('rackets.png', '공이 없는 탁구대',
  '초록 탁구대 오른쪽에 빨간 라켓과 검은 라켓이 살짝 포개져 있다. 옆에 공이 보이지 않는다.',
  [0, 0, 1536], '[0:06~0:18] “공이 없어요. 찾는 동안 대신 쳐 주세요. 손을 내리면 다 같이 읽어요.” [손을 든다.]');
caption(missing, '탁구대 위에', '라켓은', 99, 259, 296, 378, 126);
caption(missing, '라켓 수', '둘인데', 99, 259, 424, 378, 126);

volley(false, '[0:18~0:25] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]');

const search = await scene('seek.png', '탁구대 밑을 수색하는 선수들',
  '두 선수가 탁구대 아래에 엎드렸다. 한 사람은 옆을 흘겨보고 다른 사람은 입을 벌린 채 눈을 동그랗게 떴다.',
  [0, 68, 1536], '[0:25~0:31] “아직 찾고 있네요. 한 판 더 갈까요?” [손을 다시 든다.]');
caption(search, '경기 횟수', '한 판', 99, 277, 296, 346, 126);
caption(search, '다시 묻기', '더?', 99, 277, 424, 346, 126);

volley(true, '[0:31~0:38] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]');

const ball = await scene('find.png', '숨었던 첫 공',
  '탁구대 바로 밑 초록색 금속 고리 안에 하얀 탁구공 한 개가 쏙 들어가 있다.',
  [0, 0, 1536], '[0:38~0:45] “찾았다! 자, 이제 선수들 차례입니다.” [공을 가리키고 퇴장한다.]');
caption(ball, '발견', '찾았다!', 154, 898, 334, 740, 260);

await D.save(6);

