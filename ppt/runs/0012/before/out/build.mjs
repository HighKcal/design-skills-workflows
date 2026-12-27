import fs from 'node:fs/promises';
import path from 'node:path';
const { createDeck, finish, box, defineLayoutSlot, fillLayoutSlot } =
  await import(path.resolve('tools/engine.mjs'));
const [dest, photos, resources] = process.argv.slice(2);
if (!dest || !photos || !resources) throw Error('결과 경로와 두 입력 폴더가 필요합니다.');

const book = createDeck('Noto Serif CJK KR');
const {presentation, layout, notes, style} = book;
const ink = '#321C23', red = '#9C1139', paper = '#FFF2DB';
const font = (pt, color, alignment = 'left', bold = true) =>
  style(pt, color, {bold, alignment});
const labels = {
  three: ['황토와 빨강, 파랑으로 찍은 판화',1831,82,45727],
  carmine: ['네 번째 색인 카민만 찍은 판화',1841,83,45728],
  four: ['세 색에 카민을 겹쳐 찍은 판화',1846,84,45729],
  black: ['검정만 찍은 판화',1838,85,45730],
  wedding: ['다섯 판을 모두 찍은 완성본',1679,86,45731]
};
const material = new Map();
for (const key of Object.keys(labels)) {
  material.set(key,await fs.readFile(path.join(photos,key+'.jpg')));
}
const citation = key => {
  const [state,,no,page]=labels[key];
  return '워싱턴 National Gallery of Art, Rosenwald Collection. '+state+
    ', 소장번호 1958.8.'+no+' (CC0). https://www.nga.gov/artworks/'+page+'-noce-de-village-village-wedding';
};
const catalogue = '색 순서와 명칭은 워싱턴 National Gallery of Art 전시 목록 5~6쪽. https://www.nga.gov/sites/default/files/2026-12/tinker_tinker_checklist.pdf#page=5';
const processSource = '동판 다섯 장과 마지막 검정의 역할은 암스테르담 국립미술관 학술지 404쪽. https://bulletin.rijksmuseum.nl/article/download/9771/10268/16090#page=13';
const workInfo = 'Charles-Melchior Descourtis, 〈마을 결혼식〉(Noce de Village), 1785년. Nicolas Antoine Taunay의 그림을 바탕으로 제작.';
const ledgers = new Map();
function photograph(slide,key,frame,detail,window) {
  const [state,sourceWidth] = labels[key];
  const [x,y,width] = window ?? [0,0,sourceWidth];
  const height = width*frame.height/frame.width;
  const crop = {
    left:x/sourceWidth, top:y/2400,
    right:1-(x+width)/sourceWidth, bottom:1-(y+height)/2400
  };
  if (Object.values(crop).some(value=>value < -0.000001 || value>=1))
    throw Error('원본 밖의 자르기 영역');
  const picture = slide.images.add({
    blob:material.get(key), contentType:'image/jpeg', position:frame,
    fit:window?'cover':'contain', alt:state+'. '+detail
  });
  if (window) picture.crop = crop;
  picture.lockAspectRatio = true;
  if (!ledgers.has(slide)) ledgers.set(slide,[]);
  ledgers.get(slide).push(citation(key));
}
function guide(slide,lines,extra=[]) {
  notes(slide,lines,[workInfo,...ledgers.get(slide),...extra]);
}
function titles(fields) {
  if (Object.values(fields).some(str=>/[.。]\s*$/.test(str))) throw Error('제목의 끝맺음 확인');
  return fields;
}

// 처음 보이는 아이들과 개가 뒤의 두 질문에 다시 등장한다.
const open = layout('판화실의 첫 장', {
  Title:[box(674,192,587,303),font(69,paper)],
  Subtitle:[box(678,602,581,62),font(23,paper,'left',false)],
  '수업 이름':[box(678,52,566,58),font(20,paper),'body']
});
{
  const slide = open(red,titles({Title:'네 번째 색을\n찾아라!',Subtitle:'1785년 〈마을 결혼식〉','수업 이름':'주말 가족 판화실'}));
  photograph(slide,'black',box(0,0,610,720),'앞쪽에서 개와 함께 서 있는 모자 쓴 두 아이를 확대한 모습.',[624,1727,514]);
  guide(slide,[
    '[0:00~0:12] “마을 결혼식에 온 아이들이네요. 이 판화에서 네 번째 색을 찾아볼까요?”',
    '[2초 아이들이 개와 두 아이를 찾도록 기다린 뒤 넘긴다.]'
  ]);
}

// 두 인쇄물의 종이 여백 대신 그림 속 공통 지점을 맞춘다.
function pair(name,colour,accent) {
  return layout(name,{
    Title:[box(180,15,920,80),font(37,colour,'center')],
    '왼쪽 판화':[box(35,26,143,60),font(24,accent),'body'],
    '오른쪽 판화':[box(1102,26,143,60),font(24,accent,'right'),'body']
  });
}
const left = box(0,100,636,620), right = box(644,100,636,620);
const firstPair = pair('발견',ink,red);
const lastPair = pair('완성',paper,paper);
{
  const slide=firstPair(paper,titles({Title:'어디가 달라졌나요?','왼쪽 판화':'세 색','오른쪽 판화':'네 색'}));
  photograph(slide,'three',left,'흰옷을 입은 사람의 볼과 어깨, 파란 리본 위의 옅은 꽃을 확대했다.',[487,1503,259]);
  photograph(slide,'four',right,'같은 위치를 확대했다. 어깨의 꽃잎과 볼이 붉게 보인다.',[496,1499,261]);
  guide(slide,[
    '[0:12~0:38] “왼쪽은 세 색, 오른쪽은 네 색이에요. 서로 다른 종이죠. 달라진 곳을 짚어 봐요.”',
    '[7초 기다린다. 보호자도 선생님도 먼저 가리키지 않는다.]',
    '“어떻게 달라졌나요?” [5초 한 아이의 대답을 듣는다. 막히면 두 그림의 파란 리본만 짚어 준다.]'
  ],[catalogue]);
}

// 카민의 꽃을 앞 장 오른쪽 꽃과 같은 화면 좌표에 둔다.
// 종이의 빈 곳에 제목을 놓도록 먼저 사진을 넣고 글자를 채운다.
{
  const sheet = presentation.layouts.add('카민 한 판');
  sheet.setParentLayoutId(presentation.masters.items.at(-1).id);
  const title = defineLayoutSlot(sheet,{name:'Title',type:'title',index:0,
    position:box(68,84,988,119),style:font(65,red)});
  const subtitle = defineLayoutSlot(sheet,{name:'Subtitle',type:'subtitle',index:1,
    position:box(72,208,772,90),style:font(27,ink,'left',false)});
  const slide = presentation.slides.add({layoutId:sheet.id});
  slide.background.fill = paper;
  photograph(slide,'carmine',box(0,0,1280,720),'앞 장 오른쪽의 꽃잎과 볼에 해당하는 부분을 확대했다.',[224,1469,523]);
  const copy=titles({Title:'네 번째 색은 카민',Subtitle:'짙은 분홍만 따로 찍었어요'});
  fillLayoutSlot(slide,title,copy.Title);
  fillLayoutSlot(slide,subtitle,copy.Subtitle);
  guide(slide,[
    '[0:38~0:56] “카민만 찍은 종이예요. 아까 보던 꽃잎을 다시 찾아볼까요?”',
    '[4초 기다린 뒤 오른쪽 꽃잎과 그 위의 볼을 차례로 짚는다.]',
    '“이 짙은 분홍으로 꽃잎과 볼을 찍었네요.”'
  ],[catalogue]);
}

const row = [box(16,100,408,532),box(436,100,408,532),box(856,100,408,532)];
const triptych = layout('같은 자리에 찍힌 색', {
  Title:[box(24,17,1232,79),font(35,paper,'center')],
  ...Object.fromEntries(row.map((frame,i)=>[
    '색판 '+(i+1),[box(frame.left,648,frame.width,62),font(23,paper,'center'),'body']
  ]))
});
{
  const slide=triptych(red,titles({Title:'아이의 옷은 어떻게 달라졌나요?','색판 1':'세 색','색판 2':'카민만','색판 3':'네 색'}));
  photograph(slide,'three',row[0],'개 뒤쪽 아이의 옷과 소매가 이미 붉게 보인다.',[640,1735,461]);
  photograph(slide,'carmine',row[1],'아이가 팔을 뻗은 곳의 소매와 몸통에 카민 자국이 보인다.',[644,1741,463]);
  photograph(slide,'four',row[2],'개 뒤쪽 아이가 내민 소매와 옷에 붉은색이 더 짙게 보인다.',[651,1731,465]);
  guide(slide,[
    '[0:56~1:20] “처음 만난 아이들이네요. 가운데 분홍 자국과 같은 자리를 양쪽에서 짚어 볼까요?”',
    '[7초 기다려 아이가 찾은 곳을 본다. 개 쪽으로 뻗은 팔을 왼쪽부터 짚는다.]',
    '“왼쪽 소매도 빨갛죠? 카민을 더한 오른쪽은 더 진해요.”'
  ],[catalogue]);
}

{
  const slide=lastPair(ink,titles({Title:'마지막에 검정을 찍으면?','왼쪽 판화':'네 색','오른쪽 판화':'완성본'}));
  photograph(slide,'four',left,'네 색으로 찍은 개의 얼굴을 확대했다. 눈과 코의 선이 희미하다.',[830,1996,336]);
  photograph(slide,'wedding',right,'완성한 판화의 같은 부분을 확대했다. 눈, 코와 귀의 윤곽이 뚜렷하다.',[748,1780,295]);
  guide(slide,[
    '[1:20~1:40] “강아지 눈이랑 코를 양쪽에서 찾아볼까요?”',
    '[5초 기다린다. 오른쪽 코와 귀 밑 그늘을 손으로 따라간다.]',
    '“이 판화에는 마지막에 검정을 찍었어요. 윤곽과 그림자가 또렷해졌죠?”'
  ],[processSource]);
}

const close = layout('나의 판화', {
  Title:[box(568,260,684,108),font(58,paper)],
  Subtitle:[box(574,378,683,108),font(24,paper,'left',false)],
  '작품 정보':[box(574,49,645,66),font(20,paper),'body']
});
{
  const slide=close(red,titles({Title:'내가 찍을 색은?',Subtitle:'어디에 찍을지 손으로 짚어 봐요','작품 정보':'1785년 〈마을 결혼식〉 완성본'}));
  photograph(slide,'wedding',box(0,0,1679*720/2400,720),'위쪽 하늘부터 아래쪽 글자까지 담은 전체 모습.');
  guide(slide,[
    '[1:40~2:00] “다섯 판을 찍은 완성본이에요. 어디에 무슨 색을 찍고 싶어요?”',
    '[7초 가족끼리 각자 한 곳을 가리키고 색을 말하도록 기다린다.]',
    '“이제 내 색으로 찍어 봐요.” [화면을 둔 채 판화 체험으로 넘어간다.]'
  ],[processSource]);
}
await finish(book,dest,{explicitTotalSlideCount:6,
  requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});
