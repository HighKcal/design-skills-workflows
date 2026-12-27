import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const [dest, assets, rules] = process.argv.slice(2);
assert(dest && assets && rules && (await fs.stat(rules)).isDirectory());
const {createDeck, finish, box, defineLayoutSlot, fillLayoutSlot} = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const {layout, notes, style} = deck;
const paper='#FBF1DF', ink='#292124', red='#AD113B';
const face = (pt, color=ink, alignment='left', bold=true) =>
  style(pt, color, {bold, alignment, wrap:'none'});
const widths = {three:1831, carmine:1841, four:1846, black:1838, wedding:1679};
const shots = {};
for (const k of Object.keys(widths)) shots[k] = await fs.readFile(path.join(assets, k+'.jpg'));
function picture(slide, k, position, alt, cropBox) {
  const w=widths[k], h=2400;
  const img=slide.images.add({blob:shots[k],contentType:'image/jpeg',alt,position});
  img.name = alt;
  if (cropBox) {
    const [x,y,d] = cropBox, t = d * position.height / position.width;
    assert(x>=0 && y>=0 && x+d<=w && y+t<=h);
    img.crop = {left:x/w, top:y/h, right:1-(x+d)/w, bottom:1-(y+t)/h};
  }
  return img;
}

const catalogue = await fs.readFile(path.join(assets,'collection.md'),'utf8');
const kinds = {
  three: '세 색을 찍은 판화', carmine: '카민만 찍은 판화', four: '네 색을 찍은 판화',
  black: '검정만 찍은 판화', wedding: '다섯 판을 찍은 완성본'
};
const credits = {};
for (const k of Object.keys(kinds)) {
  const line = catalogue.split('\n').find(line => line.includes(k+'.jpg'));
  const [, accession, url] = line.match(/\[(1958\.8\.\d+)\]\((https:\/\/[^)]+)\)/);
  credits[k] = kinds[k] + ' ' + accession + '  ' + url;
}
const source = (ids, extra=[]) => [
 'Charles-Melchior Descourtis, Nicolas Antoine Taunay 원작, 〈마을 결혼식〉(Noce de Village), 1785. National Gallery of Art, Washington, Rosenwald Collection. 사진 CC0.',
 ...ids.map(k => credits[k]), ...extra
];
const details = {
  three:[515,1537,209],
  four:[523,1533,211],
  black:[518,1533,211],
  wedding:[474,1374,188.5],
};

function half(slide, k, right, description) {
  picture(slide, k, box(right?646:0,106,634,614),description,details[k]);
}
function comparison(name, color, full = false) {
  return layout(name,{
    Title:[box(186,16,908,87),face(40,color,'center')],
    '왼쪽':[full?box(14,491,154,70):box(42,32,141,62),face(26,color,full?'center':'left'),'body'],
    '오른쪽':[full?box(1112,491,154,70):box(1097,32,141,62),face(26,color,full?'center':'right'),'body']
  });
}
const spread = comparison('나란히 보는 두 판화',paper,true);
const search = comparison('두 판화의 세부',paper);
const last = comparison('검정판과 완성작',ink);

{
  const page=layout('첫 장',{})(paper,{});
  // Slide text sits in the unprinted area of the paper, above the native image.
  picture(page,'carmine',box(0,0,1280,720),'카민만 찍은 종이에서 분홍빛 꽃 모양을 확대한 모습',[366,1527,331]);
  const add = (name,position,txtStyle,words,index) => {
    const slot=defineLayoutSlot(page.layout,{name,type:name.toLowerCase(),index,position,style:txtStyle});
    fillLayoutSlot(page,slot,words);
  };
  add('Title',box(72,120,770,382),face(91,red),'네 번째 색은\n어디에?',0);
  add('Subtitle',box(79,547,625,71),face(25,ink,'left',false),'1785년 판화 〈마을 결혼식〉',1);
  notes(page,[
    '[0:00~0:10] “이 분홍 자국, 뭘 닮았나요?”',
    '[5초 아이들이 모양을 떠올리도록 기다린다. 닮은 것을 말해도 그 자리는 아직 알려 주지 않는다.]'
  ],source(['carmine'],['표지에서 카민만 찍은 종이의 왼쪽 아래를 확대했다.']));
}
{
  const page=spread(ink,{Title:'흰옷 입은 사람을 찾아볼까요?',왼쪽:'세 색',오른쪽:'네 색'});
  const h=590;
  picture(page,'three',box(632-h*1831/2400,106,h*1831/2400,h),'황토와 빨강, 파랑으로 찍은 〈마을 결혼식〉 전체');
  picture(page,'four',box(648,106,h*1846/2400,h),'네 색을 겹쳐 찍은 〈마을 결혼식〉 전체');
  notes(page,[
    '[0:10~0:30] “두 장을 따로 찍었어요. 왼쪽은 황토, 빨강, 파랑. 오른쪽엔 한 색을 더 찍었죠.”',
    '“흰옷 입은 사람이 보이나요?”',
    '[5초 기다린다. 두 그림에서 천막 아래 마주 보고 선 사람 중 왼쪽 사람을 확인한 뒤 넘긴다.]'
  ],source(['three','four'],['각각 다른 인쇄물로 종이의 바탕과 여백에는 차이가 있다. 색 이름은 National Gallery of Art 전시 목록 5~6쪽을 수업용으로 풀었다. https://www.nga.gov/sites/default/files/2026-12/tinker_tinker_checklist.pdf#page=5']));
}
{
  const page=search(ink,{Title:'어디가 달라졌나요?',왼쪽:'세 색',오른쪽:'네 색'});
  half(page,'three',false,'세 색 판화의 흰옷 입은 인물. 볼과 어깨 장식, 파란 리본이 보인다.');
  half(page,'four',true,'네 색 판화에서 같은 인물의 어깨에 분홍 꽃잎이 보이고 볼도 붉다.');
  notes(page,[
    '[0:30~0:57] “같은 사람을 크게 봐요. 달라진 곳 하나를 손끝으로 짚어 볼까요?”',
    '[7초 교사는 먼저 가리키지 않는다. 보호자도 아이가 고를 때까지 기다린다.]',
    '“두 그림에서 그곳이 어떻게 달라 보이나요?”',
    '[6초 한 아이의 설명을 듣는다. 망설이면 두 그림의 파란 리본을 짚고 그 위를 보게 한다.]'
  ],source(['three','four'],['흰옷 입은 인물의 어깨와 볼을 확대했다. 1958.8.83의 카민 자국과 다음 장에서 대조한다.']));
}
{
  const reveal=layout('카민 한 색을 찍은 종이',{
    Title:[box(573,33,670,100),face(50,paper)],
    Subtitle:[box(577,132,664,68),face(26,paper,'left',false)],
    '부분 확대':[box(574,246,326,62),face(23,paper,'center'),'body'],
    '네 색 확대':[box(914,246,326,62),face(23,paper,'center'),'body'],
  });
  const page=reveal(red,{Title:'네 번째 색, 카민',Subtitle:'어깨 위 꽃잎을 분홍 선이 감싸요','부분 확대':'카민만 찍은 판화','네 색 확대':'네 색을 겹친 판화'});
  picture(page,'carmine',box(40,37,1841*646/2400,646),'카민만 따로 찍은 종이 전체. 아랫부분에 분홍빛 흔적이 모여 있다.');
  picture(page,'carmine',box(574,315,326,368),'카민만 찍은 종이에서 어깨의 꽃과 볼에 해당하는 부분을 확대했다.',[547,1597,141]);
  picture(page,'four',box(914,315,326,368),'네 색 판화에서도 같은 위치에 꽃 모양이 보인다.',[554,1587,142]);
  notes(page,[
    '[0:57~1:20] “네 번째 색은 짙은 분홍, 카민이에요. 왼쪽은 카민만 찍은 종이예요.”',
    '[4초 왼쪽 종이에서 꽃을 찾도록 기다렸다가 아래쪽 왼편의 작은 꽃을 짚는다.]',
    '“첫 장에서 본 꽃이죠. 볼에도 같은 색이 보이나요?”',
    '[4초 가운데와 오른쪽 확대에서 꽃과 볼을 차례로 비교한다. 볼을 먼저 발견했다면 그곳부터 짚는다.]'
  ],source(['carmine','four'],['왼쪽은 한 장 전체, 가운데는 그 종이의 세부, 오른쪽은 네 색 판화의 같은 자리다. 꽃과 볼은 두 사진에서 확인한 관찰이다.']));
}
{
  const page=last(paper,{Title:'검정을 찍으니 눈매가 또렷해요',왼쪽:'검정만',오른쪽:'완성본'});
  half(page,'black',false,'검정만 찍은 인물의 눈매와 머리카락에 가는 선과 음영이 보인다.');
  half(page,'wedding',true,'완성본에서 눈과 머리카락, 어깨의 꽃잎까지 선명해진 모습.');
  notes(page,[
    '[1:20~1:40] “이 판화에는 동판 다섯 장을 썼어요. 마지막에 검정으로 선과 그늘을 찍었죠.”',
    '[왼쪽 눈매를 따라 짚고 오른쪽 같은 자리를 짚는다.]',
    '“또 어디가 또렷해졌나요?”',
    '[6초 대답을 듣는다. 머리카락이나 리본의 선을 따라 본다.]'
  ],source(['black','wedding'],['이 작품의 윤곽판과 명암, 검정 인쇄 순서에 관한 설명은 The Rijksmuseum Bulletin, 404쪽. https://bulletin.rijksmuseum.nl/article/download/9771/10268/16090#page=13']));
}
{
  const close=layout('가족 판화실',{
    Title:[box(57,237,703,158),face(71,paper)],
    Subtitle:[box(64,397,690,78),face(26,paper,'left',false)]
  });
  const page=close(red,{Title:'내가 찍을 색은?',Subtitle:'그림 속 한 곳을 짚고 가족에게 말해 봐요'});
  picture(page,'wedding',box(777,33,1679*654/2400,654),'다섯 판을 모두 찍은 1785년 〈마을 결혼식〉 완성본 전체. 아래에는 글자도 있다.');
  notes(page,[
    '[1:40~2:00] “다섯 판을 다 찍은 모습이에요.”',
    '“여러분은 어디에 무슨 색을 찍고 싶나요?”',
    '[8초 아이가 먼저 가리키고 보호자도 자기 색을 고른다. 이어서 오늘의 판화 찍기 체험을 시작한다.]'
  ],source(['wedding'],['자유롭게 색을 고르는 활동은 오늘 미술관 수업에서 진행한다.']));
}
await finish(deck,dest,{explicitTotalSlideCount:6, requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});

