import path from 'node:path';
import fs from 'node:fs/promises';

const [dest, brief, resources] = process.argv.slice(2);
if (!dest || !brief || !resources) throw Error('결과, 자료, 자원 경로를 차례로 지정하세요.');
const {createDeck, box, finish} = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const {layout, style, text, notes} = deck;
const sky = '#000000', twilight = '#233B88', ivory = '#FFF5E9', apricot = '#FFBE7C';

const data = await fs.readFile(path.join(brief, 'guide.md'), 'utf8');
const months = await Promise.all(data.split('\n').filter(x => /^\| 2025-/.test(x)).map(async row => {
  const [utc, file, distance, width] = row.slice(1).split('|').map(x=>x.trim());
  const date = utc.split(' ')[0].split('-').map(Number);
  const image = await fs.readFile(path.join(brief,file));
  return {utc, file, image, distance, day: date[1]+'월 '+date[2]+'일',
    arc: Number.parseFloat(width.replace(',','')), width};
}));
if(months.length!==2 || !months[0].utc.startsWith('2025-04') || !months[1].utc.startsWith('2025-11'))
  throw Error('제공한 두 시각을 확인하세요.');
const [april,november]=months, ratio=november.arc/april.arc;
const gains = [ratio, ratio**2].map(f=>Math.round((f-1)*100)+'%');
if(gains.join()!=='14%,29%') throw Error('발표 원고와 수치를 대조하세요.');

const src = {
  art: 'NASA Scientific Visualization Studio, Ernie Wright, Moon Phase and Libration, 2025, ID 5415. https://science.nasa.gov/svs/moon-phase-and-libration-2025/',
  pair: '진행자 참고 자료의 표. '+months.map(m=>m.file+' ('+m.utc+' UTC)').join(', ')+'. 둘 다 지구 중심에서 본 730 × 730픽셀 시각화로, 하늘의 같은 각도 범위를 담았다.',
  one: '11월 시각화 '+november.file+', '+november.utc+' UTC. 지구 중심 기준.',
  eph: 'NASA/JPL Horizons, DE441, 달 301, 지구 중심 500@399. 진행자 참고 자료의 두 조회 결과 첫 행. '+months.map(m=>m.utc+' UTC, '+m.distance+', '+m.width).join('. ')+'.',
  math: '4월을 기준으로 한 겉보기 지름의 배율은 2,007.712 ÷ 1,765.365이다. 작은 각도에서 원반의 넓이 배율은 이 값의 제곱이다. 중간 반올림 없이 각각 1을 빼고 100을 곱하면 약 13.7279%와 29.3403%다. 정수로 반올림했다.',
  scope: '진행자 참고 자료의 겉보기 지름과 원반 넓이 설명. 하늘에서 달이 차지한 넓이를 두 시각끼리 비교했다. 달의 밝기나 표면적은 계산에 쓰지 않았다.'
};
function type(pt,color=ivory,bold=false) {
  return style(pt,color,{bold,alignment:'center',wrap:'none'});
}
const cover = layout('심야 상영', {
  Title: [box(36,121,1208,187),type(100,ivory,true)],
  '상영 프로그램': [box(280,65,720,51),type(21,apricot),'body']
});
const header = {
  Title: [box(40,35,1200,77),type(37,ivory,true)],
  Subtitle: [box(60,112,1160,47),type(21,apricot)]
};
const pair = layout('같은 눈금의 두 밤', {
  ...header,
  '봄밤': [box(107,635,490,60),type(25,ivory,true),'body'],
  '가을밤': [box(683,635,490,60),type(25,ivory,true),'body']
});
const vote = layout('손가락으로 고르기', {
  ...header,
  '왼쪽 답': [box(29,453,370,68),type(27,apricot,true),'body'],
  '오른쪽 답': [box(881,453,370,68),type(27,apricot,true),'body']
});
function picture(s,m,frame,alt,crop) {
  const pic=s.images.add({blob:m.image,contentType:'image/jpeg',alt,position:frame,fit:crop?'cover':'contain'});
  if(crop)pic.crop=crop;
  pic.name = m.day+(crop?' 달의 위쪽 확대':' 달 원본');
  pic.lockAspectRatio=true;
}
function twin(s) {
  for(const [i,m] of months.entries()){
    picture(s,m,box(126+i*576,170,452,452),
      '2025년 '+m.day+'의 달. 흑색 여백을 포함한 원본 전체를 다른 날의 그림과 같은 비율로 놓았다.');
  }
}
function ballot(s,answered) {
  picture(s,november,box(414,170,452,452),'11월 5일의 달. 가운데를 지나는 폭과 그 안쪽 전체를 짚어 볼 수 있다.');
  for(const i of [0,1]){
    const accent=answered&&i===0;
    text(s,i?'오른쪽 비율':'왼쪽 비율',gains[i],box(29+852*i,271,370,181),
      type(105,accent?apricot:ivory,true));
  }
}
{
  const s=cover(sky,{Title:'달을 재는 밤','상영 프로그램':'과학관 심야 상영'});
  // The opening is a detail. Only the lower edge of this frame cuts into the lunar disk.
  picture(s,november,box(0,325,1280,395),'화면 아래로 떠오른 듯 보이는 11월 달의 윗부분.',
    {left:0,top:0,right:0,bottom:1-395/1280});
  notes(s,[
    '[0:00~0:10] “오늘 밤, 여러분의 손가락을 빌릴게요. 달을 한번 재 볼까요?”',
    '[2초 양손의 검지를 벌리고 달의 둥근 가장자리를 바라본다.] [다음 장으로 넘긴다.]'
  ],[src.art,src.one+' 도입 장면에서 위쪽 일부만 확대했다.']);
}
{
  const s=pair(sky,{
    Title:'어느 쪽 달이 더 커 보이나요?',
    Subtitle:'2025년 지구 중심에서 같은 눈금으로 본 달',
    '봄밤':april.day,'가을밤':november.day
  });
  twin(s);
  notes(s,[
    '[0:10~0:28] “한쪽 눈을 감고 양팔을 펴요. 두 검지로 왼쪽 달의 폭을 잡고, 그대로 오른쪽에 대 봐요.”',
    '[말하면서 두 검지의 간격을 유지한 채 옆으로 옮긴다.] “어느 쪽이 더 크죠?”',
    '[5초 두 달을 비교하고 고르는 동안 답을 말하지 않는다.] [손이 멎으면 넘긴다.]'
  ],[src.art,src.pair]);
}
{
  const s=pair(sky,{
    Title:'11월 5일엔 달이 더 가까워서 크게 보였어요',
    Subtitle:'지구 중심에서 달 중심까지의 거리',
    '봄밤':april.day+'   '+april.distance,'가을밤':november.day+'   '+november.distance
  });
  twin(s);
  s.placeholders.items.find(sh=>sh.name==='가을밤').text.get(november.distance).fill=apricot;
  notes(s,[
    '[0:28~0:44] “오른쪽이 더 크죠? 달이 지구를 도는 길은 조금 길쭉해요.”',
    '[두 거리 중 더 작은 오른쪽 값을 짚는다.] “달의 크기는 그대로인데 십일월엔 더 가까이 왔어요.”',
    '[1초 멈춰 달의 양끝을 보여 준 뒤 넘긴다.]'
  ],[src.art,src.pair,src.eph,'진행자 참고 자료의 공전 궤도 설명. 11월 5일에 두 중심 사이의 거리가 49,007 km 더 짧았다.']);
}
{
  const s=vote(sky,{
    Title:'지름은 얼마나 더 길어 보였을까요?',
    Subtitle:'11월의 달은 4월보다 약 29% 더 넓어 보였어요',
    '왼쪽 답':'손가락 하나','오른쪽 답':'손가락 둘'
  });
  ballot(s,false);
  notes(s,[
    '[0:44~1:06] “넓이는 약 이십구 퍼센트 늘었죠. 한가운데를 가로지른 지름은요?”',
    '[달의 왼쪽 끝에서 중심을 지나 오른쪽 끝까지 짚는다.] “십사 퍼센트면 하나, 이십구 퍼센트면 둘을 펴 보세요.”',
    '[7초 정답을 암시하지 않고 손가락 투표를 기다린다.] [모두 고르면 넘긴다.]'
  ],[src.art,src.one,src.eph,src.math]);
}
{
  const s=vote(sky,{
    Title:'가로로도 세로로도 더 커 보여요',
    Subtitle:'4월 13일에 비해 11월 5일에 늘어난 비율',
    '왼쪽 답':'겉보기 지름','오른쪽 답':'하늘을 가린 넓이'
  });
  ballot(s,true);
  s.placeholders.items.find(sh=>sh.name==='오른쪽 답').text.get('하늘을 가린 넓이').fill=ivory;
  notes(s,[
    '[1:06~1:25] “하나예요! 지름은 약 십사 퍼센트 더 길어 보였죠.”',
    '[2초 한 손가락을 들고 가로 폭을 짚는다.] “가로로 커진 부분까지 위아래로 늘어나요.”',
    '[두 손으로 세로 폭을 벌린 뒤 원 안을 훑는다.] “그래서 넓이는 약 이십구 퍼센트 늘었어요.”',
    '[1초 숫자와 아래 낱말을 함께 보게 하고 넘긴다.]'
  ],[src.art,src.one,src.eph,src.math,src.scope]);
}
{
  // Changing the background reveals the embedded black margins of the two unaltered originals.
  const s=pair(twilight,{
    Title:'두 그림의 검은 네모를 같은 크기로 맞춰요',
    Subtitle:'다른 그림은 먼저 눈금이 같은지 확인해요',
    '봄밤':april.day,'가을밤':november.day
  });
  twin(s);
  notes(s,[
    '[1:25~1:40] “친구에게 보여 줄 땐 이 검은 여백을 남겨요.”',
    '[2초 네모의 윗변 두 곳을 짚는다.] “달만 쏙 잘라서 같은 크기로 키우면, 차이가 사라져요.”',
    '[마지막 그림을 그대로 두고 상영을 마친다.]'
  ],[src.art,src.pair,'진행자 참고 자료의 검은 여백과 각도 범위 설명. 다른 각도 범위를 담은 그림끼리는 바깥 크기만 같게 맞춰도 눈금이 다를 수 있다.']);
}
await finish(deck,dest,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});
