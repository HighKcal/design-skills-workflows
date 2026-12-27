// A Korean architecture feature. Every panel is a native crop of a library image.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {box, photographicDeck} from './photographs.mjs';

const [directory,mode] = process.argv.slice(2);
const modes=['--jackets','--detail','--pump','--scale','--quiet','--close'];
assert(!mode||modes.includes(mode));
const {style,layout,text,notes,photo,save,presentation}=await photographicDeck('Noto Serif CJK KR',directory);
const navy='#132B71',paper='#F8EFDC',black='#1F1B19',ochre='#FFBC49',ink='#061539';
const library='Gustave Eiffel, La tour de trois cents mètres, Planches. Paris, 1900. ETH-Bibliothek Zürich, Rar 9704. Public Domain Mark. https://doi.org/10.3931/e-rara-28271';
const root='https://www.e-rara.ch/i3f/v20/';
const subject='https://www.toureiffel.paris/en/news/130-years/eiffel-tower-mounted-cylinders';
const french='https://www.toureiffel.paris/fr/actualites/130-ans/la-construction-de-la-tour-eiffel-un-chantier-exemplaire';
const palais="파리 오르세 미술관, PHO 1981 119 39. 8월 21일 45번 사진의 배경인 트로카데로궁. https://www.musee-orsay.fr/fr/oeuvres/la-tour-eiffel-jusqua-la-2e-plate-forme-le-21-aout-1888-les-2-arcs-decoratifs-entre-les-piliers-sont-acheves-au-second-plan-le-palais-du-trocadero-96697";
const precision='https://www.toureiffel.paris/en/the-monument/history';
const catalog={
  figure:[1116,1179,'사진 8의 오른쪽 아래. 1888년 8월 21일','8976429/5580,2021,1179,1116/full/270'],
  truss:[2850,2207,'사진 5. 1888년 1월 14일','8976426/full/2850,/0'],
  may:[2850,2207,'사진 7. 1888년 5월 15일','8976428/full/2850,/0'],
  august:[2671,3450,'사진 8. 1888년 8월 21일','8976429/full/3450,/270'],
  jack:[2850,2177,'도판 VI. 유압 잭과 펌프','8976367/full/2850,/0'],
  mayfocus:[2150,2002,'사진 7의 중앙. 1888년 5월 15일','8976428/2732,2125,3097,2884/2150,/0'],
  archfocus:[1200,1871,'도판 XXV 그림 17. 가설대 정면','8976394/4226,3563,1411,2200/1200,/0'],
  sable:[765,818,'도판 XXV 그림 11. 모래통 단면','8976394/7378,4360,765,818/full/0'],
  verin:[2455,1492,'도판 VI 그림 17. 유압 잭 단면','8976367/3729,2797,2455,1492/full/0'],
};
const originals={};
for(const [key,[w,h,label,id]] of Object.entries(catalog)){
  const folder=['figure','sable','verin','mayfocus','archfocus'].includes(key)?'examples/eiffel':'runs/0009/frozen/brief';
  const blob=await fs.readFile(folder+'/'+key+'.jpg');
  originals[key]={w,h,blob,credit:label+'. '+root+id+'/default.jpg'};
}
const page=(label,color=paper)=>layout(label,{})(color,{});
const type=(s,role,copy,xy,pt,color=ink,align='left',bold=false,extra={})=>
  text(s,role,copy,box(...xy),style(pt,color,{wrap:'none',verticalAlignment:'middle',
    alignment:align,bold,...extra}));
const plate=(s,key,name,alt,xy,region)=>photo(s,originals[key],name,alt,box(...xy),region);
const credit=(s,keys,more=[],cue=[])=>notes(s,cue,[library,...keys.map(k=>originals[k].credit),...more]);
const montage='사진과 도면에서 비슷한 위치를 골라 좌우로 붙였다. 시점과 축척이 다르며 실측용이 아니다.';
function splice(s,tag,x,left,right,view='fold'){
  const actual=view==='photo',drawing=view==='drawing';
  const frame=(w,start)=>[start,0,w,720];
  // Join the central uprights. Keep each of the X-braced stories near its counterpart.
  if(!drawing)plate(s,'mayfocus',tag+' 현장','1888년 5월 15일. 첫 층부터 땅까지 이어진 X자 격자의 '+(actual?'정면.':'왼쪽 절반.'),
    frame(actual?left+right:left,x-left),[1077-left/0.507,563,(actual?left+right:left)/0.507]);
  if(!actual)plate(s,'archfocus',tag+' 도면','도판 XXV 그림 17. 보를 받친 나무 가설대 정면의 '+(drawing?'모습.':'오른쪽 절반.'),
    frame(drawing?left+right:right,drawing?x-left:x),[637-(drawing?left/0.433:0),159,(drawing?left+right:right)/0.433]);
}
const issue='도시의 속',date='1888년 5월 15일',question='에펠탑은 지금도 유압 잭 위에 서 있을까?';
function paired(){
  const s=page('창간호의 제목',navy);
  splice(s,'표지',640,207,207);
  type(s,'제호',issue,[49,28,338,74],24,paper,'left',true);
  type(s,'호수','창간호',[890,28,335,74],19,paper,'right');
  type(s,'Title','탑',[12,140,371,386],232,paper,'center',true);
  type(s,'두 탑 사이','속의',[341,140,82,175],30,paper,'left',true);
  type(s,'제목 끝','탑',[866,140,405,386],232,paper,'center',true);
  type(s,'왼쪽','1888년 5월 15일의 사진과',[26,613,377,70],15,paper,'right');
  type(s,'오른쪽','나무 받침의 정면도를 이었다.',[882,613,390,70],15,paper);
  credit(s,['mayfocus','archfocus'],[montage]);
}
function letters(s,x,t=128,col=navy,align='left'){
  for (const [j,l] of ['탑','속의','탑'].entries()) {
    type(s,j?'제목 '+(j+1):'Title',l,[x,100+j*(t*1.3),423,t*1.9],t,col,align,true);
  }
}
function wrap(){
  const s=page('종이 표지');
  splice(s,'종이',470,470,216);
  type(s,'제호',issue,[746,33,290,75],23,navy,'left',true);
  type(s,'호수','창간호',[1020,33,204,75],16,navy,'right');
  letters(s,730,111);
  type(s,'자료','사진 1888년 5월 15일  ×  가설대 정면도',[743,620,517,79],15,navy);
  credit(s,['mayfocus','archfocus'],[montage]);
}
function footprint(){
  const s=page('하늘의 활자');
  plate(s,'may','5월의 공사장','에펠탑 두 번째 층을 향해 솟는 두 기둥 사이가 비었다.',[0,0,1280,720],[582,400,1650]);
  type(s,'Title','탑',[0,142,376,369],196,navy,'center',true);
  type(s,'가운데','속\n의',[557,67,154,294],53,navy,'center',true,{lineSpacing:1.15});
  type(s,'끝','탑',[904,142,376,369],196,navy,'center',true);
  type(s,'제호',issue,[50,39,300,76],23,navy,'left',true);
  type(s,'촬영일','파리  '+date,[902,39,324,76],16,navy,'right');
  credit(s,['may']);
}
function ticket(){
  const s=page('제본',navy);
  splice(s,'세로',1061,219,219);
  type(s,'제호',issue,[57,36,384,77],26,ochre,'left',true);
  type(s,'호수','창간호',[600,36,192,77],17,paper,'right');
  type(s,'Title','탑',[27,122,342,390],234,paper,'center',true);
  type(s,'가운데','속\n의',[354,134,106,365],53,ochre,'center',true,{lineSpacing:1.25});
  type(s,'끝','탑',[456,122,345,390],234,paper,'center',true);
  type(s,'편지',question,[58,563,772,73],22,paper);
  type(s,'근거',date+' 사진에 가설대 도면을 이었다.',[60,636,760,55],14,paper);
  credit(s,['mayfocus','archfocus'],[montage]);
}
if(mode==='--jackets'){
  paired();wrap();footprint();ticket();
}

const mayday='1888년 5월 15일',august='1888년 8월 21일';
const aAlt='석 달 뒤인 1888년 8월. 아치가 열리고 멀리 두 탑이 달린 건물이 드러났다.';
function search(){
  const s=page('1888년, 두 장의 사진',navy);
  splice(s,'비교',211,211,211,'photo');
  plate(s,'august','8월에 만난 건물',aAlt,[858,0,422,720],[1091,1750,532]);
  type(s,'사진 왼쪽','5월 15일',[444,51,181,76],20,ochre,'center',true);
  type(s,'사진 오른쪽','8월 21일',[650,51,185,76],20,ochre,'center',true);
  type(s,'Title','석 달 새\n사라진 것은?',[435,174,410,238],44,paper,'center',true,{lineSpacing:1.1});
  type(s,'시선','첫 층을 가로지르는 큰 보에서\n땅까지 시선을 내려 보자.',[427,445,426,134],20,paper,'center',false,{lineSpacing:1.24});
  type(s,'사진 연도','1888년, 파리의 에펠탑',[444,612,392,59],14,paper,'center');
  credit(s,['mayfocus','august'],['두 사진은 각각 중앙을 골라 보여 준다. 촬영 위치, 배율과 각도가 다를 수 있다.']);
}
function hinge(){
  const s=page('사진 속의 가설대',paper);
  splice(s,'이음새',211,211,211);
  splice(s,'도판',1069,211,211,'drawing');
  type(s,'Title','나무로 세운\n또 하나의 탑',[435,60,410,208],42,navy,'center',true,{lineSpacing:1.1});
  type(s,'받침 위치','5월 사진 한가운데에는\n나무 탑이 있었다. 첫 층의\n보를 잠시 떠받친 가설대다.',[428,292,424,161],21,black,'center',false,{lineSpacing:1.18});
  type(s,'8월의 변화','8월에는 그 자리가 비어\n뒤쪽 건물이 훤히 보인다.',[428,467,424,106],21,black,'center',false,{lineSpacing:1.18});
  type(s,'두 원자료','왼쪽은 5월 사진과 오른쪽 도면을\n절반씩 이어 붙인 모습이다.',[429,602,422,90],14,navy,'center');
  credit(s,['mayfocus','archfocus','august'],[montage,subject]);
}
function second(){
  const s=page('큰 보와 리벳');
  plate(s,'truss','첫 층 아래','1888년 1월 14일. 철골 사이로 가설대가 보인다.',[0,0,766,720],[809,374,1360]);
  type(s,'촬영한 곳','1888년 1월 14일, 첫 층에서 내려다본 모습',[808,47,452,55],14,navy);
  type(s,'Title','구멍은 이미\n뚫려 있었다',[800,151,470,209],50,navy,'left',true,{lineSpacing:1.08});
  type(s,'어려움','비스듬히 세운 네 기둥을 보로\n이으려면, 철재에 미리 뚫어 둔\n구멍이 정확히 포개져야 했다.\n그래야 금속 핀인 리벳을 끼워\n두 부재를 고정할 수 있었다.',[809,368,459,233],19,black,'left',false,{lineSpacing:1.17});
  type(s,'다음 질문','이 거대한 철골을 어떻게 맞췄을까?',[808,611,457,75],17.5,navy,'left',true);
  credit(s,['truss'],[subject]);
}
function sand(){
  const s=page('모래를 빼다',navy);
  plate(s,'sable','모래통','비스듬한 빗금으로 표시한 나무 밑에 점으로 나타낸 얇은 모래층이 깔려 있다.',[0,0,788,720],[83,220,608]);
  type(s,'장치의 위치','나무 탑 위',[841,39,399,74],23,ochre,'left',true);
  type(s,'Title','모래를 빼서\n보를 내렸다',[835,124,436,230],45,paper,'left',true,{lineSpacing:1.1});
  type(s,'장치 읽기','빗금 친 나무 바로 아래,\n점을 찍은 얇은 층이 모래다.',[841,408,426,112],18.5,paper,'left',false,{lineSpacing:1.24});
  type(s,'위와 아래','가설대와 철재 사이에 둔 통에서\n모래를 조금씩 빼자 철재가\n천천히 내려왔다.',[841,526,430,156],18.5,paper,'left',false,{lineSpacing:1.24});
  credit(s,['sable'],[subject,french]);
}
function jack(){
  const s=page('잭을 움직이다',navy);
  plate(s,'verin','유압 잭','기둥 밑에서 쓰던 유압 잭의 단면. 도판 VI 그림 17을 확대했다.',[0,0,788,720],[438,277,1180]);
  type(s,'장치의 위치','철 기둥 밑',[841,39,399,74],23,ochre,'left',true);
  type(s,'Title','잭을 써서\n기둥을 맞췄다',[835,124,440,230],43,paper,'left',true,{lineSpacing:1.1});
  type(s,'동력과 범위','기둥 밑에 유압 잭을 댔다.\n손으로 펌프를 움직여 몇 cm\n범위에서 위치를 조절했다.',[841,400,433,148],18.5,paper,'left',false,{lineSpacing:1.24});
  type(s,'질문','두 장치로 얼마나 정밀하게\n맞출 수 있었을까?',[841,573,424,104],18.5,paper,'left',true,{lineSpacing:1.18});
  credit(s,['verin'],[subject,french]);
}
function last(){
  const s=page('답장');
  plate(s,'august','트인 8월의 아치',aAlt+' 오른쪽 아래에는 한 사람이 서 있다.',[572,0,708,720],[500,965,1694]);
  type(s,'독자 편지',question,[40,56,516,70],17.5,navy,'left',true);
  type(s,'Title','아니요',[24,126,525,223],109,navy,'left',true);
  type(s,'공사 기록','공사 기록에 따르면, 첫 층을 조립한\n뒤에는 잭을 빼내고 그 자리에 고정\n쐐기를 끼웠습니다.',[46,360,506,154],20,black,'left',false,{lineSpacing:1.18});
  type(s,'사진의 기록','아치 너머로는 한때 나무 탑에 가렸던\n건물이 보입니다.',[46,507,505,114],20,black,'left',false,{lineSpacing:1.18});
  type(s,'촬영일',august,[46,625,481,68],15.5,navy);
  credit(s,['august'],[subject,french]);
}
function precisionSpread(){
  const s=page('정밀도',ink);
  plate(s,'august','사진 속 사람','땅에 서 있는 한 사람과 그 뒤로 멀리 보이는 건물.',[0,0,651,720],[1407,2160,462]);
  type(s,'촬영일',august,[704,41,519,65],16,paper,'right');
  type(s,'Title','1 mm',[666,125,603,280],148,ochre,'center',true);
  type(s,'무엇을 쟀나','공사팀이 첫 층의 큰 보를\n맞출 수 있었던 정밀도다.',[693,392,544,152],27,paper,'center',true,{lineSpacing:1.16});
  type(s,'작은 사람','사진 속에 선 사람을 다음 장에서\n한 번 더 찾아보자.',[693,573,544,110],17.5,paper,'center');
  credit(s,['august'],[precision]);
}


function pairTools(){
  const s=page('모래와 유압 잭',navy);
  plate(s,'sable','모래통의 전체 단면','나무 밑의 얇은 점무늬가 모래다.',[0,0,531,430],[20,212,684]);
  plate(s,'verin','잭의 전체 단면','유압 잭을 세로로 자르면 안쪽 피스톤이 보인다.',[531,0,749,430],[140,205,2076]);
  type(s,'Title','보는 내리고',[42,464,448,91],38,paper,'left',true);
  type(s,'소제목','기둥은 움직였다',[566,464,669,91],38,paper,'left',true);
  type(s,'보와 나무','나무 탑과 보 사이에 통을 뒀다.\n나무 밑에 점으로 찍은 모래를\n조금씩 빼자 보가 천천히 내려왔다.',[46,564,474,127],17.5,paper,'left',false,{lineSpacing:1.16});
  type(s,'기둥과 잭','철 기둥 밑에는 유압 잭을 댔다.\n손으로 펌프를 움직여 기둥 위치를 몇 cm까지\n조절할 수 있었다. 얼마나 정밀하게 맞췄을까?',[570,564,667,127],17.5,paper,'left',false,{lineSpacing:1.16});
  credit(s,['sable','verin'],[subject,french]);
}
function pump(){
  const s=page('기둥 아래의 잭',navy);
  plate(s,'jack','잭과 손 펌프','왼쪽은 유압 잭의 단면이고 오른쪽 바퀴가 달린 장치는 손잡이가 긴 펌프다.',[0,0,1280,532],[1217,911,1516]);
  type(s,'Title','기둥 밑에는\n유압 잭을 댔다',[45,545,468,155],35,paper,'left',true,{lineSpacing:1.08});
  type(s,'동력과 범위','오른쪽 펌프의 손잡이를 누르면 왼쪽 잭이 움직였다.\n이렇게 기둥 위치를 몇 cm 범위에서 조절할 수 있었다.',[516,555,749,89],18.5,paper,'left',false,{lineSpacing:1.14});
  type(s,'다음','얼마나 정밀하게 맞출 수 있었을까?',[516,644,705,52],17.5,ochre,'left',true);
  credit(s,['jack'],[subject,french]);
}
function wide(){
  const s=page('크기를 가늠하다',ink);
  type(s,'Title','1 mm',[20,102,654,380],167,ochre,'center',true);
  type(s,'수치의 의미','첫 층의 큰 보를 맞출 수 있었던 정밀도다.',[37,449,634,117],20,paper,'center',false);
  type(s,'촬영일','사진  1888년 8월 21일',[328,40,339,69],15.5,paper,'right');
  type(s,'다음','다음 장에서 이 사람을 다시 찾아보자.',[34,578,633,84],18,paper,'center',true);
  plate(s,'figure','가까이서 보는 사람','에펠탑 아래에서 앞쪽에 서 있는 사람. 배경에는 건축 자재가 보인다.',[709,0,571,720],[211,224,653]);
  credit(s,['figure'],[precision]);
}
if(mode==='--scale'){
  footprint();search();hinge();second();pairTools();wide();last();
}
if(mode==='--pump'){
  footprint();search();hinge();second();sand();pump();wide();last();
}

function echo(kind='word'){
  const s=page('사라진 탑 '+({line:'둘',word:'셋',quiet:'하나'})[kind],paper);
  plate(s,'august','8월의 에펠탑 사진 '+presentation.slides.items.length,'8월 21일의 에펠탑. 아치 너머 건물이 보이고 사진 오른쪽 아래의 인물이 작게 보인다.',[572,0,708,720],[500,965,1694]);
  type(s,'촬영일',august,[51,38,466,67],15.5,navy);
  if(kind==='line'){
    type(s,'Title','나무 탑이 사라지자\n저 건물이 보였다',[46,279,521,167],35.5,navy,'left',true,{lineSpacing:1.1});
    type(s,'기록','기둥 밑의 유압 잭도 제 일을 마쳤다.\n공사 기록에 따르면 첫 층을 조립한 뒤\n잭을 빼고 그 자리에 고정 쐐기를 끼웠다.',[51,517,500,161],18.5,black,'left',false,{lineSpacing:1.24});
  }else if(kind==='word'){
    type(s,'Title','탑',[26,166,297,306],174,navy,'left',true);
    type(s,'사라진 구조','속의 탑은\n사라졌다',[263,276,295,156],38,navy,'left',true,{lineSpacing:1.05});
    type(s,'아치 너머','그 너머로 트로카데로궁의 두 탑이 보인다.',[51,453,510,69],17.5,navy,'left',true);
    type(s,'기록','공사 기록에 따르면 기둥 밑의 유압 잭도\n첫 층을 조립한 뒤 빼냈다. 잭이 있던\n자리에는 고정 쐐기를 끼웠다.',[51,533,510,150],18,black,'left',false,{lineSpacing:1.2});
  }else{
    type(s,'Title','나무 탑이 사라진 자리',[47,357,513,102],32,navy,'left',true);
    type(s,'사진과 기록','아치 너머로 건물 한 채가 모습을 드러냈다.',[51,459,510,67],17.5,black);
    type(s,'기록','기둥 밑 유압 잭도 이제 없다. 공사 기록에\n따르면 첫 층을 조립한 뒤 잭을 빼내고\n그 자리에 고정 쐐기를 끼웠다.',[51,536,500,144],18,black,'left',false,{lineSpacing:1.21});
  }
  credit(s,['august'],[subject,french,palais,'사진으로 확인한 것은 나무 가설대와 건물의 가시성이다. 잭을 쐐기로 바꾼 일은 공사 기록에 따른다.']);
}
if(mode==='--detail'){
  footprint();search();hinge();second();sand();jack();precisionSpread();last();
}
if(mode==='--close'){
  footprint();wide();echo('quiet');echo('line');echo('word');
}
if(!mode||mode==='--quiet'){
  footprint();search();hinge();second();sand();pump();wide();echo(mode?'quiet':'word');
}
await save(presentation.slides.items.length);
