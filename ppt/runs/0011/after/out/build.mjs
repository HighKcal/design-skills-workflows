import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import assert from 'node:assert/strict';

const [destination, materials, resources, ...extra] = process.argv.slice(2);
assert(destination && materials && resources && !extra.length);
const { createDeck, finish, box } = await import(path.resolve('tools/engine.mjs'));
const requirements = {
  explicitTotalSlideCount: 6,
  requiredNativeChartOwnerSlides: [],
  requiredNativeTableOwnerSlides: [],
};
const deck = createDeck('Noto Serif CJK KR');
const { layout, style, notes, text } = deck;

const paper = '#FFF5DF', ink = '#30221D', rose = '#A41B3B', pine = '#103934';
const display = (size, color, alignment='left', bold=true) =>
  style(size, color, { bold, alignment, wrap:'none', verticalAlignment:'middle' });
function heading(value) {
  assert(!/[.]$/u.test(value.trim()));
  return value;
}

const catalogue = await fs.readFile(path.join(materials, 'collection.md'), 'utf8');
const photos = {
  three:[1831,'황토, 빨강, 파랑을 겹쳐 찍은 판화'],
  four:[1846,'네 가지 색을 겹쳐 찍은 판화'],
  carmine:[1841,'네 번째 색인 카민만 찍은 판화'],
  black:[1838,'검정만 찍은 판화'],
  wedding:[1679,'다섯 판을 모두 찍은 완성본'],
};
for (const [id,[width,medium]] of Object.entries(photos)) {
  const row = catalogue.split('\n').find(line => line.includes('| '+id+'.jpg |'));
  const [,number,url] = row.match(/\[(1958\.8\.\d+)\]\((https:\/\/[^)]+)\)/u);
  const source = 'National Gallery of Art, Washington, Rosenwald Collection. 소장번호 '+
    number+', '+medium+'. CC0. '+url;
  photos[id] = {width, height:2400, source, bytes:await fs.readFile(path.join(materials,id+'.jpg'))};
}
const exhibit = 'National Gallery of Art, 전시 목록 5~6쪽. '+
  catalogue.match(/\[전시 목록 [^\]]+\]\(([^)]+)\)/u)[1];
const technique = 'The Rijksmuseum Bulletin, 404쪽. 이 작품의 다섯 동판과 검정 잉크로 찍은 윤곽 및 명암. '+
  catalogue.match(/\[암스테르담 [^\]]+\]\(([^)]+)\)/u)[1];
const artwork = 'Charles-Melchior Descourtis가 Nicolas Antoine Taunay의 그림을 바탕으로 만든 판화 〈마을 결혼식〉(Noce de Village), 1785년.';

// Use a native source rectangle on the unchanged JPEG. Source windows are
// measured in each impression separately. Preserve each print's proportions.
const altText = [];
function place(slide, id, position, [x, y, width], alt) {
  altText.push(alt);
  const file = photos[id];
  const height = width * position.height / position.width;
  const crop = { left:x/file.width, right:1-(x+width)/file.width,
    top:y/file.height, bottom:1-(y+height)/file.height };
  assert(Object.values(crop).every(v => v >= -1e-8 && v < 1));
  const pic = slide.images.add({
    blob:file.bytes, contentType:'image/jpeg', position, alt, crop,
  });
  pic.crop = crop;
  pic.lockAspectRatio = true;
  return pic;
}
const cover = layout('판화의 여백',{});
const scene = layout('마을 풍경',{
  Title:[box(47,622,855,98),display(35,paper)],
  '잉크의 색':[box(912,622,320,98),display(23,paper,'right',false),'body'],
});
const pair = layout('나란히 놓은 판화',{
  Title:[box(13,622,611,98),display(36,paper,'center')],
  'Panel heading':[box(656,622,611,98),display(36,paper,'center'),'body'],
});
const end = layout('나의 판화',{
  Title:[box(527,207,662,162),display(67,paper,'right')],
  '나의 선택':[box(534,373,652,122),display(28,paper,'right',false),'body'],
});
const left = box(0,0,637,622), right = box(643,0,637,622);
const woman = {
  three:[474,1512,259], four:[485,1510,259], carmine:[472,1520,259],
  black:[480,1508,259], wedding:[442,1350,230],
};
const descriptions = {
  three:'세 색으로 찍은 흰옷 차림의 인물. 어깨 위 연한 빛깔의 무늬 아래로 파란 리본이 보인다.',
  four:'네 색으로 찍은 같은 인물. 파란 리본 위에 분홍 꽃송이가 또렷하고 볼에도 분홍빛이 돈다.',
  carmine:'카민만 찍은 종이의 같은 부분. 어깨의 꽃은 진하고 그 위의 볼은 옅게 보인다.',
  black:'검정만 찍은 판화에서 같은 얼굴과 어깨를 확대한 모습. 눈과 옷 주름에 가는 선과 그늘이 보인다.',
  wedding:'완성본의 같은 인물. 눈매와 옷 주름이 뚜렷하고 옅은 분홍빛 볼과 어깨의 분홍 꽃이 보인다.',
};
function comparison(color, a, b, first, second, cues, refs=[]) {
  const slide = pair(color, {Title:heading(first),'Panel heading':heading(second)});
  place(slide, a, left, woman[a], descriptions[a]);
  place(slide, b, right, woman[b], descriptions[b]);
  notes(slide, cues, [photos[a].source, photos[b].source, ...refs]);
}

{
  const slide = cover(paper,{});
  // The flower and cheek occupy exactly the same spot as on the isolated print.
  const [x, y, span] = woman.carmine;
  place(slide,'carmine', box(0,0,1280,720), [x,y,span*1280/left.width],
    '판화 일부를 확대한 모습. 왼쪽 한가운데에 진한 분홍 무늬가 있고, 그 주위로 옅은 자국이 번져 보인다.');
  // The two editable lines sit on the open paper to the right of the ink.
  text(slide, 'Title',heading('네 번째 색은\n어디에?'),box(438,185,748,366),
    display(91,rose,'right'));
  text(slide, '작품명과 제작 연도','1785년 판화 〈마을 결혼식〉',box(550,102,646,69),
    display(24,ink,'right',false));
  notes(slide,[
    '[0:00~0:14] “옛날 마을 결혼식에 초대할게요. 이 무늬를 기억해요.”',
    '[4초 왼쪽 가운데의 진한 무늬를 짚는다. 무슨 모양인지는 먼저 말하지 않는다.]',
    '[아이들이 무늬를 찾으면 넘긴다.]',
  ],[artwork,photos.carmine.source]);
}
{
  const slide = scene(pine,{Title:heading('흰옷을 입은 사람이 보이나요?'),'잉크의 색':'황토, 빨강, 파랑'});
  place(slide,'three',box(0,0,1280,622),[64,1485,1703],
    '세 가지 색을 겹쳐 찍은 판화 아래쪽. 흰옷을 입은 이와 붉은 옷을 입은 이가 마주 보고 있다.');
  notes(slide,[
    '[0:14~0:33] “황토, 빨강, 파랑을 겹쳐 찍었어요. 흰옷을 입은 사람은 어디 있죠?”',
    '[5초 아이가 먼저 짚을 때까지 기다린다. 필요하면 천막 아래로 시선을 이끈다.]',
    '“이제 그 사람을 크게 볼게요.” [아이 손이 향한 사람을 짚고 넘긴다.]',
  ],[photos.three.source,exhibit]);
}
comparison(pine,'three','four','세 가지 색','네 가지 색',[
  '[0:33~1:02] “따로 찍은 두 장이에요. 오른쪽엔 색을 하나 더 찍었어요.”',
  '[3초 아무 곳도 가리키지 말고 함께 본다.]',
  '“오른쪽에서 달라진 곳을 하나만 짚어 볼래요?”',
  '[8초 보호자도 잠시 기다리게 한다. 아이가 고른 곳을 따라 본다.]',
  '“손가락은 그대로!” [오른쪽을 짚은 채로 다음 장을 넘긴다.]',
]);
comparison(rose,'carmine','four','카민만 찍은 종이','네 색을 겹친 판화',[
  '[1:02~1:24] “네 번째 색은 짙은 분홍색, 카민이에요. 첫 장의 무늬도 보이나요?”',
  '[5초 아이가 짚은 곳을 왼쪽 종이에서 함께 찾는다. 아이의 답을 먼저 듣는다.]',
  '“어깨에 꽃이 피었네요. 볼에도 분홍빛이 돌아요.”',
  '[어깨와 볼을 차례로 짚은 뒤 넘긴다.]',
],[exhibit]);
comparison(ink,'black','wedding','검정만 찍은 종이','다섯 색을 겹친 완성본',[
  '[1:24~1:43] “왼쪽에서 눈을 찾아볼까요?”',
  '[4초 눈매를 따라 보게 한다. 이어 오른쪽을 짚는다.]',
  '“마지막에 검정을 찍으니 눈매와 옷 주름이 또렷해졌죠?”',
  '[오른쪽 꽃을 가리킨 다음 판화 전체로 넘긴다.]',
],[technique]);
{
  const slide = end(rose,{Title:heading('내가 찍을 색은?'),
    '나의 선택':'그 색을 어디에 찍고 싶은지\n가족에게 말해 봐요.'});
  place(slide,'wedding',box(76,41,638*1679/2400,638),[0,0,1679],
    '〈마을 결혼식〉 완성본 전체. 하늘 아래 천막 앞에서 흰옷을 입은 이가 치마를 들고 있고, 판화 맨 아래에 글씨가 있다.');
  notes(slide,[
    '[1:43~2:00] [판화 아래쪽에서 방금 본 인물을 한 번 짚는다.]',
    '“우리도 한 가지씩 골라 봐요. 어디에 찍을까요?”',
    '[6초 각자 한 색을 고르고 곁에 있는 가족과 이야기할 시간을 준다.]',
    '“이제 직접 찍어 봐요!” [화면을 그대로 두고 체험을 시작한다.]',
  ],[artwork,photos.wedding.source]);
}
// Keep the original bytes while sharing identical media. The export may omit
// picture descriptions, so compare the saved pictures with the intended list.
const run = (executable, ...args) => execFileSync(executable, args, { encoding:'utf8' });
const at = (...parts) => path.join(destination,...parts);
assert(path.resolve(destination).startsWith(process.cwd()+path.sep));
assert.equal(await fs.realpath(path.dirname(destination)),path.resolve(path.dirname(destination)));
await fs.mkdir(destination);
const authoring = at('source');
await finish(deck,authoring,requirements);
const original = at('source','out','deck.pptx');
const compact = at('source','private','reused.pptx');
const descriptionFile = at('source','private','descriptions.json');
const candidate = at('candidate.pptx');
const describe = path.join(resources,'scripts','picture_text.py');
run('python3','tools/compact_media.py',original,compact);
const inventory = JSON.parse(run('python3',describe,compact));
assert.equal(inventory.pictures.length,altText.length);
if (inventory.pictures.some((p,i) => p.description !== altText[i])) {
  inventory.pictures.forEach((p,i) => {p.description = altText[i]});
  await fs.writeFile(descriptionFile, JSON.stringify(inventory,null,2));
  run('python3',describe,compact,'--descriptions',descriptionFile,'--save-as',candidate);
} else {
  await fs.copyFile(compact,candidate);
}
run(process.execPath,'tools/refinalize.mjs',destination,original,
  deck.fontPolicy.families[0],'12192000,6858000','6','-','-','--review');
const saved = JSON.parse(run('python3',describe,at('out','deck.pptx')));
assert.deepEqual(saved.pictures.map(p=>p.description),altText);
