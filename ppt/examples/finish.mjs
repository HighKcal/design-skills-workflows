import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';

const [dest,edition='finish']=process.argv.slice(2);
assert(['finish','ready','call','centre'].includes(edition));
const {layout,text,style,notes,photo,save}=await photographicDeck('Do Hyeon',dest);
const P=layout('결승',{});
const black='#0A0B0D',rasp='#FF6538',sky='#71ADFF',ivory='#FFF5DE',lime='#DFFF09';
const face=(pt,c,align='left')=>style(pt,c,{alignment:align,wrap:'none',verticalAlignment:'middle'});
const t=(s,key,v,r,pt,c=ivory,align='left')=>text(s,key,v,box(...r),face(pt,c,align));
const b='runs/0020/frozen/brief/';
const source='바람제 계측실의 가상 기록지. 두 선수가 코스 절반까지 통과한 시각과 결승 시각은 한 경기장 시계로 잰 값이다.';
const art='주황 옷의 윤슬과 파랑 옷의 다온은 이 행사를 위해 AI로 만든 삽화다. 두 사람의 화면 위치는 주행 중 실제 거리 차를 나타내지 않는다.';
const pair=await Promise.all(['orange','blue'].map(async (key,i)=>({blob:await fs.readFile(b+key+'.png'),contentType:'image/png',w:1536,h:1024,name:i?'다온':'윤슬'})));
let n=0;
function ride(s,i,frame,area,alt){
  const src=pair[i];
  return photo(s,src,src.name+' '+ ++n,src.name+alt,box(...frame),area||[0,0,1536]);
}

const data=[[0,62,130],[10,75,136]];
const start=data.map(r=>r[0]),mid=data.map(r=>r[1]),end=data.map(r=>r[2]);
const take=(to,from)=>to.map((v,i)=>v-from[i]);
const trip=take(end,start),front=take(mid,start),back=take(end,mid);
assert.deepEqual([front,back,trip],[[62,65],[68,61],[130,126]]);
const sec=t=>t+'초';

const margin=trip[0]-trip[1];
const answer='다온, '+margin+'초 차 우승!';
const ask='누가 더 빨랐을까요?';
const label='경기장 시계';
const evidence=[source,art,'출발 시각은 윤슬 0초, 다온 10초다. 130 - 0 = 130, 136 - 10 = 126. 같은 거리를 달리는 데 4초 덜 걸린 다온이 이긴다.'];
const results='달린 시간';
function cue(s,k,focus){
  notes(s,k?[
    '[1초 조용히 기다린다. '+focus+']',
    '“다온입니다! 십 초 늦게 출발해서 육 초 늦게 들어왔어요. 다온의 기록 백이십육 초. 사 초 차 우승입니다!”'
  ]:['“윤슬이 도착합니다. 백삼십 초! 육 초 뒤에 다온도 도착했습니다. 출발선을 떠나서 덜 걸린 선수는 누구일까요?”',
     '[6초 동안 기다린다. 두 이름이 들릴 때 다음 장으로 넘긴다.]'],
     evidence);
}
function shout(k){
  const s=P(k?lime:ivory,{});
  t(s,'경기',k?results:label,[47,10,384,63],27,black);
  t(s,'결승',k?answer:ask,[45,57,1210,195],110,black);
  for(const [i,r] of pair.entries()){
    const x=i*640;
    const diff= k?sec(end[i])+' - '+sec(start[i]):sec(start[i])+' 출발';
    ride(s,i,[x,263,640,183],[321,3,1124],'의 고글과 뻗은 팔');
    t(s,r.name+' 이름',r.name,[x+43,463,207,122],62,black);
    t(s,r.name+' 시계',diff,[x+45,578,222,76],24,black);
    t(s,r.name+' 기록',sec(k?trip[i]:end[i]),[x+243,467,346,220],97,black,'right');
  }
  cue(s,k,'두 선수를 가리킨다.');
}
function tenth(k,stage=false){
  const s=P(black,{});
  t(s,'결승',k?(stage?'출발을 맞추면':answer):ask,[50,12,714,110],52,ivory);
  t(s,'경기',k?results:stage?'결승 시각':label,[720,10,483,100],39,ivory,'right');
  for(const [i,r] of pair.entries()){
    const y=139+i*277;
    ride(s,i,[0,y+7,451,237],[663,i?4:58,556],'의 헬멧과 옆얼굴');
    t(s,r.name+' 이름',r.name,[483,y+21,224,112],61,i?sky:rasp);
    const diff= k?sec(end[i])+' - '+sec(start[i]):sec(start[i])+' 출발';
    t(s,r.name+' 시계',diff,[485,y+132,261,94],33);
    const figure=t(s,r.name+' 기록',String(k?trip[i]:end[i]),[756,y-18,390,279],191,ivory,'right');
    if(k&&i)figure.text.getRange(1,1).color=lime;
    t(s,r.name+' 단위','초',[1152,y+82,92,119],48);
  }
  if(stage&&k){
    notes(s,['[2초간 말없이 두 기록을 보여 준다. 아래 줄의 십의 자리를 짚는다.]',
      '“다온이 기다린 십 초를 빼면, 백이십육 초. 윤슬은 백삼십 초!”',
      '[승자의 이름을 외칠 때 다음 장으로 넘긴다.]'],evidence);
  }else cue(s,k,'아래 줄의 십의 자리를 가리킨다.');
}

function salute(centre){
  const s=P(lime,{});
  // The rider deliberately crosses the word. Both name and picture remain individually editable.
  if(centre){
    const u=t(s,'우승','다온',[0,0,1262,538],486,black,'center');
    ride(s,1,[202,93,653,435],null,'이 이름의 두 글자 사이를 가로지른다.');
    u.sendToBack();
    t(s,'차이',margin+'초 차 우승',[42,542,1180,154],100,black,'center');
  }else{
    const u=t(s,'우승','다온',[10,0,1197,520],460,black);
    ride(s,1,[566,197,705,470],null,'이 이름의 마지막 획을 가로질러 오른쪽 아래로 달려간다.');
    u.sendToBack();
    t(s,'차이',margin+'초 차 우승',[57,526,621,161],76,black);
  }
  notes(s,['“다온! 사 초 차 우승입니다! 두 선수에게 박수!”','[5초 이상 박수를 받는다.]'],evidence);
}
if(edition==='ready'||edition==='call'){
  for(const k of [0,1]){
    if(edition==='ready')tenth(k);
    else shout(k);
  }
  await save(2);
}else{
  for(const k of [0,1])tenth(k,true);
  salute(edition==='centre');
  await save(3);
}
