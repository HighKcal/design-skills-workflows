import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';

const [dest,mode='act',row='A8',...args]=process.argv.slice(2);
assert(dest && !args.length && /^[A-Z][1-9]$/.test(row) &&
 ['bare','shape','play','hand','han','six','seven','eight','clear','big','act','bow'].includes(mode));
const play=mode==='act'||mode==='bow';
const hold=mode==='act'||mode==='eight'||mode==='big';
const long=play||hold||['seven','clear'].includes(mode);
const revised=long||mode==='six';
const bare=mode==='bare', seatNo=mode!=='shape'&&!bare;
const font=mode==='han'?'Black Han Sans':['hand','seven','six','eight','act','bow'].includes(mode)?'Yeon Sung':'Do Hyeon';
const D=await photographicDeck(font,dest);
const {layout,text,style,photo,notes}=D;
const page=layout('극장',{});
const blue='#082876';
const full=[0,0,1280,720];
const images={};
const registry={
  "catch": "a041e4300da48caf46810b0975bdbcdcf492a1cdcc2f130000fcae08508147c3",
  "feed": "98767e82b35909c7b1f3db66c2f0818d89c952b52dac13318117a90106becaee",
  "open": "71db6daf5731ecc78dad59f7dedf94346717283ae92dedf4e39c695aedbe9d6b",
  "rest": "11fcffe5e38ee60f52e5f0bb3a47375d50e2d9b647af986e20f910f2f874deb3",
  "tip": "1a48747264171db68cfbced6b9c671e32e7e7cde120704a5ea7a7a39414a75fa",
  "mine": "17d6913053e52c55f58d954ad3bacc88fb4a85929b787f700a6df8ebdfef6254",
  "near": "299d20c1e3d755185d0e04a3f210b7d783730ed3200e7649d7a17b7e55cecef2",
  "offer": "d77275344bc6cad35cf1720166b57199f64addb9095fd91339f7853815a4958e",
  "pinch": "d95a63bd5c2cf6f4c3c077129b3c05fdafc6f1555faf481ff18316de97aad20b"
};
for(const [name,hash] of Object.entries(registry)){
 const folder=['offer','mine','near','pinch'].includes(name)?path.join(path.dirname(dest),'art'):'research/series13/bird/brief';
 const blob=await fs.readFile(path.join(folder,name+'.png'));
 assert.equal(createHash('sha256').update(blob).digest('hex'),hash,name);
 images[name]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
let count=0;
const say=(s,v,area,sz,align='left',angle=0,color=blue)=>{
 const t=text(s,v+' '+(++count),v,box(...area),style(sz,color,{alignment:align,verticalAlignment:'middle',wrap:'none'}));
 if(angle)t.rotation=angle;
 return t;
};
function show(s,k,a,view,frame=full){return photo(s,images[k],k+' '+(++count),a,box(...frame),view);}
function scene(k,a,view=[0,96,1536]){
 const s=page('#FFD100',{});
 show(s,k,a,view);
 return s;
}
function seat(s,k,view,label=row){
 // Match the slant of each ticket. Separate writable type lies inside the paper edge.
 const [cx,cy,tilt]=k==='pinch'?[299,650,5]:k==='mine'?[296,655,7]:k==='near'?[207,470,2]:[283,672,2];
 const [left,top,width]=view;
 const q=1280/width;
 return say(s,label,[(cx-left-61)*q,(cy-top-36)*q,122*q,72*q],(revised&&font==='Yeon Sung'?40:34),'center',tilt);
}
function first(){
 const s=scene('rest','오른쪽 주황 부리 끝과 글줄 사이가 맞물린다.',[0,304,838]);
 say(s,'공연이',[52,88,648,226],151,'left',-7.6);
 say(s,'끝나면',[147,402,690,232],158,'left',6.2);
 return s;
}
function takeBow(){
 const d=[0,0,1536];
 const s=scene(bare?'catch':'mine','부리에 분홍 표가 매달려 있고 솟은 꼬리 끝 바로 위에 새의 이름이 있다.',d);
 if(seatNo)seat(s,'mine',d);
 if(play){
  say(s,'내 표를',[40,50,500,160],104);
  say(s,'맡아 줘',[45,199,507,151],93);
  say(s,'쫑긋아',[684,111,511,164],105,'center',-26);
  return s;
 }
 say(s,'오늘의 표를',[40,84,538,129],75);
 say(s,'부탁해',[42,218,509,141],90);
 say(s,'쫑긋',[717,116,450,153],(revised&&font==='Yeon Sung'?122:108),'center',-26);
 return s;
}
const cues=[
  "[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]",
  "[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]",
  "[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]",
  "[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]",
  "[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]",
  "[0:36~0:45] “오늘의 표를 부탁해, 쫑긋! 꺼낼 땐 꼬리를 다시 꾹!” [새 이름과 꼬리 끝을 차례로 짚는다.]"
];
const fixed=[0,96,1536];
const art=['rest','tip','open',bare?'feed':'offer',bare?'catch':'mine',bare?'catch':'mine'];
if(revised){
 cues[0]='[0:00~0:06] “오늘 본 연극, 우리 표는 어디에 둘까요?” [객석을 본다.]';
 cues[2]='[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [관객은 한 손가락으로 누르는 시늉을 하고, 진행자는 엄지와 검지를 벌린다.]';
 cues[3]='[0:22~0:30] “누른 채로, 다른 손으로 표 끝을 얹어요.” [왼쪽 손을 따라간다.]';
 cues[4]='[0:30~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [손가락을 닫는다.]';
 cues[5]='[0:36~0:45] “오늘의 표를 부탁해, 쫑긋아! 꺼낼 땐 꼬리를 다시 꾹!” [이름을 부르고 꼬리 끝을 짚는다.]';
}
const pages=[first(),
 scene('tip','오른쪽에서 손끝이 파란 꼬리 끝에 닿았다. 왼쪽 주황 부리는 닫혀 있다.'),
 scene('open','검지가 꼬리를 아래로 누르자 반대쪽 윗부리가 확 들렸다.'),
 ...(long?[scene('near','꼬리를 누른 채로 다른 손이 분홍 표를 들고 왔다. 주황 부리와 표 사이에 틈이 남았다.')]:[]),
 scene(art[3],'오른손은 꼬리를 누른 채다. 다른 손의 두 손가락으로 분홍 표를 아랫부리 끝에 놓았다.'),
 ...(hold?[scene('pinch','누르던 손이 떠나 꼬리는 솟고 부리는 표를 물었다. 다른 손은 아직 표 모서리를 쥐고 있다.')]:[]),
 scene(art[4],'두 손이 떠난 자리에서 표가 새의 부리에 매달려 있다. 꼬리가 다시 올라갔다.'),
 takeBow()
];
if(long){
 art.splice(3,0,'near');
 cues.splice(3,1,'[0:22~0:25] “누른 채로,” [다가오는 표를 따라간다.]',
  '[0:25~0:30] “다른 손으로 표 끝을 얹어요.” [표가 닿은 아랫부리를 짚는다.]');
}
if(hold){
 art.splice(5,0,'pinch');
 cues.splice(5,1,'[0:30~0:33] “꼬리를 놓으면, 앙!” [엄지와 검지를 닫는 순간 넘긴다.]',
   '[0:33~0:36] “표를 물었어요.” [표에서 손을 떼는 시늉을 한다.]');
}
if(play){
 cues[4]='[0:25~0:31] “다른 손으로 표 끝을 얹어요. 꼬리를 놓으면,” [꼬리에서 손을 뗀다. 다음 ‘앙!’과 동시에 넘긴다.]';
 if(hold){
  cues[5]='[0:31~0:33] “앙!” [엄지와 검지를 닫는다. 반대 손은 표를 잡은 채 멈춘 뒤, 그 손을 떼면서 다음 장으로 넘긴다.]';
  cues[6]='[0:33~0:37] “표를 물었어요.” [두 손을 펴서 보여 준다. ‘꺼낼 땐’ 직전에 넘긴다.]';
 }else{
  cues[5]='[0:31~0:37] “앙! 표를 물었어요.” [엄지와 검지를 닫는다. 잠깐 새를 가만히 둔다. ‘꺼낼 땐’ 직전에 넘긴다.]';
 }
 cues[cues.length-1]='[0:37~0:45] “꺼낼 땐 꼬리를 다시 꾹! 쫑긋아, 내 표를 맡아 줘.” [꼬리 끝을 짚는다. 마지막 인사는 객석과 함께 한다.]';
}
if(seatNo)for(let j=3;j<pages.length-1;j++)seat(pages[j],art[j],fixed);
for(const [j,s] of pages.entries()){
 notes(s,[cues[j]],['가상의 공연과 나무새 쫑긋. OpenAI ImageGen으로 제작한 장면 '+art[j]+'. 실물 촬영이나 사용 시험이 아니다. 그림 사이에 질감과 형태가 조금씩 다르다.',...(j>=3&&seatNo?['좌석 번호는 가상의 공연을 위해 따로 얹은 편집 글자다.']:[])]);
}
await D.save(hold?8:long?7:6);
