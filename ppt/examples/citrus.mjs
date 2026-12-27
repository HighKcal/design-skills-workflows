// Grapefruit tastings. Every number and menu description is editable.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { box, photographicDeck } from './photographs.mjs';

const [directory, mode] = process.argv.slice(2);
assert(!mode || ['--proofs','--fruit','--peel','--inside','--ring','--label'].includes(mode));
const family = 'Noto Sans CJK KR';
const { style, text, layout, notes, photo, save } = await photographicDeck(family,directory);
const fruit = {blob:await fs.readFile('runs/0007/frozen/brief/grapefruit.jpg'), w:5100, h:2700};
const pulp = {blob:await fs.readFile('runs/0007/frozen/brief/close.jpg'), w:2592, h:2592};
const credits = [
  'Evan-Amos, Grapefruit-Whole-&-Split. Public domain. https://commons.wikimedia.org/wiki/File:Grapefruit-Whole-%26-Split.jpg',
  'Photos Public Domain, Grapefruit free. CC0 1.0. https://commons.wikimedia.org/wiki/File:Grapefruit_free.jpg',
];
const event = '음료 스튜디오 여린. 가상의 여름 식품관 시음회 의뢰와 운영 조건.';
const leaf='#003C31', jam='#A31729', paper='#FFF8E3', yellow='#FFE16A', bubble='#FFB9C9';
const make=(name,bg)=>layout(name,{})(bg,{});
function type(s,role,str,rect,size,color=leaf,alignment='left',bold=true,opts={}) {
  return text(s,role,str,box(...rect),style(size,color,{
    alignment,bold,verticalAlignment:'middle',wrap:'none',...opts
  }));
}
function zero(s,inside,name,x,y,d) {
  return photo(s,fruit,name,
    inside?'자몽 속살이 보이는 붉은 단면.':'오돌토돌한 주황색 자몽 껍질.',
    box(x,y,d,d),inside?[3010,692,1740]:[334,405,2030],'ellipse');
}
function join(s,x,y,d) {
  photo(s,fruit,'껍질의 반쪽','통자몽 껍질의 왼쪽 반을 확대한 모습.',
    box(x-d*.52,y,d*.52,d),[57,164,2474*.52]);
  photo(s,fruit,'과육의 반쪽','반으로 가른 자몽의 오른쪽 절반이 껍질과 맞닿는다.',
    box(x,y,d*.52,d),[3880,498,2140*.52]);
}
if (mode==='--proofs') {
  {
    const s=make('큰 글자','#FFFFFF');
    type(s,'브랜드','음료 스튜디오 여린',[55,32,480,71],23);
    type(s,'Title','두 번의',[53,104,470,373],112,leaf,'left',true,{lineSpacing:0.82});
    type(s,'이름','자몽',[495,59,760,608],298,leaf,'center');
    type(s,'제안','여름 식품관 시음회 제안',[55,604,487,75],21);
    zero(s,false,'통자몽',65,388,144);
    zero(s,true,'자몽 단면',214,388,144);
    notes(s,['표지 글자와 과일의 위치를 확인합니다.'],[event,credits[0]]);
  }
  {
    const s=make('두 빛깔',paper);
    photo(s,fruit,'첫 화면의 껍질','주황빛 껍질을 크게 당겨 왼쪽에 놓았다.',box(0,0,512,720),[690,550,1130]);
    photo(s,pulp,'첫 화면의 속','윤기가 도는 과육이 화면 오른쪽을 채운다.',box(512,0,768,720),[550,137,1510]);
    type(s,'주최','음료 스튜디오 여린',[43,25,448,65],22);
    type(s,'제안','여름 식품관 시음회 제안',[708,25,532,65],22,paper,'right');
    type(s,'Title','두 번의',[5,202,492,300],107,leaf,'right');
    type(s,'이름','자몽',[527,202,739,300],107,paper);
    notes(s,['제공량에 맞춰 화면을 나누었습니다.'],[event,...credits]);
  }
  for(const juice of [false,true]){
    const s=make(juice?'두 번째 잔':'첫 잔',juice?bubble:yellow);
    const ink=juice?jam:leaf;
    type(s,'Title',juice?'두 번째 잔':'첫 잔',[52,32,548,83],33,ink);
    type(s,'설명',juice?'과육을 짠 자몽 주스':'껍질 향을 우린 차가운 탄산수',[581,32,646,83],27,ink,'right');
    type(s,'앞자리',juice?'6':'4',[36,56,424,585],439,ink,'center');
    zero(s,juice,juice?'두 번째 잔의 0':'첫 잔의 0',439,147,441);
    type(s,'단위','mL',[902,358,362,264],113,ink);
    type(s,'메뉴',juice?'60mL. 주스에도 첫 잔의 향이 남아 있나요?':'40mL. 잔을 들고 먼저 향을 맡아 보세요.',[51,605,1178,79],26,ink,'left',false);
    notes(s,['자몽 단면을 끝자리 숫자로 읽는 실험입니다.'],[event,credits[0]]);
  }
  {
    const s=make('두 잔의 합',paper);
    type(s,'Title','한 분께 두 잔을 차례로',[62,27,1156,98],38,leaf,'center');
    type(s,'앞자리','1',[0,61,307,549],369,leaf,'center');
    zero(s,false,'첫 번째 0',269,151,369);
    zero(s,true,'두 번째 0',659,151,369);
    type(s,'단위','mL',[1046,355,232,187],77);
    type(s,'수량','한 분당 100mL. 12명씩 네 차례, 총 48명이 무료로 맛봅니다.',[23,572,1234,93],26,leaf,'center');
    notes(s,['사진 두 개가 두 잔을 합한 양의 끝 두 자리가 됩니다.'],[event,credits[0]]);
  }
  {
    const s=make('한 알','#FFFFFF');
    join(s,640,143,418);
    type(s,'Title','한 분께 두 잔을 차례로',[32,22,1216,105],40,jam,'center');
    type(s,'잔 하나','첫 잔',[17,244,406,82],26,jam,'center');
    type(s,'잔 둘','두 번째 잔',[862,244,406,82],26,jam,'center');
    type(s,'첫 양','40mL',[9,313,410,147],77,jam,'center');
    type(s,'다음 양','60mL',[855,313,420,147],77,jam,'center');
    type(s,'횟수','한 번에 12명씩 하루 네 번, 모두 48명 무료 시음',[40,589,1200,88],26,jam,'center',false);
    notes(s,['좌우에 각 잔의 양을 두고 아래에 정원을 모읍니다.'],[event,credits[0]]);
  }
  await save(6);
}
if(mode !== '--proofs') {
  const published = !mode;
  const labeled = published || mode === '--ring' || mode === '--label';
  const inside = mode === '--inside';
  const number = mode !== '--peel';
  // Preserve the reviewed spacing of each study. The final pair reads as one number
  // with a gap between its leading digit and the fruit that plays the zero.
  const [digitX, fruitX] = published ? [25,418] : labeled ? [38,411] : [21,424];
  const total = published ? '두 잔을 합해 한 분당 100mL'
    : labeled ? '한 분께 두 잔, 합해서 100mL' : '한 분께 두 잔을 차례로';
  const source = [event,credits[0]];
  // The earlier compositions share the new speaker script. The stills preserve the original test copy.
  const time = [
    ['[0:00~0:17]','“안녕하세요. 여린입니다. 귤을 고르러 온 손님에게 이렇게 묻고 싶어요. 자몽은 어디부터 맛보세요?”',
     '[3초 동안 대답할 틈을 둡니다.]'],
    ['[0:17~0:40]','“저희는 껍질부터 시작해요. 귤을 까면 먹기도 전에 손끝에서 향이 나잖아요.”',
     '[3초 동안 껍질을 보여 줍니다.]',
     '“자몽 껍질 향을 우린 차가운 탄산수, 사십 밀리리터를 먼저 드립니다.”'],
    ['[0:40~1:01]','“첫 잔을 비운 분께 자몽 과육을 짠 주스 육십 밀리리터를 건넵니다. 그 자리에서 여쭤봅니다.”',
     '“주스에서도 첫 잔의 향이 나나요?”','[3초 기다립니다.]'],
    ['[1:01~1:29]','[3초 동안 왼쪽에서 오른쪽으로 짚습니다.]',
     '“두 잔이 한 분 몫입니다. 향부터 맛까지 한 분이 차례로 마시는 양은 모두 백 밀리리터예요.”',
     '“한 번에 열두 분씩 하루 네 번, 마흔여덟 분을 무료로 모시겠습니다.”'],
    ['[1:29~2:00]','“귤 코너 옆에 이 미터 카운터와 냉장 공간을 부탁드립니다. 재료와 잔, 진행자 두 명은 여린이 준비합니다.”',
     '“날짜와 비용 분담은 승인 뒤에 정하겠습니다. 토요일 하루, 시음회를 열어도 될까요?”',
     '[4초 동안 답을 기다립니다.]'],
  ];
  {
    const s=make('두 번의 자몽',number?paper:'#FFFFFF');
    if(number){
      type(s,'브랜드','음료 스튜디오 여린',[55,31,480,71],21);
      type(s,'Title','두 번의',[49,inside?146:94,475,373],108);
      type(s,'이름','자몽',[495,29,756,608],289,leaf,'center');
      type(s,'제안','여름 식품관 시음회 제안',[55,602,590,75],21);
      if(inside) {
        // The two photographs sit behind the open counters of the editable word.
        photo(s,fruit,'몽의 미음','미음에 들어간 주황색 자몽 껍질.',box(954,195,192,90),[585,945,1386]);
        photo(s,fruit,'몽의 이응','이응에 들어간 자몽 과육.',box(945,413,210,89),[3163,1250,1566],'ellipse');
      } else {
        zero(s,false,'첫 잔의 껍질',64,385,155);
        zero(s,true,'다음 잔의 과육',237,385,155);
      }
    } else {
      photo(s,fruit,'왼쪽의 겉껍질','왼쪽 끝에 껍질의 둥근 윤곽이 보인다.',
        box(0,0,298,720),[1571,130,1052]);
      photo(s,fruit,'오른쪽의 과육','오른쪽 끝에 붉은 속살의 둥근 윤곽이 보인다.',
        box(982,0,298,720),[2731,480,902]);
      type(s,'브랜드','음료 스튜디오 여린',[308,49,664,73],22,jam,'center');
      type(s,'Title','두 번의 자몽',[299,202,682,280],81,jam,'center');
      type(s,'제안','여름 식품관 시음회 제안',[308,588,664,75],20,jam,'center',false);
    }
    notes(s,time[0],source);
  }
  for(const juice of [false,true]){
    const s=make(juice?'과육':'껍질',number?(juice?bubble:yellow):paper);
    const turn=juice?'두 번째 잔':'첫 잔';
    const recipe=juice?'과육을 짠 자몽 주스':mode?'껍질 향을 우린 차가운 탄산수':'자몽 껍질 향을 우린 차가운 탄산수';
    const question=juice?'주스에서도 첫 잔의 향이 나나요?':mode?'두 잔을 차례로 드립니다. 향부터 맡아 보세요.':'두 잔 중 첫 잔은 향부터 맡아 보세요';
    const amount=juice?'60mL':'40mL';
    if(number) {
      const ink=juice?jam:leaf;
      type(s,'Title',labeled?turn+'  '+amount:turn,[52,32,495,83],32,ink);
      type(s,'음료와 양',labeled?recipe:recipe+' '+amount,[labeled?550:439,32,labeled?669:780,83],25,ink,'right');
      if(inside){
        photo(s,fruit,turn+'의 자몽','숫자 영 안에 보이는 자몽 '+(juice?'과육.':'껍질.'),
          box(512,182,189,338),juice?[3432,796,887]:[862,493,934],'ellipse');
        type(s,'양',juice?'60':'40',[58,41,752,585],435,ink,'center');
        type(s,'단위','mL',[819,297,454,348],178,ink);
      } else {
        type(s,'십의 자리',juice?'6':'4',[digitX,41,424,585],435,ink,'center');
        const side=juice?'두 번째 잔':'첫 잔';
        photo(s,fruit,side+'의 일의 자리',side+'의 '+amount+'를 이루는 숫자 영. '+
            (juice?'자몽의 단면이 드러난다.':'껍질이 둥글게 보인다.'),
          box(fruitX,134,438,438),juice?[3010,692,1740]:[334,405,2030],'ellipse');
        if(mode==='--ring') type(s,'일의 자리','0',[412,139,436,389],200,paper,'center');
        type(s,'단위','mL',[labeled?879:882,labeled?373:387,355,259],124,ink);
      }
      type(s,'시음 안내',question,[51,600,1178,78],25,ink,'left',false);
    } else {
      const ink=juice?paper:'#321509';
      if(juice) photo(s,pulp,'붉은 과육','윤기가 맺힌 붉은 과육이 화면을 채운다.',
        box(0,0,1280,720),[532,622,1512]);
      else photo(s,fruit,'주황빛 향','자몽 껍질 표면의 작은 점들이 보인다.',
        box(0,0,1280,720),[455,799,1670]);
      type(s,'순서와 양',turn+'  '+amount,[40,49,1200,90],30,ink,'center');
      type(s,'Title',juice?'과육의 맛':'껍질의 향',[25,145,1230,255],143,ink,'center');
      type(s,'음료',recipe,[40,420,1200,94],31,ink,'center');
      type(s,'시음 안내',question,[40,551,1200,98],24,ink,'center');
    }
    notes(s,time[juice?2:1],juice&&!number?[event,credits[1]]:source);
  }
  {
    const s=make('한 사람 몫',number?paper:'#FFFFFF');
    type(s,'Title',total,[32,24,1216,105],39,number?leaf:jam,'center');
    if(inside) {
      photo(s,fruit,'첫 영의 자몽','첫 잔의 껍질이 십의 자리 영 안에 보인다.',
        box(386,192,169,288),[825,456,1080],'ellipse');
      photo(s,fruit,'둘째 영의 자몽','두 번째 잔의 과육이 끝자리 영 안에 보인다.',
        box(674,192,169,288),[3440,888,770],'ellipse');
      type(s,'합한 양','100',[15,53,920,549],369,leaf,'center');
      type(s,'단위','mL',[932,343,311,219],105);
    } else if(number) {
      type(s,'백의 자리','1',[0,53,307,549],369,leaf,'center');
      photo(s,fruit,'백 밀리리터의 앞쪽 영','첫 잔의 껍질이 100의 십의 자리를 채운다.',
        box(269,151,369,369),[334,405,2030],'ellipse');
      photo(s,fruit,'백 밀리리터의 뒤쪽 영','두 번째 잔의 단면이 100의 일의 자리를 채운다.',
        box(659,151,369,369),[3010,692,1740],'ellipse');
      if(mode==='--ring') {
        type(s,'십의 자리','0',[269,157,369,342],169,paper,'center');
        type(s,'일의 자리','0',[659,157,369,342],169,paper,'center');
      }
      type(s,'단위','mL',[1045,383,231,187],77);
    } else {
      join(s,640,143,418);
      type(s,'잔 하나','첫 잔',[17,244,406,82],26,jam,'center');
      type(s,'잔 둘','두 번째 잔',[862,244,406,82],26,jam,'center');
      type(s,'첫 양','40mL',[9,313,410,147],77,jam,'center');
      type(s,'다음 양','60mL',[855,313,420,147],77,jam,'center');
    }
    type(s,'시음 규모',labeled?'한 번에 12명씩 네 차례, 총 48명이 무료로 맛봅니다':'한 분당 100mL. 12명씩 네 차례, 총 48명이 무료로 맛봅니다.',
      [33,577,1214,90],labeled?27:24,number?leaf:jam,'center',false);
    notes(s,time[3],[...source,'예정 정원은 회당 12명 × 4회, 두 잔의 합계는 40mL + 60mL입니다.']);
  }
  {
    const s=make('승인 요청',number?leaf:jam);
    type(s,'시음회',labeled?'두 번의 자몽 무료 시음회':'두 번의 자몽',[59,39,719,81],27,paper);
    zero(s,false,'시음회의 첫 잔',1055,33,73);
    zero(s,true,'시음회의 두 번째 잔',1140,33,73);
    type(s,'Title','토요일 하루',[47,101,1186,205],99,number?yellow:paper);
    type(s,'승인 요청',labeled?'귤 코너 옆에서 48명에게 두 잔씩 드려도 될까요?':'귤 코너 옆에서 무료 시음회를 열어도 될까요?',[59,311,1175,77],33,paper);
    type(s,'공간 준비','식품관',[59,440,256,59],23,number?yellow:paper);
    type(s,'공간','2m 카운터 한 곳과 냉장 공간',[342,437,859,67],24,paper,'left',false);
    type(s,'인력 준비','여린',[59,510,256,59],23,number?yellow:paper);
    type(s,'준비물','재료와 잔, 진행자 두 명',[342,507,859,67],24,paper,'left',false);
    type(s,'추후 협의','날짜와 비용 분담은 승인 뒤에 함께 정합니다'+(mode?'.':''),[59,603,1163,62],20,paper,'left',false);
    notes(s,time[4],source);
  }
  await save(5);
}
