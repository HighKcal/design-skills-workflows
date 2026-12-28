import path from 'node:path';
import fs from 'node:fs/promises';
const [dest, brief, resources] = process.argv.slice(2);
if (!dest || !brief || !resources) throw Error('결과 폴더, 의뢰 폴더, 제작 자료 폴더가 필요합니다.');
const { createDeck, finish, box } = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const { layout, text, style, notes } = deck;
const ink = '#000000', pearl = '#FFF6E8', flame = '#FFBF73';
const type = (pt, color = pearl, bold = false) =>
  style(pt, color, {alignment:'center', verticalAlignment:'middle', bold, wrap:'none'});
function title(value) {
  if (value.trim().endsWith('.')) throw Error(value);
  return value;
}
const cover = layout('달이 뜰 때', {Title:[box(0,120,1280,171),type(87,pearl,true)]});
const curtain = layout('달을 담은 두 장', {
  Title:[box(0,17,1280,77),type(36,pearl,true)],
  Subtitle:[box(40,93,1200,60),type(23)],
});
const pair = layout('두 날짜', {Title:[box(15,25,1250,67),type(33,pearl,true)]});
const quiz = layout('손가락 퀴즈', {Title:[box(15,23,1250,72),type(33,pearl,true)]});

const raw = await fs.readFile(path.join(brief,'guide.md'),'utf8');
const data = [...raw.matchAll(/^\| (2025-.+?) \| (moon\.\d+\.jpg) \| (.+?) km \| (.+?) 각초 \| (.*?) \|$/gm)];
if (data.length !== 2) throw Error('달 자료 두 행을 확인해 주세요.');
const times = await Promise.all(data.map(async ([,utc,file,distance,apparent]) => {
  const [,month,day] = utc.split(' ')[0].split('-').map(Number);
  return {blob:await fs.readFile(path.join(brief,file)),utc,file,distance,
    label:'2025년 '+month+'월 '+day+'일',angle:Number(apparent.replaceAll(',',''))};
}));
const ratio = times[1].angle/times[0].angle;
const percent = x => Math.round(100*(x-1))+'%';
const d = percent(ratio), a = percent(ratio*ratio);
const masterLink = raw.match(/\[NASA Scientific Visualization Studio, [^\]]+\]\(([^)]+)\)/)[1];
const visual = 'NASA Scientific Visualization Studio, Moon Phase and Libration, 2025, ID 5415. Ernie Wright의 LRO 기반 시각화. '+masterLink;
const context = '지구 중심 기준, 하늘의 북쪽이 위다. 두 시각 모두 보름에 가깝다. 특정 도시에서 촬영한 사진과 구별한다.';
const pairSource = times.map(t=>t.utc+' UTC, '+t.file).join(' / ')+'. 원본은 각 730 × 730픽셀로, 검은 여백까지 같은 각도 범위를 담았다.';
const distances = 'NASA/JPL Horizons, 달 301, 지구 중심 500@399, DE441. 진행자 참고 자료 표의 4월과 11월 두 시각. 지구 중심부터 달 중심까지 각각 '+times.map(t=>t.distance+' km').join(', ')+'.';
const angles = 'NASA/JPL Horizons, 달 301, 지구 중심 500@399, DE441. '+times.map(t=>t.utc+' UTC 겉보기 지름 '+ t.angle.toLocaleString('en-US',{minimumFractionDigits:3})+'각초').join(', ')+'.';
const growth = '4월이 기준이다. 11월과 4월의 겉보기 지름 비 r = 2,007.712 ÷ 1,765.365. 지름 증가율은 (r − 1) × 100% ≈ '+d+', 원으로 근사한 넓이 증가율은 (r² − 1) × 100% ≈ '+a+'. 중간값을 반올림하지 않았다.';
const november = times[1].file+', '+times[1].utc+' UTC.';
const moonBox = cx => box(cx-250,105,500,500);
function image(slide, i, frame, alt, crop) {
  const moon = slide.images.add({blob:times[i].blob, contentType:'image/jpeg', position:frame,
    alt:times[i].label+' 달. '+alt});
  if (crop) moon.crop = crop;
  moon.lockAspectRatio = true;
}
function label(slide, name, value, cx, cy, w, h, pt, color=pearl, bold=false) {
  return text(slide,name,value,box(cx-w/2,cy-h/2,w,h),type(pt,color,bold));
}
// Only the opening uses a crop. A single lunar arc rises into view.
function limb(s) {
  const height = 395;
  const trim = 1-height*0.74/1280;
  image(s,1,box(0,720-height,1280,height),
    '윗부분을 확대한 장면.',{left:0.13,right:0.13,top:0,bottom:trim});
}
function showPair(s, revealDistance) {
  [341,939].forEach((cx,i)=>{
    image(s,i,moonBox(cx),'같은 각도 범위를 담은 정사각형 원본 전체. '+(i?'오른쪽':'왼쪽')+' 달.');
    label(s,'관측 날짜 '+(i+1),times[i].label,cx,revealDistance?624:644,494,46,revealDistance?20:24,
      revealDistance?pearl:flame);
    if (revealDistance) label(s,'지구에서 달까지 거리 '+(i+1),times[i].distance+' km',cx,671,494,48,25,flame,true);
  });
}
function choice(s, answer) {
  image(s,1,moonBox(640),'원반 전체. 가운데를 가로지르는 길이와 원반이 차지하는 넓이를 구별한다.');
  [205,1075].forEach((cx,i)=>{
    label(s,'비율 '+(i+1),('+'+[d,a][i]),cx,310,365,160,75,answer && i===0 ? flame:pearl,true);
    label(s,'비율 설명 '+(i+1),(answer ? ['겉보기 지름','겉보기 넓이']:['손가락 하나','손가락 둘'])[i],
          cx,422,367,55,23,answer && i===1?pearl:flame,answer);
  });
  label(s,'비교 기준','4월과 비교한 11월의 달',640,650,1140,55,21);
}
{
  const s = cover(ink,{Title:title('달을 재는 밤')});
  limb(s);
  label(s,'상영 프로그램','과학관 심야 상영',640,92,1040,58,20,flame);
  notes(s,[
    '[0:00~0:09] [2초 동안 달이 뜨는 곡선을 보여 준다.]',
    '“오늘 밤, 손가락으로 달의 크기를 재 볼까요?”',
    '[엄지와 검지를 벌리고 두 달이 보이도록 넘긴다.]'
  ],[visual,november+' 표지에는 위쪽 일부를 확대했다.',context]);
}
{
  const s = pair(ink,{Title:title('어느 쪽 달이 더 커 보이나요?')});
  showPair(s,false);
  notes(s,[
    '[0:09~0:25] “같은 눈금이에요. 손가락으로 왼쪽 달의 폭을 재고 그대로 옆으로 옮겨 보세요.”',
    '[5초 동안 기다린다. 팔을 쭉 펴고 엄지와 검지 사이를 유지한 채 왼쪽에서 오른쪽으로 옮긴다.]',
    '[아이들이 고르면 거리가 보이는 장으로 넘긴다.]'
  ],[visual,pairSource,context]);
}
{
  const s = pair(ink,{Title:title('11월에는 달이 지구에 더 가까웠어요')});
  showPair(s,true);
  notes(s,[
    '[0:25~0:44] [오른쪽 달과 아래의 거리를 짚는다.]',
    '“십일월이 더 커 보이죠. 엄지를 당겨 볼까요?”',
    '[2초 동안 팔을 뻗었다 당긴다.]',
    '“같은 엄지도 커 보이죠? 조금 길쭉한 궤도를 도는 달도 이날은 약 오만 킬로미터 더 가까웠어요.”',
    '[오른쪽 달을 가리키며 넘긴다.]'
  ],[visual,pairSource,distances,'두 거리의 차이는 49,007 km. 진행자 참고 자료의 달 공전 궤도와 겉보기 지름 설명.']);
}
{
  const s = quiz(ink,{Title:title(a+' 더 넓어 보이면 지름은요?')});
  choice(s,false);
  notes(s,[
    '[0:44~1:04] [검지로 달의 한가운데를 가로질러 보인다.]',
    '“사월보다 이십구 퍼센트 더 넓어 보였어요. 지름은요? 십사 퍼센트면 손가락 하나, 이십구 퍼센트면 둘!”',
    '[6초 동안 말없이 고르게 한다. 답을 미리 가리키지 않는다.]',
    '[아이들이 손을 든 채로 답을 보도록 넘긴다.]'
  ],[visual,november,angles,growth]);
}
{
  const s = quiz(ink,{Title:title('가로도 세로도 더 길어 보여요')});
  choice(s,true);
  notes(s,[
    '[1:04~1:26] [왼쪽 숫자를 짚으며 검지 하나를 든다.]',
    '“하나예요! 한가운데를 가로지르는 지름은 약 십사 퍼센트 더 길어 보여요.”',
    '[2초 동안 손으로 가로와 세로를 차례로 짚고 원을 그린다.]',
    '“두 방향이 함께 늘어나니 하늘에서 차지하는 넓이는 약 이십구 퍼센트 더 커져요.”',
    '[원 전체를 가리키고 마지막 장으로 넘긴다.]'
  ],[visual,november,angles,growth,'이번 두 시각의 겉보기 크기를 비교했다. 밝기나 달 표면의 실제 넓이 변화로 해석하지 않는다.']);
}
{
  const s = curtain('#323A53',{
    Title:title('검은 여백도 남겨요'),
    Subtitle:title('친구에게 보여 줄 땐 두 원본의 한 변을 같은 길이로 맞춰요'),
  });
  [366,914].forEach((cx,i)=>{
    image(s,i,box(cx-222,183,444,444),'검은 여백까지 남긴 정사각형 원본 전체.');
    label(s,'관측 날짜 '+(i+1),times[i].label,cx,666,494,45,21,flame);
  });
  notes(s,[
    '[1:26~1:40] “달만 꼭 맞게 잘라서 키우면 차이가 사라져요. 여백까지 넣고 두 그림의 크기를 맞춰요.”',
    '[2초 동안 왼쪽과 오른쪽의 검은 여백을 차례로 짚으며 상영을 마친다.]'
  ],[visual,pairSource,'검은 테두리는 두 원본에 포함된 하늘이다. 두 원본의 정사각형 범위를 유지한 채 같은 크기로 나란히 배치해야 겉보기 지름 비가 보존된다.']);
}
await finish(deck,dest,{requestedSlideCount:6, explicitTotalSlideCount:6,
  requiredNativeChartOwnerSlides:[],requiredNativeTableOwnerSlides:[]});
