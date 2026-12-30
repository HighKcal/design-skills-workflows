import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';

// Run from ppt/ after extracting the original art from the two larger decks.
const [dest,mode='play',...rest]=process.argv.slice(2);
assert(dest && !rest.length && ['play','words','book','whole'].includes(mode));
const hashes={
  "look": "79c990bf6b6804f7e8ab3d6a8e369d986a4986b77c23e19b8576ff2b47eddd3b",
  "cake": "ae67a7428315b87952715ff6a0fd9d2b874f85c44299c0e2d3f712f116ba57f2",
  "last": "897d2ec8d5c90a6edd5304933a45361b4848f0f876067340d145df4e5314d00b",
  "say": "4c89fe38c3e44a8a3461a68bb951dfc4b6d9ec9363cf233acf2985da31c95215",
  "hide": "778fd3a6f333b40946149d0d0d5438d1e0fbc1f01a4dffa430c8c91216ef9090",
  "slice": "e8900c6e909b54a97c6172a5d9ebe0f1d2060cf963d7755ba02e01ac34239250",
  "kids": "4bae48fe7f46fc1b013fc95ef561a892adab1aecae44b842a268631b1e343b85",
  "peek": "04aee20c9a1e55299777b7a292626fc758ec240a67f9c457ea5ca2c9b3de9e1b",
  "over": "6c8fc32e9d3ab04d797d62ef19873813589bf329b2747217b3778b4e15390b6a"
};
const captions={
  look:'빨간 머리핀을 꽂은 아이가 아래에서 고개를 내밀고 질문을 올려다본다.',
  cake:'파란 접시 위에 딸기 하나를 얹은 삼단 초콜릿 케이크가 서 있다.',
  say:'빨간 머리핀을 꽂은 누나가 동생을 가리키며 말한다. 동생 입가에 흰 크림과 초콜릿 두 점이 묻었다.',
  hide:'같은 머리핀을 꽂은 누나가 커다란 과자로 입을 가린다. 코 아래로 베어 문 자리가 보인다.',
  last:'케이크가 사라지고 딸기 한 알과 부스러기만 파란 접시에 남았다.',
  slice:'파란 접시 위에 딸기 하나를 얹은 커다란 초콜릿 케이크가 한 조각 있다.',
  kids:'누나가 옆에 있는 동생을 가리킨다. 동생의 입가에 하얀 크림과 초콜릿 두 점이 묻었다.',
  peek:'빨간 머리핀을 꽂은 누나가 한 입 베어 문 과자 뒤에 입을 숨기고 옆을 흘끗 본다.',
  over:'파란 접시 위에 부스러기 몇 점과 크림에 뒹구는 커다란 딸기 한 알이 남았다.'
};
const portrait=mode==='book'||mode==='whole';
const D=await photographicDeck('Bagel Fat One',dest,{portrait});
const {text,style,layout,photo,notes}=D;
const title=layout('그림',{}), slide=layout('대사',{});
const [width,height]=portrait?[720,1280]:[1280,720];
const art={}, credits=[];
const ingredients=portrait?['slice','look','kids','peek','over']:
  (mode==='words'?['cake','last']:['cake','last','say','hide']);
for(const name of ingredients){
  const blob=await fs.readFile(path.join(path.dirname(dest),'art',name+'.png'));
  assert.equal(createHash('sha256').update(blob).digest('hex'),hashes[name],name);
  art[name]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
let serial=0;
const dark='#31130E', paper='#FFC529', blue='#162784';
const milk='#FFF3D6', sky='#172581', lemon='#FFD132';

function plate(k) {
  const s=title(paper,{});
  const cropWidth=Math.min(art[k].w,art[k].h*width/height);
  // The illustrated paper deliberately runs behind type. Text sits on blank ground.
  photo(s,art[k],k+(++serial),captions[k],box(0,0,width,height),[0,0,cropWidth]);
  credits.push([s,'이 작품을 위해 OpenAI ImageGen으로 그린 장면.']);
  return s;
}

function plain(bg=paper) {
  const s=slide(bg,{});
  credits.push([s,'이 작품을 위해 쓴 대사.']);
  return s;
}

// Each word is real, editable text. Boxes may overlap at tilted, unpainted margins.
// Punctuation has its own box so the gaps stay legible on both tested renderers.
function arc(s,v,x,y,w,h,pt,r=0,c=dark) {
  const shape=text(s,v+' '+(++serial),v,box(x,y,w,h),
    style(pt,c,{verticalAlignment:'middle',alignment:'center',wrap:'none'}));
  if(r!==0) shape.rotation=r;
}

function line(s){
 arc(s,'먹었다고요',33,415,1054,238,171);
 arc(s,'?',1018,399,227,278,183);
}
function reading(n){
 const s=plain();
 const words=['제가','케이크를','다'];
 // x, y, width, height (px), size (pt), rotation (degrees)
 const parts=[
  [[78,104,277,235,100],[378,104,550,235,100],[971,104,224,235,100]],
  [[32,10,551,407,213,-7],[579,96,450,227,91,3],[1028,89,194,235,107,6]],
  [[19,77,242,229,89,-7],[253,14,779,373,165,3],[1019,94,218,200,112,-8]],
  [[42,146,236,196,83,-5],[266,111,519,220,93,-5],[776,0,456,431,314,7]]
 ][n];
 for(const [i,[x,y,w,h,p,a=0]] of parts.entries())arc(s,words[i],x,y,w,h,p,a,n===i+1?blue:dark);
 line(s);
}
function start(){
 const s=plate('cake');
 arc(s,'한',31,27,395,345,195,-14);
 arc(s,'입',298,38,331,311,202,6);
 arc(s,'만',46,290,352,332,212,7);
 arc(s,'!',313,256,189,349,218,-13);
}
function praise(){
 const s=plate('last');
 arc(s,'딸기는',18,53,696,282,168,-9,blue);
 arc(s,'남겼는데요',10,284,635,192,99,-9,dark);
 arc(s,'!',615,220,100,203,115,-9,dark);
}

function stage(pictures) {
  start();
  reading(0);
  reading(1);
  if (pictures) plate('say');
  reading(2);
  if (pictures) plate('hide');
  reading(3);
  plate('last');
  praise();

  const first = '[객석과 함께 ‘제가’에 힘을 줘서 읽는다.] “제가 케이크를 다 먹었다고요?”';
  const second = '[객석과 함께 ‘케이크를’을 강조한다.] “제가 케이크를 다 먹었다고요?”';
  const blame = '“저 말고 동생이요.” [억울한 얼굴로 옆을 본다.]';
  const deny = '“전 과자를 먹었는데요.” [입을 가린다.]';
  const cues = [
    pictures ? '[0:00~0:07] “빨간 핀 꽂은 친구, 한 입만 달라더니 다 먹었어?” [의심스러운 눈으로 묻는다.]'
      : '[0:00~0:07] “한 입만 달라더니, 네가 케이크를 다 먹었어?” [의심스러운 눈으로 묻는다.]',
    '[0:07~0:17] “변명이 세 가지예요. 다음 장부터 파란 말에 힘을 줘서 끝까지 같이 읽어요!” [눈을 맞추고 넘긴다.]',
    ...(pictures ? [
      '[0:17~0:22] ' + first,
      '[0:22~0:26] ' + blame,
      '[0:26~0:31] ' + second,
      '[0:31~0:36] ' + deny,
    ] : [
      '[0:17~0:26] ' + first + ' ' + blame,
      '[0:26~0:36] ' + second + ' ' + deny,
    ]),
    '[0:36~0:48] [객석과 함께 ‘다’를 길게 끈다.] “제가 케이크를 다 먹었다고요?” “이번엔 어떤 변명이 좋을까요?” [4초 대답을 기다린다.]',
    '[0:48~0:53] “잘 보세요.” [3초 접시를 보여 주고 넘긴다.]',
    '[0:53~0:58] “딸기는 남겼는데요!” [어깨를 으쓱한다.]',
  ];
  for (const [i,[s,credit]] of credits.entries()) notes(s,[cues[i]],[credit]);
}

function guide(){
 const s=plate('look');
 arc(s,'네가',64,21,561,203,119,-8,milk);
 arc(s,'다 먹었어',48,192,534,207,95,-4,milk);
 arc(s,'?',549,159,105,218,111,9,milk);
 arc(s,'빨간 핀 꽂은 누나가 돼서',21,400,680,107,46,0,milk);
 arc(s,'세 번 변명해 봐',33,482,608,123,62,0,milk);
 arc(s,'!',558,479,83,129,71,0,milk);
 arc(s,'노란 말에 힘을 줘.',28,605,657,132,46,0,lemon);
}
function row(s,v,y,p,a,c=milk){
 const h=Math.round(p*1.75);
 arc(s,v,16,y,688,h,p,a,c);
}
// Only the central word in the second excuse gets four separate syllables.
function chorus(n){
 const s=plain(sky);
 const sizes=[
 [[258,17,-9],[116,495,-9],[113,758,-9]],
 [[111,80,-9],[137,375,-9],[97,672,-9]],
 [[95,26,-9],[96,185,-9],[343,366,-9]]][n];
 for(let [i,w] of ['제가','케이크를','다'].entries()){
  let [p,y,a]=sizes[i];
  if(mode==='book'&&n===1&&n===i){
   for(let [j,ch] of Array.from(w).entries()){
    const [xx,yy,angle]=[[11,390,9],[170,424,-6],[331,364,-16],[504,319,5]][j];
    arc(s,ch,xx,yy,204,236,131,angle,lemon);
   }
  }else row(s,w,y,p,a,i===n?lemon:milk);
 }
 arc(s,'먹었다고요',26,998,590,217,93,-9,milk);
 arc(s,'?',581,939,97,236,103,-9,milk);
}

function front(){
 const s=plate('slice');
 arc(s,'한',15,55,243,291,145,-14);
 arc(s,'입',225,86,205,274,142,12);
 arc(s,'만',392,52,211,282,142,-8);
 arc(s,'!',577,31,117,281,157,9);
}
function kids(){
 const s=plate('kids');
 arc(s,'저 말고',27,75,616,217,103,-7);
 arc(s,'동생이요',26,259,566,249,111,-7,sky);
 arc(s,'!',551,220,117,247,136,-7,sky);
}
function more(){
 const s=plate('peek');
 arc(s,'전',16,63,214,210,112,8);
 arc(s,'과자를',208,58,469,259,126,9,sky);
 arc(s,'먹었는데요',27,280,574,236,91,8);
 arc(s,'!',557,322,117,240,124,8);
}
function retort(){
 const s=plate('over');
 arc(s,'딸기는',33,170,652,395,167,-10,sky);
 arc(s,'남겼는데요',16,479,608,216,97,-10);
 arc(s,'!',582,423,106,228,136,-12);
}
function pause(){
 const s=plate('over');
 arc(s,'이번엔',48,205,599,201,91,4);
 arc(s,'뭐라고 하지',25,366,565,225,85,4);
 arc(s,'?',556,387,120,226,118,4);
}

if(portrait) {
  front(); guide();
  chorus(0); kids();
  chorus(1); more();
  chorus(2); pause(); retort();
  for(const [s,credit] of credits) notes(s,[],[credit]);
} else {
  stage(mode==='play');
}
await D.save(mode==='words'?7:9);
