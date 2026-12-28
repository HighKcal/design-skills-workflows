import path from 'node:path';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
const [destination, materials, resources] = process.argv.slice(2);
if (!destination || !materials || !resources) throw Error('결과, 제공 자료, 작업 자원 경로가 필요합니다.');
const { createDeck, box, finish } = await import(path.resolve('tools/engine.mjs'));
const guide = await fs.readFile(path.join(materials, 'guide.md'), 'utf8');
const rows = guide.split('\n').filter(row => row.startsWith('| 2025-')).map(row => {
  const [utc,file,km,arcsec] = row.slice(1).split('|').map(field=>field.trim());
  const number = field => Number(field.split(' ')[0].replaceAll(',',''));
  return {utc,file,km:number(km),arcsec:number(arcsec)};
});
if (rows.length !== 2) throw Error('두 시각을 확인하세요.');
const [april,november] = rows;
const frames = await Promise.all(rows.map(({file}) => fs.readFile(path.join(materials, file))));
const ratio = november.arcsec / april.arcsec;
const diameter = Math.round((ratio - 1) * 100);
const area = Math.round((ratio * ratio - 1) * 100);
const delta = april.km - november.km;
if (diameter !== 14 || area !== 29 || delta !== 49007) throw Error('자료가 바뀌어 진행 원고를 다시 확인해야 합니다.');
const number = n => n.toLocaleString('ko-KR');
const credit = 'NASA Scientific Visualization Studio, Moon Phase and Libration, 2025, ID 5415. Ernie Wright. https://science.nasa.gov/svs/moon-phase-and-libration-2025/';
const first = '2025년 4월 13일 00시 UTC';
const next = '2025년 11월 5일 13시 UTC';
const source = 'NASA/JPL Horizons, 달 301, 지구 중심 500@399, DE441. '+first+'와 '+next+'.';
const photo = (which='both') => credit+' '+(
  which==='april' ? first+' ('+april.file+')' : which==='november' ? next+' ('+november.file+')' :
  '왼쪽은 '+first+' ('+april.file+'), 오른쪽은 '+next+' ('+november.file+').');
const numbers = '겉보기 지름은 4월 1,765.365각초, 11월 2,007.712각초. 4월 기준으로 지름비 r = 2,007.712 ÷ 1,765.365. 지름은 (r − 1) × 100 ≈ 13.73%, 원반 넓이는 (r² − 1) × 100 ≈ 29.34% 증가. 중간 반올림 없이 계산해 마지막에 정수로 표시했다.';

const deck = createDeck('Noto Serif CJK KR');
const {layout, text, style, notes} = deck;
const night = '#000000', light = '#FFF8E8', amber = '#FFAE67', dusk = '#354D65';
const font = (pt, color=light, bold=false, alignment='left') =>
  style(pt,color,{alignment,bold,wrap:'none',verticalAlignment:'middle'});
const center = (pt,color=light,bold=false)=>font(pt,color,bold,'center');
const slot = (x,y,w,h,typography) => [box(x,y,w,h),typography,'body'];
const title = (y,h,pt,color=light) => [box(30,y,1220,h),center(pt,color,true)];
const line = (slide,name,str,x,y,w,h,typography) => text(slide,name,str,box(x,y,w,h),typography);
const descriptions=[];
function frame(slide,id,alt,position,crop) {
  descriptions.push(alt);
  const img=slide.images.add({
    blob:frames[id],contentType:'image/jpeg',alt,position,
    ...(crop ? {crop} : {fit:'contain'})
  });
  img.name=(id===0?'4월 13일':'11월 5일')+(crop?' 달의 일부':' 달 전체');
  img.lockAspectRatio=true;
  return img;
}
function disk(slide,id,alt,x,y,size) {
  return frame(slide,id,alt,box(x,y,size,size));
}

const opening = layout('달이 떠오르는 밤',{
  Title:title(91,174,95),
  '상영 안내':slot(40,35,1200,51,center(19,amber))
});
const measure = layout('손가락 사이의 달',{
  '관측일':slot(75,100,474,65,font(26,amber)),
  Title:[box(71,268,488,106),font(50,light,true)]
});
const reveal = layout('지름과 넓이',{
  Title:title(15,83,33),
  '왼쪽 날짜':slot(34,531,410,58,center(20)),
  '오른쪽 날짜':slot(836,531,410,58,center(20)),
  '가로와 세로':slot(40,606,1200,80,center(24))
});
const project = layout('같은 눈금의 두 원반',{
  Title:title(13,84,34),
  '왼쪽 날짜':slot(123,570,460,49,center(19,amber)),
  '오른쪽 날짜':slot(697,570,460,49,center(19,amber))
});
function pair(bg,heading,left,right) {
  const slide=project(bg,{Title:heading,'왼쪽 날짜':'4월 13일','오른쪽 날짜':'11월 5일'});
  disk(slide,0,left,123,105,460);
  disk(slide,1,right,697,105,460);
  return slide;
}

// 표지에서만 위쪽 가장자리를 크게 보여 준다. 나머지는 검은 여백까지 온전히 둔다.
{
  const slide=opening(night,{Title:'달을 재는 밤','상영 안내':'과학관 심야 상영'});
  frame(slide,1,'11월 달의 위쪽 가장자리를 확대한 장면. 밝은 원호가 화면 아래에서 떠오른다.',
    box(0,274,1280,446),{left:0.12,right:0.12,top:0,bottom:1-446*0.76/1280});
  notes(slide,[
    '[0:00~0:08] “오늘 밤엔 손가락 두 개로 달을 재 볼까요?”',
    '[2초 엄지와 검지를 벌려 보인 뒤 온전한 달로 넘긴다.]'
  ],[photo('november'),'지구 중심에서 북쪽을 위로 본 보름 무렵의 시각화. 표지에만 원본의 위쪽 일부를 확대했다.']);
}
{
  const slide=measure(night,{'관측일':'2025년 4월 13일',Title:'지름을 재 봐요'});
  line(slide,'관찰 동작','한쪽 눈을 감고 두 손끝으로',75,420,483,58,font(24));
  line(slide,'손끝 위치','달의 위아래를 잡아요.',75,479,483,58,font(24));
  disk(slide,0,'4월의 달 전체. 원반의 맨 위와 맨 아래에 손끝을 맞출 수 있다.',566,22,676);
  notes(slide,[
    '[0:08~0:24] “사월의 달이에요. 한쪽 눈을 감고 엄지와 검지 사이에 달을 꼭 맞춰 보세요.”',
    '[5초 앞줄에서는 팔을 굽혀 손을 눈 쪽으로 당기는 시범을 보인다. 두 손끝을 맞출 때까지 기다린다.]',
    '“손은 그대로!” [팔과 손가락을 고정한 채 바로 넘긴다.]'
  ],[photo('april'),'두 시각화는 같은 각도 범위를 그린다. 손가락은 차이를 가늠하는 용도다.']);
}
{
  const slide=measure(night,{'관측일':'2025년 11월 5일',Title:'그럼 지름은?'});
  line(slide,'넓이 비교','4월보다 넓이가 약 '+area+'% 늘었어요.',75,186,486,62,font(22));
  line(slide,'지름 증가율 선택지',diameter+'%   '+area+'%',71,415,492,126,font(66,amber,true));
  disk(slide,1,'11월의 달 전체. 직전 4월 장면과 중심과 눈금이 같다. 손끝과 원반 가장자리를 비교해 본다.',566,22,676);
  notes(slide,[
    '[0:24~0:46] “같은 눈금이에요. 달이 손끝을 넘었나요?” [2초 손끝과 달의 가장자리를 보게 한다.]',
    '“넓이는 약 이십구 퍼센트 늘었죠. 지름은 십사 퍼센트일까요, 이십구 퍼센트일까요?”',
    '[6초 두 보기를 차례로 짚고 아이들이 하나를 골라 외치도록 기다린 뒤 넘긴다.]'
  ],[photo('november'),source,numbers]);
}
{
  const slide=reveal(night,{Title:'11월의 달은 4월보다 이만큼 더 커 보여요','왼쪽 날짜':'4월 13일','오른쪽 날짜':'11월 5일',
    '가로와 세로':'가로도 세로도 길어져서 넓이가 더 많이 늘어요.'});
  disk(slide,0,'4월 원반 전체. 같은 눈금으로 놓은 오른쪽 11월의 달보다 작아 보인다.',34,119,410);
  disk(slide,1,'11월 원반 전체. 4월에 비해 보이는 지름이 약 14%, 하늘에서 차지하는 넓이가 약 29% 늘었다.',836,119,410);
  for (const [y,label,value,tint] of [[135,'겉보기 지름',diameter,amber],[355,'보이는 넓이',area,light]]) {
    line(slide,label+' 안내',label,448,y,384,49,center(21));
    const statistic=line(slide,label+' 증가율','약 '+value+'%',448,y+49,384,122,center(68,tint,true));
    statistic.text.get('약 ').fontSize=28*4/3;
    statistic.text.get('약 ').bold=false;
  }
  notes(slide,[
    '[0:46~1:07] “십일월의 달이 더 커 보이죠? 눈에 보이는 지름은 약 십사 퍼센트 늘었어요.”',
    '[2초 왼쪽 달의 중심을 지나 위에서 아래까지 손으로 긋는다.]',
    '“가로도 세로도 늘어나니 하늘에서 차지하는 넓이는 약 이십구 퍼센트나 늘죠.”',
    '[양손을 위아래와 좌우로 벌린 뒤 거리로 넘긴다.]'
  ],[photo(),source,numbers,'작은 각도에서 달을 원으로 보아 구한 겉보기 넓이다. 밝기나 달 표면 자체의 넓이를 뜻하지 않는다.']);
}
{
  const slide=pair(night,'11월에는 달이 지구에 '+number(delta)+' km 더 가까웠어요',
    '지구 중심에서 405,996 km 떨어진 4월 달 전체. 오른쪽보다 작아 보인다.',
    '지구 중심에서 356,989 km 떨어진 11월 달 전체. 같은 눈금으로 보니 왼쪽보다 크게 보인다.');
  [april,november].forEach(({km},i) => line(slide,i?'11월 거리':'4월 거리',number(km)+' km',123+i*574,617,460,70,center(29,light,true)));
  notes(slide,[
    '[1:07~1:25] “달이 지구를 도는 길은 살짝 길쭉해서 거리가 달라져요.”',
    '[2초 왼쪽과 오른쪽의 지구 중심부터 달 중심까지 거리를 차례로 짚는다.]',
    '“달의 실제 크기는 그대로예요. 이날은 더 가까워서 더 크게 보였죠.” [달의 둘레와 바깥의 검은 부분을 차례로 짚은 뒤 넘긴다.]'
  ],[photo(),source,'지구 중심과 달 중심 사이의 거리 차이. 405,996 km − 356,989 km = 49,007 km. 이 두 시각의 비교에만 해당한다.','진행자 참고 자료, 지구 중심에서 보는 보름 무렵의 달. 공전 궤도와 겉보기 지름 설명.']);
}
{
  const slide=pair(dusk,'검은 여백까지 한 장이에요',
    '검은 정사각형에 둘러싸인 4월 달 전체. 오른쪽과 바깥 네모의 크기가 같고 검은 여백은 더 넓다.',
    '같은 크기의 검은 정사각형 안에 11월 달의 둘레가 온전히 보인다. 위아래의 여백이 좁다.');
  line(slide,'친구에게 다시 보여 주기','친구에게 보여 줄 땐 두 정사각형을 같은 크기로 놓아요.',19,622,1242,68,center(24));
  notes(slide,[
    '[1:25~1:40] “밤하늘에 숨어 있던 네모가 보이나요?” [3초 두 그림 바깥의 검은 모서리를 따라 짚는다.]',
    '“달끼리 크기를 맞추면 차이가 사라져요. 두 네모를 맞춰 주세요.”',
    '[마지막 화면을 유지한 채 상영을 마친다.]'
  ],[photo(),'두 원본은 각각 730 × 730픽셀로 검은 여백까지 같은 각도 범위를 담았다. 원본 전체를 같은 크기로 놓아야 한다.']);
}
// 그림마다 편집할 수 있는 설명을 보존한 뒤 동일한 원본 바이트만 재사용한다.
const work = path.join(destination,'private');
await fs.mkdir(destination);
await fs.mkdir(work);
const stage=path.join(work,'export');
await finish(deck,stage,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});
const run = (program,...args)=>execFileSync(program,args,{encoding:'utf8'});
const src=path.join(stage,'out','deck.pptx');
const describe=path.join(resources,'scripts','picture_text.py');
const list=JSON.parse(run('python3',describe,src));
if(list.pictures.length!==descriptions.length) throw Error('저장한 그림 개수를 확인하세요.');
const change=list.pictures.some((pic,i)=>pic.description!==descriptions[i]);
const annotated=path.join(work,'annotated.pptx');
if(change) {
  list.pictures.forEach((pic,i)=>pic.description=descriptions[i]);
  const edits=path.join(work,'descriptions.json');
  await fs.writeFile(edits,JSON.stringify(list));
  run('python3',describe,src,'--descriptions',edits,'--save-as',annotated);
}
const revised=path.join(destination,'candidate.pptx');
run('python3','tools/compact_media.py',change?annotated:src,revised);
run(process.execPath,'tools/refinalize.mjs',destination,src,deck.fontPolicy.families[0],'12192000,6858000','6','-','-');
await fs.rename(revised,path.join(work,'candidate.pptx'));
await fs.rename(path.join(stage,'preview'),path.join(destination,'preview'));
await fs.rename(path.join(destination,'checks.json'),path.join(work,'checks.json'));
console.log('Saved',path.join(destination,'out','deck.pptx'));
