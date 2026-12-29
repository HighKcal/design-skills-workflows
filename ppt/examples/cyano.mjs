import fs from 'node:fs/promises';
import { box, photographicDeck } from './photographs.mjs';

const [dest] = process.argv.slice(2);
const { layout, text, style, notes, photo, save } = await photographicDeck('Gowun Batang', dest);
const navy = '#072F55', ivory = '#FFF6D9', paper = '#F7F0DE';
const whole = box(0, 0, 1280, 720);
const page = layout('청사진', {});
const face = (pt, color, alignment = 'left') => style(pt, color, {
  alignment, wrap:'none', verticalAlignment:'middle'
});
const line = (s, v, r, pt, c = navy, a) => text(s, v, v, box(...r), face(pt, c, a));

// All crops refer to unaltered scans. The opening and closing frames are identical.
const inputs = [['291609',3375,4000], ['Cystoseira_ericoides',2005,3072],
  ['Introduction',2045,3072], ['286656',3266,4000]];
const [volume, specimen, letter, title] = await Promise.all(inputs.map(async ([file,w,h]) =>
  ({ w, h, blob:await fs.readFile('examples/cyano/' + file + '.jpg') })));
const ny = id => 'https://digitalcollections.nypl.org/items/510d47d9-' + id + '-a3d9-e040-e00a18064a99';
const plate = '애나 앳킨스, Cystoseira ericoides. 뉴욕 공공도서관 스펜서 컬렉션. ' + ny('4b3e');
const preface = '애나 앳킨스, Introduction. 뉴욕 공공도서관 스펜서 컬렉션. ' + ny('4b3b');
const title1 = '애나 앳킨스, Photographs of British Algae: Cyanotype Impressions, 1843–1853. 메트로폴리탄 미술관. https://www.metmuseum.org/art/collection/search/286656';
const third = '애나 앳킨스, British Algae, Vol. III, 1853년경. 메트로폴리탄 미술관. https://www.metmuseum.org/art/collection/search/291609';
const nhm = '런던 자연사박물관, 청사진 도판과 손글씨 원리. https://www.nhm.ac.uk/discover/anna-atkins-cyanotypes-the-first-book-of-photographs.html';
const liberty = '메건 리버티가 인용한 래리 샤프의 표제 제작 가설. https://www.nybooks.com/online/2018/11/24/anna-atkins-photographys-blue-beginnings/';
const credit = 'The Met, Gilman Collection, Purchase, The Horace W. Goldsmith Foundation Gift, through Joyce and Robert Menschel, 2005.';

function cue(s, time, action, spoken, sources) {
  notes(s, ['[' + time + '] [' + action + ']', ...spoken.map(line => '“' + line + '”')], sources);
}
const edge = layout('표제의 일부', { Title:[box(659,181,603,344),face(106,ivory,'center'),'title'] });
function stems(last) {
  const s = edge(navy,{Title:last ? '세 획' : '세 줄기'});
  photo(s,volume,last ? '세 획의 정체' : '세 줄기의 첫인상',
    last ? '첫 장에서 본 똑같은 세 줄기. 이제는 책의 권수를 가리키는 로마 숫자 III로 읽힌다.' :
      '짙푸른 바탕에 가느다란 실이 풀린 듯한 희끗한 세 줄기가 위로 뻗어 있다.',
    whole,[1483,1992,600]);
  return s;
}

cue(stems(false),'0:00~0:14','세 줄기를 왼쪽부터 눈으로 따라간다. 질문 뒤 3초 동안 기다린다.',
  ['물속에서 뭐가 자라는 것 같지요?', '왼쪽 줄기 끝이 살짝 말려 있네요. 이 셋을 기억해 주세요.'],[third,credit]);
{
  const s = page(paper,{});
  photo(s,specimen,'해조 도판 한 면','책을 펼치면 넓고 푸른 종이 한가운데에 흰 해조 한 점이 있고 그 아래 작은 이름표가 보인다.',
    box(658,0,470,720),[0,0,2005]);
  line(s,'애나 앳킨스의',[108,124,536,115],42);
  line(s,'푸른 책',[92,231,508,161],82);
  line(s,'1843–1853',[111,519,388,71],26);
  cue(s,'0:14~0:32','가느다란 가지 끝을 짚고 다음 장에서 그 자리를 확대한다.',
    ['영국의 식물학자 애나 앳킨스가 만든 책을 펼쳐 볼게요.',
      '백여든 해 전, 앳킨스는 해조를 종이 위에 하나하나 올려놓고 햇빛을 쬐었습니다.'],[plate,title1,nhm]);
}
// Both halves of the same page have the same scale. Only the subject of the phrase changes.
function shadow(plant) {
  const s = page(navy,{});
  photo(s,specimen,plant ? '해조의 그림자' : '글씨의 그림자',
    plant ? '파란 종이에서 갈라진 가는 가지들이 흰색으로 뚜렷하게 보인다.' :
      '모서리 네 곳을 비스듬히 자른 연푸른 이름표에 흰 손글씨로 Cystoseira ericoides라고 적혀 있다.',
    whole,[566,plant ? 727 : 1981,1175]);
  line(s,plant ? '해조가' : '글씨가',[772,218,452,120],62,ivory);
  line(s,'빛을 가린 자리',[775,341,484,99],40,ivory);
  return s;
}
cue(shadow(true),'0:32~0:52','푸른 종이에서 흰 가지로 손을 옮긴다.',
  ['감광액을 바른 종이에 빛이 닿으면, 물로 씻어 냈을 때 이렇게 푸른색이 남습니다. 청사진이죠.',
    '가지가 빛을 막아 준 곳은 종이 색이 그대로 남았어요.'],[plate,nhm]);
cue(shadow(false),'0:52~1:14','이름표의 잘린 귀퉁이를 짚고 첫 글자 C를 따라간다.',
  ['아래로 내려오면 또 하나의 그림자가 있습니다. 모서리를 비스듬히 자른 이름표예요.',
    '앳킨스는 빛이 통하는 종이에 이름을 적었어요. 잉크가 빛을 가리니 손글씨도 하얗게 찍혔습니다.'],
  [plate,liberty,'표본과 이름표 배치에 관한 피터 발터의 설명. https://www.theartnewspaper.com/2023/05/02/anna-atkins-and-the-algae-how-the-first-photobook-was-made-in-the-mid-1800s']);
{
  const s = page(paper,{});
  photo(s,letter,'서문 끝의 서명','푸른 종이에 흰 필기체가 줄지어 이어진다. 글 마지막에 A. A.라고 서명했다.',
    box(0,0,1280,487),[168,1816,1572]);
  line(s,'서문도 한 장의 사진입니다',[45,513,1190,151],48,navy,'center');
  cue(s,'1:14~1:29','글 마지막의 A. A.에서 잠시 멈춘다.',
    ['책 앞의 서문입니다. 오른쪽 아래에 이름의 첫 글자 둘이 보이세요?',
      '작은 서명까지 한 장에 찍혔어요. 그럼 제목은 어떨까요?'],[preface,nhm]);
}
{
  const s = page(navy,{});
  photo(s,title,'한 표제면에서 확대한 B','British의 첫 글자 B가 파란 종이 위로 매끈하게 뻗어 있다.',
    whole,[804,1710,750]);
  cue(s,'1:29~1:39','B의 왼쪽 아래에서 위로 획을 따라간다. 손을 그대로 두고 넘긴다.',
    ['두 장의 속표지를 볼게요. 먼저 브리티시의 첫 글자, 비입니다. 매끈하게 뻗었죠.'],[title1,credit]);
}
{
  const s = page(navy,{});
  photo(s,volume,'다른 표제면에서 확대한 B','앞 장과 거의 같은 자리에 있는 또 다른 B의 왼쪽 획 끝에 흰 잔털 같은 선들이 보인다.',
    whole,[717,1545,707]);
  cue(s,'1:39~1:50','위쪽 가닥을 짚고 2초 동안 기다린다.',
    ['다른 속표지의 같은 글자예요. 이번에는 잔털이 돋은 것 같아요.'],[third,credit]);
}
{
  const s = page(navy,{});
  photo(s,volume,'권수가 보이는 표제','British Algae라는 제목과 가늘게 끝이 갈라진 Vol. III. 첫 장에서 본 세 줄기가 바로 로마 숫자 III였다.',
    whole,[635,1384,1800]);
  cue(s,'1:50~2:07','B에서 오른쪽으로 읽다 아래로 내려간다. 세로획 앞에서 3초 동안 기다린 뒤 권수를 읽는다.',
    ['뒤로 물러나 볼게요. 영국의 해조류. 그 아래에 아까 보신 세 줄기가 있지요?',
      '로마 숫자 삼입니다. 이 책의 셋째 권이라는 뜻이에요.'],[third,credit]);
}
{
  const s = page(paper,{});
  photo(s,title,'첫 번째 속표지','왼쪽 속표지에는 가는 테두리와 단정한 영문 제목이 있다.',
    box(121,0,481,590),[0,0,3261]);
  photo(s,volume,'두 번째 속표지','오른쪽 속표지 중간에 가장자리가 퍼진 글씨로 British Algae, Vol. III라고 적혀 있다.',
    box(663,0,497,590),[0,0,3369]);
  line(s,'오른쪽 B는 무엇으로 썼을까요?',[34,595,1212,116],39,navy,'center');
  cue(s,'2:07~2:28','두 속표지를 차례로 짚고 오른쪽 B로 돌아온다. 제작 기법을 단정하지 않는다.',
    ['두 장을 나란히 볼까요. 오른쪽 글자에 보이는 가느다란 가닥은 진짜 해조일까요?',
      '손으로 그렸을 수도 있고, 글씨에 해조를 더했을 수도 있어요. 이 사진만으로는 가르기 어렵습니다.'],
    [title1,third,credit,liberty,'영국도서관이 해조 표본을 썼다고 기록한 것은 그곳의 제1권 속표지다. https://searcharchives.bl.uk/catalog/040-003237984']);
}
cue(stems(true),'2:28~2:43','처음의 세로획과 같은 자리에 눈을 둔다. 마지막 질문 뒤 4초 동안 그대로 둔다.',
  ['다시 첫 장입니다. 세 획이라고 읽고 나서도, 아직 물속에서 자라는 것처럼 보이시나요?'],[third,credit]);
await save(10);
