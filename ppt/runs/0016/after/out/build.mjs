import path from 'node:path';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

const [dest, materials, guidance] = process.argv.slice(2);
if (!dest || !materials || !guidance) throw Error('결과 폴더와 두 입력 폴더를 지정하세요.');
const {createDeck, finish, box} = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const {layout, notes, style} = deck;
const [april, november] = await Promise.all(['moon.2449.jpg', 'moon.7406.jpg'].map(name =>
  fs.readFile(path.join(materials,name))));
const sky = '#000000', light = '#FFF9F0', honey = '#FFCA77', dim = '#D6D0C9';
const type = (pt, color=light, alignment='center', bold=false) => style(pt,color,{
  alignment, bold, verticalAlignment:'middle', wrap:'none',
});
const role = (frame, ...attrs) => [box(...frame), type(...attrs), 'body'];
const title = (frame, ...attrs) => [box(...frame), type(...attrs), 'title'];

const credit = 'NASA Scientific Visualization Studio, Ernie Wright, Moon Phase and Libration, 2025, ID 5415. https://science.nasa.gov/svs/moon-phase-and-libration-2025/';
const timeA = '2025년 4월 13일 00시 UTC', timeN = '2025년 11월 5일 13시 UTC';
const visual = '지구 중심에서 본 보름 무렵의 달을 그린 시각화. 하늘의 북쪽이 위다.';
const ephemeris = 'NASA/JPL Horizons, 달 301, 지구 중심 500@399, DE441. 진행자 참고 자료 표의 두 시각.';
const physical = '진행자 참고 자료, 지구 중심에서 보는 보름 무렵의 달. 달 궤도와 거리, 겉보기 지름에 관한 설명.';
const diameter = 2007.712 / 1765.365;
const percent = factor => Math.round(100 * (factor - 1)) + '%';
const widthGain = percent(diameter), areaGain = percent(diameter ** 2);
const math = '11월 5일의 2,007.712각초를 4월 13일의 1,765.365각초로 나눈 값이 지름의 비다. 넓이의 비는 작은 각도에서 원으로 보아 이 비를 제곱한다. 각 비에서 1을 빼고 100을 곱한 뒤 마지막에만 정수로 반올림한다.';
const moments = timeA + ', ' + timeN + '. ' + visual;
const both = [credit, moments, ephemeris, math];
const descriptions = [];
function picture(slide, blob, frame, description, crop) {
  descriptions.push({page:deck.presentation.slides.items.length,description});
  const o = slide.images.add({
    blob, contentType:'image/jpeg', fit:crop?'cover':'contain', alt:description,
    position:box(...frame), ...(crop?{crop}:{}),
  });
  o.lockAspectRatio = true;
}
function full(slide, second, x, y, size) {
  const date = second ? timeN : timeA;
  const number = deck.presentation.slides.items.length;
  const detail = number < 4
    ? '화면 가운데에 원반 전체가 보인다. 두 날짜의 위치와 배율이 같다.'
    : number === 4 ? '검은 하늘에 같은 배율로 나란히 놓은 두 원반 중 ' + (second?'오른쪽.':'왼쪽.')
    : number === 5 ? (second?'4월보다 크게 보이는 오른쪽 원반.':'11월보다 작게 보이는 왼쪽 원반.')
    : (second?'오른쪽':'왼쪽') + ' 정사각형 안에 검은 여백과 달이 보인다. 양쪽 정사각형의 크기가 같다.';
  picture(slide,second ? november : april,[x,y,size,size],date + '. 지구 중심에서 본 달. ' + detail);
}
function pair(slide, a, b, y, size) {
  full(slide,false,a,y,size);
  full(slide,true,b,y,size);
}

{
  const open = layout('달이 뜨면', {
    Title:title([40,110,1200,190],98),
    '상영 안내':role([260,52,760,50],21,honey),
  });
  const s = open(sky, {Title:'달을 재는 밤', '상영 안내':'과학관 심야 상영'});
  const field=1710, height=430;
  const side=(1-1280/field)/2;
  picture(s,november,[0,720-height,1280,height],
    timeN + '. 달의 윗부분을 확대한 표지. ' + visual,
    {left:side,right:side,top:0,bottom:1-height/field});
  notes(s,[
    '[0:00~0:09] [2초 동안 말없이 달을 보여 준다.]',
    '“오늘 밤, 자 없이 달을 재 볼까요? 손가락 두 개면 돼요.”',
    '[엄지와 검지를 벌려 보이며 넘긴다.]',
  ],[credit,timeN + '. ' + visual + ' 표지는 달 윗부분만 확대했다.']);
}

const hand = layout('한 자리에서 두 밤 보기', {
  '연도':role([20,258,286,51],18,dim),
  Title:title([20,310,286,83],37,honey),
  '지구와의 거리':role([20,405,286,50],18,light),
  '관찰할 곳':role([971,290,288,139],27),
});
{
  const s = hand(sky, {'연도':'2025년',Title:'4월 13일','지구와의 거리':'지구에서 405,996 km','관찰할 곳':'손끝으로\n지름을 재요'});
  full(s,false,311,31,658);
  notes(s,[
    '[0:09~0:27] “한쪽 눈을 감고 달 한가운데를 지나는 폭을 엄지와 검지로 잡아 보세요. 이게 지름이에요.”',
    '[4초 동안 관객이 달의 왼쪽과 오른쪽 끝에 손끝을 맞추게 한다.]',
    '“손은 그대로!” [손가락 사이를 유지한 채 바로 넘긴다.]',
  ],[credit,timeA + '. ' + visual,ephemeris + ' 지구 중심에서 달 중심까지 405,996 km.']);
}
{
  const s = hand(sky, {'연도':'2025년',Title:'11월 5일','지구와의 거리':'지구에서 356,989 km','관찰할 곳':'이 달도\n딱 맞나요?'});
  full(s,true,311,31,658);
  notes(s,[
    '[0:27~0:48] “어느 날 더 커 보였나요?” [3초 동안 답을 기다린다.]',
    '[왼쪽의 거리를 짚는다.] “십일월이죠. 달 크기는 그대로예요. 달이 지구를 도는 길은 조금 길쭉해요. 이날은 더 가까이 와서 커 보인 거예요.”',
    '[손을 내리고 두 달이 나란히 보이는 화면으로 넘긴다.]',
  ],[credit,moments,ephemeris + ' 지구 중심에서 달 중심까지 4월 405,996 km, 11월 356,989 km.',physical]);
}

const comparison = layout('두 달을 나란히', {
  Title:title([64,114,435,84],27,light,'left'),
  '넓이':role([64,223,129,111],38,light,'left'),
  '겉보기 넓이 증가율':role([194,186,300,160],75,light,'left'),
  '지름':role([64,357,129,111],38,light,'left'),
  '겉보기 지름 증가율':role([194,320,300,160],75,honey,'left'),
  '관객과 나눌 말':role([64,509,436,91],22,dim,'left'),
  '첫날':role([512,515,345,78],23,light),
  '둘째 날':role([882,515,345,78],23,light),
});
function compare(answer) {
  const s = comparison(sky, {
    Title:'4월보다 커 보인 11월 달', '넓이':'넓이', '겉보기 넓이 증가율':'+' + areaGain,
    '지름':'지름', '겉보기 지름 증가율':answer ? '+' + widthGain : '+?%',
    '관객과 나눌 말':answer ? '가로와 세로가 함께 늘어요' : '지름도 그만큼 늘었을까요?',
    '첫날':'4월 13일', '둘째 날':'11월 5일',
  });
  pair(s,512,882,155,345);
  return s;
}
{
  const s = compare(false);
  notes(s,[
    '[0:48~1:06] [하나와 둘을 손가락으로 보이며 말한다.] “같은 눈금에서 넓이는 이십구 퍼센트 늘었어요. 지름도 그만큼이면 하나, 덜 늘었다면 둘!”',
    '[6초 동안 두 달을 보여 주며 관객이 손가락으로 답을 고르게 한다.]',
    '[답을 말하기 전에 화면을 넘긴다.]',
  ],both);
}
{
  const s = compare(true);
  notes(s,[
    '[1:06~1:26] “둘이에요. 지름은 십사 퍼센트 늘었어요.” [2초 동안 손가락 두 개를 든다.]',
    '[한가운데를 가로지른 뒤 위아래로 짚는다.] “가로로 이만큼, 세로로도 이만큼. 둘 다 늘어서 하늘에서 차지하는 넓이는 이십구 퍼센트나 늘었죠.”',
    '[두 그림 사이의 검은 부분을 가리키며 넘긴다.]',
  ],[...both,'실제 달 표면의 넓이와 밝기는 이 비교의 대상에서 제외한다. 수치는 이 두 시각에만 해당한다.']);
}

{
  const end = layout('검은 여백의 역할', {
    Title:title([64,114,435,84],27,light,'left'),
    '기준':role([64,206,435,126],54,light,'left'),
    '행동':role([64,332,435,126],54,honey,'left'),
    '검은 여백':role([64,509,436,91],22,light,'left'),
    '첫날':role([512,515,345,78],23),
    '둘째 날':role([882,515,345,78],23),
  });
  const s = end('#1A344F', {
    Title:'친구에게 보여 줄 땐',
    '기준':'두 네모를', '행동':'같은 크기로', '검은 여백':'검은 여백도 그대로 두세요',
    '첫날':'4월 13일','둘째 날':'11월 5일',
  });
  pair(s,512,882,155,345);
  notes(s,[
    '[1:26~1:40] [두 네모의 바깥 모서리를 차례로 짚는다.]',
    '“네모가 보이죠? 달로 꽉 채우면 차이가 사라져요. 네모째 보여 주세요.”',
    '[3초 동안 두 그림을 남겨 두고 상영을 마친다.]',
  ],[credit,moments,'진행자 참고 자료. 두 원본은 730 × 730픽셀이며 검은 여백까지 같은 각도 범위를 담았다. 두 원본 전체를 똑같은 크기로 배치했다.']);
}

await finish(deck,dest,{
  explicitTotalSlideCount:6, requiredNativeChartOwnerSlides:[], requiredNativeTableOwnerSlides:[],
  layoutArgs:['--cover-role','cover'],
});

// 그림 설명이 저장 과정에서 빠지는 경우에도 같은 슬라이드의 같은 그림에 돌려준다.
// 그림의 비트맵과 화면 배치는 그대로 두고 동일한 원본 데이터만 공유한다.
const staging = path.join(dest,'private');
const initial = path.join(staging,'initial');
await fs.rename(path.join(dest,'out'),initial);
await fs.rename(path.join(staging,'checks.json'),path.join(initial,'checks.json'));
await fs.rename(path.join(staging,'candidate.pptx'),path.join(initial,'candidate.pptx'));
const source = path.join(initial,'deck.pptx');
const compact = path.join(staging,'pictures.pptx');
const repaired = path.join(staging,'candidate.pptx');
const listPath = path.join(staging,'pictures.json');
const pictureTool = path.join(guidance,'scripts','picture_text.py');
execFileSync('python3',['tools/compact_media.py',source,compact],{stdio:'inherit'});
const manifest = JSON.parse(execFileSync('python3',[pictureTool,compact],{encoding:'utf8'}));
if (manifest.pictures.length !== descriptions.length) throw Error('그림 수가 다릅니다.');
let changed = false;
manifest.pictures.forEach((item,i) => {
  const {page,description} = descriptions[i];
  if (item.slide !== page) throw Error('그림의 순서를 확인하세요.');
  if (item.description !== description) changed = true;
  item.description = description;
});
await fs.writeFile(listPath,JSON.stringify(manifest,null,2));
if (changed) {
  execFileSync('python3',[pictureTool,compact,'--descriptions',listPath,'--save-as',repaired],{stdio:'inherit'});
} else {
  await fs.copyFile(compact,repaired);
}
execFileSync(process.execPath,['tools/refinalize.mjs',staging,source,
  deck.fontPolicy.families[0],'12192000,6858000','6','-','-'],{stdio:'inherit'});
await fs.rename(path.join(staging,'out'),path.join(dest,'out'));
