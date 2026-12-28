import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const [dest, source, resources] = process.argv.slice(2);
assert(dest && source && resources);
const { createDeck, finish, box, quiet } = await import(path.resolve('tools/engine.mjs'));
const request = await fs.readFile(path.join(source, 'request.md'), 'utf8');
const entries = [...request.matchAll(/^\|\s*(윤슬|다온)\s*\|\s*(\d+)초\s*\|\s*(\d+)초\s*\|\s*(\d+)초\s*\|/gm)];
const riders = await Promise.all(entries.map(async ([, name, s, m, f], i) => {
  const file = i ? 'blue.png' : 'orange.png';
  const blob = await fs.readFile(path.join(source, file));
  return {
    name, file, blob, shirt: i ? '파란색' : '주황색', accent:i ? '#81ABFF':'#FF703A',
    start:+s, mid:+m, finish:+f, first:m-s, second:f-m, total:f-s,
  };
}));
const [a,b] = riders;
assert.deepEqual(riders.map(r=>[r.name,r.start,r.mid,r.finish]),[['윤슬',0,62,130],['다온',10,75,136]]);
assert.deepEqual(riders.map(r=>[r.first,r.second,r.total]),[[62,68,130],[65,61,126]]);
const startGap=b.start-a.start, splitGap=b.first-a.first, closingGap=a.second-b.second;
const margin=a.total-b.total, finishGap=b.finish-a.finish;
assert(margin===closingGap-splitGap && margin===startGap-finishGap);
const deck = createDeck('Noto Sans CJK KR Black');
const { text, style, layout, notes } = deck;
const black='#070709', flash='#D6FF2D', white='#FEFDF5';
const type = (pt, color, alignment='left', italic=false, options={}) =>
  style(pt,color,{verticalAlignment:'middle',wrap:'none',alignment,italic,...options});
const caption = (s,n,v,x,y,w,h,pt,c=white,alignment='left',italic=false) =>
  text(s,n,v,box(x,y,w,h),type(pt,c,alignment,italic));
const printTime = (s,who,value,x,y,w,h,pt,c) => {
  const shape=caption(s,who+' 기록',value+'초',x,y,w,h,pt,c,'right',true);
  shape.text.get('초').fontSize=40*4/3;
};
const descriptions=[];
function crop(s,r,position,x,y,w,subject) {
  const h=w*position.height/position.width;
  assert(x>=0 && y>=0 && x+w<=1536 && y+h<=1024);
  const edges={left:x/1536,top:y/1024,right:1-(x+w)/1536,bottom:1-(y+h)/1024};
  const alt=r.shirt+' 유니폼을 입은 '+r.name+' 선수의 '+subject+'. 축제를 위해 AI로 그린 가상 선수의 모습입니다.';
  descriptions.push(alt);
  s.images.add({blob:r.blob,contentType:'image/png',position,crop:edges,alt});
}
const sourceLabel='바람제 계측실 가상 기록지';
function show(s,cues,details,people=riders) {
  notes(s,cues,[
    sourceLabel+'의 '+details,
    '행사 제공 AI 삽화 '+people.map(r=>r.file+'('+r.name+')').join(', ')+'. 특정 시각의 경기 장면을 재현한 그림이 아니다.'
  ]);
}
// The two posters bookend the replay. The first finisher opens it, the winner closes it.
const cover=layout('바람제 포스터',{
  Title:[box(752,141,525,384),type(115,black,'left',true,{lineSpacing:0.9})],
  Subtitle:[box(768,552,467,76),type(28,black)]
});
{
  const s=cover(flash,{Title:'오늘의\n레이스',Subtitle:'사이클 개인 기록전'});
  caption(s,'축제명','바람제',768,51,300,71,32,black,'left',true);
  crop(s,a,box(0,0,744,680),354,0,1114,'오른쪽으로 질주하는 옆모습과 자전거 앞바퀴');
  show(s,[
    '[0:00~0:10] [주황색 선수를 가리킨다]',
    '“결승선을 맨 먼저 지난 윤슬 선수! 그때 함성, 기억나시죠? 출발선으로 돌아갑니다.”',
  ],'결승선 통과 시각. 윤슬 130초, 다온 136초.',[a]);
}
const start=layout('출발',{
  Title:[box(44,18,848,116),type(53,white,'left',true)],
});
{
  const s=start(black,{Title:'다온은 '+startGap+'초 뒤에 출발!'});
  caption(s,'계측 기준','경기장 시계',905,43,311,76,25,white,'right');
  for (const [i,r] of riders.entries()) {
    const x=i*640;
    crop(s,r,box(x,164,640,292),220,512,906,'페달을 밟는 발과 자전거 체인');
    caption(s,r.name+' 이름',r.name,x+48,504,174,127,50,r.accent,'left',true);
    printTime(s,r.name,r.start,x+207,455,350,223,133,white);
  }
  show(s,[
    '[0:10~0:25] [왼쪽부터 오른쪽으로 두 발과 출발 시각을 짚는다]',
    '“경기장 시계는 딱 한 대예요. 영 초에 주황색 윤슬, 십 초에 파란색 다온이 출발합니다.”',
    '“각자 출발해서 결승선까지 덜 걸린 선수가 이깁니다.”',
  ],'출발 시각과 개인 기록전 규칙. 10 − 0 = 10초.');
}
// Keep the two riders on separate rows. Only the displayed result changes on the reveal.
const lanes=layout('두 선수의 기록',{
  Title:[box(43,11,806,124),type(51,white,'left',true)],
  '윗줄 선수':[box(425,226,385,77),type(40,a.accent,'center',true),'body'],
  '아랫줄 선수':[box(425,471,385,77),type(40,b.accent,'center',true),'body'],
  '왼쪽 항목':[box(408,136,421,58),type(21,white,'center'),'body'],
  '윗줄 기록':[box(420,296,396,92),type(33,white,'center'),'body'],
  '아랫줄 기록':[box(420,541,396,92),type(33,white,'center'),'body'],
});
function pair({title,lead,step,heading,header}) {
  const isClock=step==='finish', isSplit=step==='first', light=isClock?white:flash;
  const context=r=>isClock?r.start+'초 출발':(isSplit?r.mid:r.finish)+'초 − '+r.start+'초 =';
  const s=lanes(black,{Title:title,'윗줄 선수':a.name,'아랫줄 선수':b.name,
    '왼쪽 항목':heading,'윗줄 기록':context(a),'아랫줄 기록':context(b)});
  caption(s,'해설',lead,733,40,485,74,21,white,'right');
  caption(s,'오른쪽 항목',header,840,136,370,58,21,light,'center');
  for(const [i,r] of riders.entries()) {
    const y=203+i*245;
    if(isSplit) crop(s,r,box(0,y,423,221),744,311,549,'핸들을 쥔 두 손과 앞바퀴 윗부분');
    else crop(s,r,box(0,y,445,221),681,i?16:44,559,'경기용 안경과 옆얼굴을 확대한 모습');
    printTime(s,r.name,r[step],isSplit?777:832,y-1,376,216,116,light);
  }
  return s;
}
{
  const s=pair({title:'전반은 윤슬이 '+splitGap+'초 빨라요',lead:'중간 지점 통과는 13초 차이',
    step:'first',heading:'중간 통과 시각 − 출발 시각',header:'전반에 걸린 시간'});
  show(s,[
    '[0:25~0:44] [핸들을 쥔 두 손에서 가운데 식의 첫 수로 시선을 옮긴다]',
    '“중간 지점입니다! 윤슬은 육십이 초, 다온은 칠십오 초에 통과합니다. 시계로는 십삼 초 차이죠.”',
    '[아래 식에서 출발 시각을 빼고 오른쪽 두 기록을 짚는다]',
    '“다온이 출발을 기다린 십 초를 빼면 육십오 초. 전반은 윤슬이 삼 초 빨랐습니다.”',
  ],'출발 및 중간 지점 통과 시각. 75 − 62 = 13초. 전반 소요 시간은 윤슬 62 − 0 = 62초, 다온 75 − 10 = 65초. 65 − 62 = 3초.');
}
{
  const s=pair({title:'누가 이겼을까요?',lead:'출발부터 완주까지 덜 걸린 선수가 우승!',
    step:'finish',heading:'경기장 시계',header:'결승선 통과 시각'});
  show(s,[
    '[0:44~1:05] [두 선수의 옆얼굴이 나타나면 오른쪽 위부터 두 결승 시각을 짚는다]',
    '“백삼십 초, 윤슬이 먼저 들어옵니다! 육 초 뒤, 다온도 결승선을 지납니다.”',
    '[두 출발 시각을 짚고 객석을 본다]',
    '“자, 우승은 누구일까요? 한 명만 골라 이름을 외쳐 주세요!”',
    '[0:59부터 6초 침묵하며 답을 기다린 뒤 다음 장을 연다]',
  ],'출발 및 결승선 통과 시각. 윤슬은 0초 출발, 130초 통과. 다온은 10초 출발, 136초 통과. 136 − 130 = 6초.');
}
{
  const s=pair({title:'다온, '+margin+'초 차 우승!',lead:startGap+'초 늦게 출발해 '+finishGap+'초 늦게 도착',
    step:'total',heading:'결승 시각 − 출발 시각',header:'전체 소요 시간'});
  show(s,[
    '[1:05~1:21] [아래의 큰 숫자에서 바뀐 십의 자리를 짚는다]',
    '“다온입니다! 백삼십육 초에서 출발 시각 십 초를 빼면 백이십육 초!”',
    '[윤슬의 기록과 나란히 비교한다]',
    '“윤슬은 영 초에 출발해서 그대로 백삼십 초. 다온이 사 초 덜 걸렸습니다!”',
  ],'전체 소요 시간 계산. 윤슬 130 − 0 = 130초, 다온 136 − 10 = 126초. 130 − 126 = 4초.');
}
const close=layout('기록과 우승 선수',{
  Title:[box(38,20,1196,120),type(54,black,'left',true)],
});
{
  const s=close(flash,{Title:'후반엔 다온이 '+closingGap+'초 더 빨랐어요'});
  const values=[['소요 시간','윤슬','다온'],['전반',a.first+'초',b.first+'초'],['후반',a.second+'초',b.second+'초'],['전체',a.total+'초',b.total+'초']];
  const table=s.tables.add({rows:4,columns:3,left:671,top:187,width:544,height:379,
    columnWidths:[153,188,203],values});
  table.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false};
  const clear={top:quiet,bottom:quiet,left:quiet,right:quiet};
  const rowHeight=[73,99,99,108];
  for (let i=0;i<4;i++) {
    table.rows[i].height=rowHeight[i];
    for(let j=0;j<3;j++) {
      const cell=table.getCell(i,j);
      cell.fill=flash;
      cell.borders={...clear,...(i===0||i===2 ? {bottom:{style:'solid',width:i===0?2:4,fill:black}}:{})};
      cell.margins={left:0,right:4,top:0,bottom:0};
      cell.anchor='center';
      cell.text.style=type(i===0?23:j===0?31:40,black,j===0?'left':'right',i===3);
    }
  }
  caption(s,'기록 차이','후반에 번 7초 − 전반에 뒤진 3초 = 4초',671,594,600,72,21,black);
  crop(s,b,box(0,154,652,547),255,0,1218,'질주하는 옆모습과 자전거');
  show(s,[
    '[1:21~1:40] [표에서 전반을 짚고 후반 두 수를 비교한다]',
    '“전반엔 다온이 삼 초 뒤졌죠. 후반은 윤슬 육십팔 초, 다온 육십일 초!”',
    '“칠 초를 벌어서 사 초 차 우승! 그 사 초만큼 두 선수에게 박수!”',
    '[1:36부터 4초 동안 함께 박수 치며 마친다]',
  ],'구간별 소요 시간. 후반은 윤슬 130 − 62 = 68초, 다온 136 − 75 = 61초. 68 − 61 = 7초. 62 + 68 = 130초, 65 + 61 = 126초. 7 − 3 = 4초. 기록만으로는 역전 시점이나 위치를 알 수 없다.',[b]);
}
await fs.mkdir(dest);
const stage = path.join(dest,'source');
await finish(deck,stage,{explicitTotalSlideCount:6,requiredNativeTableOwnerSlides:[6],requiredNativeChartOwnerSlides:[]});

// Preserve picture descriptions after export and reuse the byte-identical PNG media.
const command=(program,...args)=>execFileSync(program,args,{encoding:'utf8'});
const input=path.join(stage,'out','deck.pptx');
const script=path.join(resources,'scripts','picture_text.py');
const review=path.join(stage,'private','pictures.json');
const reduced=path.join(stage,'private','figures.pptx');
const inventory=JSON.parse(command('python3',script,input));
assert.equal(inventory.pictures.length,descriptions.length);
inventory.pictures.forEach((item,i)=>{item.description=descriptions[i]});
await fs.writeFile(review,JSON.stringify(inventory));
command('python3',script,input,'--descriptions',review,'--save-as',reduced);
command('python3','tools/compact_media.py',reduced,path.join(dest,'candidate.pptx'));
command(process.execPath,'tools/refinalize.mjs',dest,input,'Noto Sans CJK KR Black','12192000,6858000','6','6','-','--review');
const saved=path.join(dest,'out','deck.pptx');
const read=JSON.parse(command('python3',script,saved));
assert.deepEqual(read.pictures.map(item=>item.description),descriptions);
console.log('Saved',saved);
