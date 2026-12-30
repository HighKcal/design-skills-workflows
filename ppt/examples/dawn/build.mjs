import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';

const [dest,mode='stage',...rest]=process.argv.slice(2);
assert(dest && !rest.length && ['show','near','sea','stage','air','letter','poster','card','shadow'].includes(mode));
const portrait=['poster','card','shadow'].includes(mode);
const cropOnly=mode==='near', sea=['sea','stage','letter'].includes(mode);
const D=await photographicDeck('Diphylleia',dest,{portrait});
const {text,notes,style,photo,layout}=D;
const registry={
  still:'a6925d6b15cd2fb9ca89f0ccc6086666adab46535bdbb9e940dcbf68908dd453',
  mail:'b7a95e12af254b7d7e2e2a76e6c4788ba1384fe69600e77ef9c5d2691b6c2bbe',
  grip:'65f2f8d94005e8922a60bf860b5fc2aed846ac9ef6bdd36a6f1ebfd08172fe95',
  half:'3742e50afc12f452bf961f4f85149797c21e32778a67e7d4e77cfdfb99178bed',
  rise:'6c62031e5b3c437fce5c4cc9e081c4e2cbb7b3bbb712649a247e7323b9127745'
};
const p={};
for(const [name,hash] of Object.entries(registry)){
  const blob=await fs.readFile(path.join(path.dirname(dest),name+'.png'));
  assert.equal(createHash('sha256').update(blob).digest('hex'),hash,name);
  p[name]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
const ink='#102554',cream='#FFEDD2';
const page=layout('수평선',{});
const sheet=()=>page(cream,{});
let i=0;
function label(s,v,x,y,w,h,pt,color=ink,alignment='center'){
 return text(s,v+' '+(++i),v,box(x,y,w,h),style(pt,color,{alignment,verticalAlignment:'middle',wrap:'none'}));
}
// Type overlays the unprinted paper around the ink, deliberately never the sun or boat.
function area(s,n,c,alt,b=portrait?[0,0,720,1280]:[0,0,1280,720]){
 return photo(s,p[n],n+' '+(++i),alt,box(...b),c);
}
const guide=[
  '[0:00~0:05] “바다에 편지를 한 통 띄웁니다.” [오른쪽 배를 짚고 넘긴다.]',
  '[0:05~0:11] “동이 트기 전에 바다에 나가는 아빠에게요.” [엽서를 짚고 넘긴다.]',
  '[0:11~0:21] “다음은 받는 분 차례예요. 어떻게 해 볼까요?” [4초 대답을 기다린다.] [손끝을 따라가며 넘긴다.]',
  '[0:21~0:26] “빨간 끈을 위로 당기면,” [손을 조금 올리며 넘긴다.]',
  '[0:26~0:31] “해가 떠요.” [손을 멈추고 잠시 보여 준 뒤 넘긴다.]',
  '[0:31~0:36] “아빠, 좋은 아침.” [배 쪽으로 시선을 옮기고 넘긴다.]',
  '[0:36~0:45] “손으로 해를 띄우는 엽서, 아침우편. 누가 떠오르세요?” [봉투를 남겨 둔다.]'
];
function say(s,n,source){
 notes(s,n?[guide[n-1]]:['세로형 낱장. 소리 없이 한 장으로 읽는다.'],
 ['가상 엽서 아침우편. OpenAI ImageGen으로 생성한 장면이다. 실물 제작이나 동작을 검증하지 않았다.',source,...(mode==='stage'&&n>=3&&n<=5?['한 엽서의 손과 해를 나눠 키웠다. 수평선 아래는 손이 고리를 잡은 첫 그림에서 가져왔다.']:[])]);
}
if(mode==='stage'){
 guide[3]='[0:21~0:26] [왼손을 조금 올린다.] “빨간 끈을 위로 당기면,” [오른쪽 반원을 짚고 손을 더 올리며 넘긴다.]';
 guide[4]='[0:26~0:31] “해가 떠요.” [손을 멈추고 오른쪽에 뜬 해를 잠시 보여 준 뒤 넘긴다.]';
}
const pinched='엽서 위에 달린 빨간 끈을 손끝으로 잡았다. 흰 배 왼쪽에 가느다란 주홍빛이 보인다.';
const middle='끈이 위로 조금 더 나왔다. 배 왼쪽에서 반쯤 떠오른 해가 보인다.';
const raised='손가락에 잡힌 끈이 위로 길게 뽑혔다. 배는 그대로인데 둥근 해가 온전히 떠올랐다.';
const mail='파란 봉투에서 끈 달린 종이 엽서가 보인다. 바다 위에는 조그만 배 한 척이 있다.';

// Show the fingers and the sun from the same shot. The stage version keeps one ocean below.
function split(s,key){
 const right=key==='rise'?'흰 배 곁에 해가 완전히 떠올랐다.':key==='half'?'흰 배 곁으로 해가 반쯤 올라왔다.':'흰 배와 얇은 붉은 선이 보인다.';
 const left=key==='rise'?'처음보다 훨씬 위로 길게 끌어 올린 끈.':key==='half'?'손과 엽서 사이가 조금 벌어졌다.':'종이 위 천 고리를 손끝으로 잡았다.';
 area(s,key,[472,26,296],left,[0,0,396,720]);
 if(mode==='stage'){
  // The lower edge of each sky and the fixed ocean meet at a shared horizon.
  const y=377;
  const sky={grip:'가느다란 주홍색 선이 보인다.',half:'떠오르는 해의 반쪽이 보인다.',rise:'하늘에 온전한 해가 떴다.'};
  area(s,key,[306,525,624],sky[key],[396,0,884,y]);
  area(s,'grip',[306,525+y*624/884,624],'수평선 바로 아래, 오른쪽 작은 흰 배와 푸른 바다가 같은 자리에 남았다.',[396,y,884,720-y]);
 }else area(s,key,[306,525,624],right,[396,0,884,720]);
}

if(mode==='poster'){
 const s=page(ink,{});
 area(s,'rise',[239,50,783],'위로 당긴 빨간 끈과 길게 드러난 끈 아래의 일출 엽서.',[0,0,720,1040]);
 label(s,'아침우편',26,1056,668,121,77,cream);
 label(s,'끈을 당겨 해를 띄우는 엽서',18,1189,684,68,33,cream);
 say(s,0,'손끝과 해 사이에 끈이 길게 나와 있다.');
}else if(mode==='card'||mode==='shadow'){
 const s=page(ink,{});
 area(s,'rise',[302,0,636],'손끝으로 길게 뽑아 올린 빨간 끈 아래에 해가 떠오른 엽서.');
 if(mode==='shadow'){
  label(s,'아침',43,213,233,143,72);
  label(s,'우편',446,213,233,143,72);
  label(s,'끈을 당겨',22,375,278,86,35);
  label(s,'해를 띄워요',410,375,294,86,35);
 }else{
  label(s,'아침',43,293,233,143,72,'#061439');
  label(s,'우편',446,293,233,143,72,'#061439');
  label(s,'끈을 당겨',22,435,278,86,35,'#061439');
  label(s,'해를 띄워요',410,435,294,86,35,'#061439');
 }
 say(s,0,'손과 바다를 확대했다. 끈 양옆에서 글이 끊긴다. 그림과 문구는 각각 고칠 수 있다.');
}else{
 {
  const s=sheet();
  area(s,'still',[355,271,805],'파도 높이 넘실거리는 바다. 오른편에 작은 흰 배가 있다. 수평선에는 붉은 선이 짧게 걸렸다.');
  label(s,'편지를 띄웁니다',40,76,1200,200,99);
  say(s,1,'엽서의 바다와 하늘을 가로로 잘랐다.');
 }
 {
  const s=sheet();
  area(s,'mail',[0,0,1672],mail);
  label(s,'첫배를 타는',86,202,539,103,57,ink,'left');
  label(s,'아빠에게',86,309,546,145,80,ink,'left');
  say(s,2,'봉투와 카드를 함께 보여 준다. 화면의 글씨는 따로 고칠 수 있다.');
 }
 {
  const s=sheet();
  if(sea) split(s,'grip');
  else area(s,'grip',[0,136,1254],pinched);
  say(s,3,'손과 엽서의 수평선이 한 화면에 보인다.');
 }
 {
  const s=sheet();
  if(cropOnly) area(s,'grip',[345,245,580],'끈을 잡은 두 손가락을 가까이 보았다.');
  else if(sea) split(s,'half');
  else area(s,'half',[0,136,1254],middle);
  say(s,4,cropOnly?'처음 잡은 순간을 확대했다. 끈의 이동은 보이지 않는다.':'같은 자리에서 해와 손의 높이가 바뀌었다.');
 }
 {
  const s=sheet();
  if(cropOnly) area(s,'grip',[325,590,593],'수평선에 붉은 선이 걸려 있다. 오른쪽에 흰 배가 있다.');
  else if(sea) split(s,'rise');
  else area(s,'rise',[0,136,1254],raised);
  say(s,5,cropOnly?'처음 잡은 순간을 확대했다. 해가 온전히 뜬 모습은 보이지 않는다.':'완전히 당겼을 때다. 끈과 수평선을 한 화면 안에 두었다.');
 }
 if(['air','letter','stage'].includes(mode)){
  const s=page(ink,{});
  area(s,'rise',[180,55,894],'주홍색 해가 떠오른 엽서와 손가락 사이에 길게 뽑힌 끈이 있다.',[366,0,548,720]);
  label(s,'좋은',3,280,361,221,117,cream);
  label(s,'아침',917,280,361,221,117,cream);
  say(s,6,'인사는 무대 양쪽에만 있다. 엽서 위에 나타나는 글이 아니다.');
 }else {
  const s=sheet();
  area(s,cropOnly?'grip':'rise',[311,521,617],cropOnly?'좋은 아침의 두 낱말 사이에 붉은 선이 걸려 있다.':'좋은 아침의 두 낱말 사이로 해가 떠올랐다. 흰 배는 그대로다.');
  label(s,'좋은',7,200,409,218,116);
  label(s,'아침',860,200,405,218,116);
  say(s,6,cropOnly?'처음 엽서의 종이와 바다.':'해 양쪽에 인사를 썼다. 해와 배는 인쇄 그림의 일부다.');
 }
 {
  const s=sheet();
  area(s,'mail',[0,0,1672],mail);
  label(s,'아침우편',52,202,527,168,89);
  label(s,'손으로 해를 띄우는 엽서',32,386,569,88,31);
  say(s,7,'봉투에 넣은 출발 상태를 다시 보인다.');
 }
}
await D.save(portrait?1:7);
