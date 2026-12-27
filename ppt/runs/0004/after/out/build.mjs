import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const [outDir,materials,skill]=process.argv.slice(2).map(s=>path.resolve(s));
const source = (name,encoding) => fs.readFile(path.join(materials,name),encoding);
const materialsText=await source('자료.md','utf8');
const readings=(await source('수위.csv','utf8')).trim().split(/\r?\n/).slice(1).map(row=>row.split(','));
assert.deepEqual(readings.map(r=>[r[0],r[1],r[3],r[5]]),[
  ['2000-07-06','후버댐','6123','일별 관측'],['2022-07-03','후버댐','6123','일별 관측']
]);
const date=i=>readings[i][0].split('-').map((s,k)=>Number(s)+'년월일'[k]).join(' ');
const feetText = n => (n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const [early,late] = readings.map(r=>Number(r[2].replace('.','')));
const delta = early-late;
assert.equal(delta,16078);
const micrometres=delta*3048;
const meters = Math.round(micrometres/1e6);
const meterText=(micrometres/1e6).toFixed(6);
const imgNames=['lakemead_etm_2000188_lrg.jpg','lakemead_oli2_2022184_lrg.jpg'];
for (const line of [...imgNames,'0.3048','5,505 × 4,588',date(0),date(1)]) assert.ok(materialsText.includes(line));
const photos=await Promise.all(imgNames.map(n=>source(n)));
const urls=[...materialsText.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m=>m[1]);
const [imageLink,placeLink,recordLink,conversionLink]=urls;
const imageCredits = index => [
  'NASA Earth Observatory, Lake Mead Keeps Dropping. '+(index==null?date(0)+', '+date(1):date(index))+' Landsat 자연색 영상. '+imageLink,
  '영상 제작 NASA Earth Observatory의 Lauren Dauphin. Landsat 관측 U.S. Geological Survey. '+(index==null?imgNames.join(', '):imgNames[index])
];
const family='Noto Sans CJK KR';
const deck=createDeck(family);
const {presentation,text,style,layout,notes}=deck;
const navy='#081F30',paper='#FAF8F0',sand='#FFD197',teal='#006660',secondary='#2A484E',white='#FFFFFF';
const lettering=(pt,color,bold=false,alignment='left')=>style(pt,color,{bold,alignment,wrap:'none'});
const header=(color)=>[box(54,26,1172,77),lettering(35,color,true)];
const sub=(color)=>[box(56,111,1168,54),lettering(22,color)];
const heading=s=>{assert(!s.endsWith('.'));return s;};
const cover=layout('미드호 위성사진',{
  Title:[box(57,158,467,332),lettering(54,paper,true)],
  Subtitle:[box(60,539,462,115),lettering(21,sand)]
});
const observing=layout('같은 곳 관찰',{
  Title:header(paper),Subtitle:sub(paper)
});
const explain=layout('관찰과 측정',{
  Title:header(navy),Subtitle:sub(secondary)
});
const pictures=[];
const addPhoto=(s,index,name,alt,position,cx,cy,span)=>{
  const w=span,h=w*position.height/position.width;
  const crop={left:(cx-w/2)/5505,top:(cy-h/2)/4588,right:1-(cx+w/2)/5505,bottom:1-(cy+h/2)/4588};
  assert.ok(Object.values(crop).every(n=>n>=0&&n<1));
  const im=s.images.add({blob:photos[index],contentType:'image/jpeg',alt,position,crop});
  im.name=name;
  pictures.push({name,alt});
};
const p1=cover(navy,{
  Title:heading('사진에서\n어디까지\n알 수 있을까?'),
  Subtitle:heading('미국 미드호 위성사진\n'+date(0))
});
addPhoto(p1,0,'미드호의 모습',
  '2000년 7월 6일 미드호 위성사진. 황갈색 산지 아래쪽을 가로지르는 짙은 남색 호수에서 한 갈래가 위로 길게 뻗어 있습니다.',
  box(540,0,740,720),2752.5,2294,740*4588/720);
notes(p1,[
 '첫 25초. “같은 곳을 두 번 찍었어요. 사진으로 어디까지 알 수 있을까요?”',
 '오른쪽 사진 하단에서 가운데를 거쳐 위로 천천히 짚는다. “갈색 산 사이에 짙은 남색으로 보이는 곳이 미국 미드호예요. 위로 길게 뻗은 갈래를 오버턴 암이라고 해요.”',
 '“그 가운데 작은 섬을 찾아볼까요?” 3초 동안 기다렸다가 두 날짜의 사진을 함께 보여 준다.'
],[...imageCredits(0),'오버턴 암 위치는 NASA의 미드호 지명도 20쪽 참조. '+placeLink]);
const p2=observing(navy,{
 Title:heading('섬과 왼쪽 물가 사이가 어떻게 달라졌나요?'),
 Subtitle:heading('왼쪽 사진 한가운데 있는 섬을 찾고 오른쪽 사진에서 같은 곳을 짚어 보세요')
});
for (const i of [0,1]){
 const x=[56,652][i];
 const alt=i===0
   ? '2000년 7월 6일 오버턴 암 일부. 가운데 둥근 섬과 왼쪽 산기슭 사이에 짙고 매끈한 남색 띠가 세로로 보입니다.'
   : '2022년 7월 3일 같은 범위의 오버턴 암. 가운데 둥근 부분과 왼쪽 산기슭 사이에 밝고 얼룩덜룩한 모래색 띠가 세로로 보입니다.';
 addPhoto(p2,i,date(i)+' 오버턴 암',alt,box(x,189,572,422),3089,1958,520);
 text(p2,'촬영일 '+(i+1),date(i),box(x,623,572,61),lettering(23,sand,true,'center'));
}
notes(p2,[
 '약 60초. “같은 곳을 똑같이 확대했어요. 위가 북쪽이에요. 왼쪽은 2000년 7월 6일, 오른쪽은 2022년 7월 3일이에요.”',
 '왼쪽 사진 가운데의 둥근 섬에서 바로 왼쪽 산기슭까지 수평으로 짚는다. 오른쪽 사진에서도 같은 길을 짚는다. “섬에서 왼쪽으로 손끝을 옮겨 봐요. 물은 짙고 매끈해 보여요. 2000년에는 두 갈색 땅 사이에 매끈한 남색 띠가 있어요. 2022년에는 얼룩덜룩한 모래색 띠가 있어요.”',
 '“언제 손끝이 물을 건넜을까요? 어떻게 알았나요?” 8초간 조용히 기다린 뒤 옆 사람과 한마디씩 나누게 한다.',
 '한 사람의 답을 듣고 “그 틈을 더 키워 볼게요.”라고 말한 뒤 다음 장을 연다.'
],imageCredits());
const p3=explain(paper,{Title:heading('작은 섬이 왼쪽 물가와 맞닿아 보여요')});
for (const i of [0,1]){
 const y=[132,365][i];
 const alt=i===0
   ? '2000년 7월 6일 미드호의 섬 왼편을 더 확대한 사진. 왼쪽 산기슭과 오른쪽 둥근 섬 사이로 짙은 남색 물길이 세로로 이어집니다.'
   : '2022년 7월 3일 같은 곳을 더 확대한 사진. 왼쪽 산기슭과 오른쪽 둥근 부분 사이에 밝은 땅이 이어지고, 그 오른편에 짙은 물이 보입니다.';
 addPhoto(p3,i,date(i)+' 물가 확대',alt,box(56,y,523,210),3060,1962,313);
 text(p3,'촬영일 '+(i+1),date(i),box(634,y+18,580,54),lettering(21,teal,true));
 text(p3,'물가 관찰 '+(i+1),i===0?'섬과 왼쪽 산기슭 사이에\n짙은 남색 물길이 있어요.':'물길이 있던 자리에\n밝은 땅이 이어져 있어요.',
   box(633,y+76,580,118),lettering(25,navy));
}
text(p3,'다음 질문','물길의 폭을 보면 수면 높이가 몇 미터 달라졌는지도 알 수 있을까요?',
 box(54,608,1172,76),lettering(24,teal,true));
notes(p3,[
 '약 40초. 위가 2000년, 아래가 2022년이라고 말한다. 두 사진 모두 가운데 섬에서 왼쪽 산기슭까지 차례로 짚는다. “위 사진에선 손끝이 물을 건넜어요. 아래에선 밝은 땅이 이어져요.”',
 '“사진에서 물길의 폭을 따라 손을 옆으로 움직였어요. 수면 높이를 재려면 어느 방향으로 움직여야 할까요?” 손을 좌우로 움직인 뒤 잠시 멈춘다.',
 '5초 뒤 손을 위아래로 움직인다. “위아래죠. 물가가 얼마나 가파른지 모르니 폭만으로 높이 차이를 알긴 어려워요. 기록을 볼까요?”'
],imageCredits());
const p4=explain(paper,{
 Title:heading('수면 높이 차이는 두 사진만으로 잴 수 없어요'),
 Subtitle:heading('후버댐에서 해수면을 기준으로 잰 미드호의 수면 높이를 비교해 봐요')
});
const tab=p4.tables.add({
 rows:3,columns:2,left:56,top:216,width:620,height:252,columnWidths:[315,305],
 values:[['관측일','수면 높이(ft)'],[date(0),feetText(early)],[date(1),feetText(late)]]
});
tab.name='후버댐의 미드호 일별 수면 높이';
tab.styleOptions={headerRow:true,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
const rule={style:'solid',width:1.5,fill:'#ABC1BC'};
for(let r=0;r<3;r++){
 tab.rows[r].height=[72,90,90][r];
 for(let c=0;c<2;c++){
  const cell=tab.getCell(r,c);
  cell.fill=r===0?navy:paper;
  cell.margins={left:21,right:21,top:0,bottom:0};
  cell.anchor='center';
  cell.borders={top:r===2?rule:quiet,bottom:r?rule:quiet,left:quiet,right:quiet};
  cell.text.style=style(r===0?20:22,r===0?white:navy,{
    alignment:c?'right':'left',verticalAlignment:'middle',bold:!r||c===1,wrap:'none'
  });
 }
}
text(p4,'기준과 단위','두 기록의 차이는 '+feetText(delta)+'피트(ft)예요.',
 box(56,488,637,65),lettering(18.5,secondary));
text(p4,'비교 기준',date(1)+' 수면은\n'+date(0)+'보다',
 box(713,204,510,84),lettering(21,secondary,false,'center'));
const result=text(p4,'미터로 본 수면 높이 변화','약 '+meters+' m\n낮아졌어요',
 box(713,284,510,264),lettering(35,teal,true,'center'));
result.text.get('약 '+meters+' m').fontSize=52*96/72;
result.text.get(String(meters)).fontSize=90*96/72;
text(p4,'마무리 질문','사진과 관측 기록에서 각각 무엇을 알았나요? 한 문장씩 말해 볼까요?',
 box(54,601,1172,80),lettering(24,navy,true));
notes(p4,[
 '마지막 55초. 표의 관측일과 수치를 한 줄씩 짚고 모두 소리 내어 읽는다. “후버댐에서 해수면을 기준으로 쟀어요. 2000년 7월 6일에는 1,203.54피트, 2022년 7월 3일에는 1,042.76피트예요.”',
 '표 아래의 차이와 오른쪽 미터 값을 짚으며 “두 번째 날 수면이 '+feetText(delta)+'피트 더 낮았어요. 위아래로 약 '+meters+'미터 차이예요.”',
 '“사진에서 무엇을 봤나요? 기록으로는 무엇을 알았나요?” 10초 동안 짝에게 설명하거나 혼자 답을 떠올리게 한다.',
 '한 사람의 말을 듣고 필요할 때만 보충한다. “사진 속 물길 자리에 땅이 보였어요. 기록상 2022년 촬영일의 수면이 약 '+meters+'미터 낮았어요.”'
],[
 'U.S. Bureau of Reclamation, RISE 6123. 미드호 후버댐 지점 일별 수면 표고. 수위.csv 2~3행, 관측 ID '+readings[0][4]+' 및 '+readings[1][4]+'. '+recordLink,
 '촬영일과 같은 날짜의 일별 기록을 사용했다. '+feetText(early)+' ft − '+feetText(late)+' ft = '+feetText(delta)+' ft. '+feetText(delta)+' × 0.3048 = '+meterText+' m. 미터 단위로 반올림했다.',
 'NIST 국제 피트 환산 기준. 1 ft = 0.3048 m. '+conversionLink,
 '사진 비교는 NASA Earth Observatory, Lake Mead Keeps Dropping의 두 촬영일 영상 참조. '+imageLink
]);
const script=(name,...args)=>execFileSync('python3',[path.join(skill,'scripts',name+'.py'),...args],{encoding:'utf8'});
await fs.mkdir(outDir);
const staging=path.join(outDir,'staging');
await finish(deck,staging,{explicitTotalSlideCount:4,requiredNativeTableOwnerSlides:[4],requiredNativeChartOwnerSlides:[]});
const raw=path.join(staging,'out','deck.pptx');
const inventory=JSON.parse(script('picture_text',raw));
assert.equal(inventory.pictures.length,pictures.length);
inventory.pictures.forEach((pic,i)=>{
  assert.equal(pic.name,pictures[i].name);
  pic.description=pictures[i].alt;
});
const annotations=path.join(staging,'private','pictures.json');
await fs.writeFile(annotations,JSON.stringify(inventory,null,2));
const candidate=path.join(outDir,'candidate.pptx');
if(JSON.parse(script('picture_text',raw)).pictures.some((p,i)=>p.description !== pictures[i].alt)){
  script('picture_text',raw,'--descriptions',annotations,'--save-as',candidate);
}else await fs.copyFile(raw,candidate);
execFileSync(process.execPath,['tools/refinalize.mjs',outDir,raw,family,'12192000,6858000','4','4','-','--review'],{stdio:'inherit'});
const final=path.join(outDir,'out','deck.pptx');
const audit=JSON.parse(script('inspect_deck',final,'--json'));
assert.equal(audit.slides.length,4);
assert.deepEqual(audit.slides.flatMap(s=>s.pictures.map(p=>p.descr)),pictures.map(p=>p.alt));
assert.deepEqual(audit.slides.flatMap(s=>s.tables),[[['관측일','수면 높이(ft)'],[date(0),feetText(early)],[date(1),feetText(late)]]]);
assert.ok(audit.slides.every(s=>s.notes.length===1 && !s.warnings.length && !s.hidden && !s.timing));
await fs.writeFile(path.join(outDir,'private','contents.json'),JSON.stringify(audit,null,2));
