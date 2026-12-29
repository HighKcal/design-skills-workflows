import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {photographicDeck,box} from '../photographs.mjs';

// fold stacks three film strips, gate holds the salt flat on the left.
// 'study' reproduces the different captions before the two independent readings.
// 'caption' has a common question. 'show' also clarifies the presenter’s cues.
const [dest,kind='fold',edition='show',...extra] = process.argv.slice(2);
assert(dest && ['gate','fold'].includes(kind) && ['study','caption','show'].includes(edition) && !extra.length);
const family='Noto Serif CJK KR';
const D = await photographicDeck(family,dest);
const {layout,photo,text,style,notes}=D;
const brief='runs/0031/frozen/brief';
async function source(letter){
  return {blob:await fs.readFile(path.join(brief,letter+'.png')),w:1672,h:941,contentType:'image/png'};
}
const [K,M,R]=await Promise.all(['K','M','R'].map(source));
const ink='#090808', light='#FFF2D2', amber='#FFBE53', oxblood='#5B100C';
const title=(pt,color=light,alignment='center',bold=true)=>style(pt,color,{bold,alignment,wrap:'none',verticalAlignment:'middle'});
const type=(s,id,words,frame,...args)=>text(s,id,words,box(...frame),title(...args));
const add=(s,file,id,alt,frame,segment)=>photo(s,file,id,alt,box(...frame),segment);
const sources=(shots,section)=>['〈새벽 택시〉 독립영화제 편집 수업. 가상 장면을 위해 AI로 제작한 '+shots.trim(),
 '편집 조건은 같은 수업 의뢰서의 ‘편집실에서 온 부탁’에 따른다. '+section];
const whole=[0,0,1280,720], full=[0,0,1672];
const gate=kind==='gate';
const guided=edition==='show';
{
  const credit=layout('창문',{
    Title:[box(30,12,1220,247),title(128,oxblood)]
  });
  const s=credit(ink,{Title:'새벽　택시'});
  add(s,K,'뒷창에 걸린 해','붉은 택시의 뒷창에는 낮은 해가, 앞창에는 오른쪽을 보는 운전자가 있다.',whole,[314,156,686]);
  notes(s,[
    '[0:00~0:11] [3초 기다린다.]',
    '“새벽 택시입니다. 뒷자리에 해를 태우고 염전을 달립니다.”',
    '[해에서 창틀을 건너 기사까지 짚고 넘긴다.]'
  ],sources('K.png의 두 창. ', '차는 이 구간에서 한 번도 돌아서지 않는다.'));
}

const altK='염전 K. 차 앞쪽과 전조등은 화면 오른쪽에 있다. 앞문에는 TAXI라고 쓰여 있다.';
const altM='터널 M. 전조등 두 개가 화면 왼쪽을 비춘다. 앞문에 TAXI가 읽힌다.';
const altR='터널 R. 차 앞쪽에서 화면 오른쪽으로 빛이 뻗는다. 앞문에 TAXI가 읽힌다.';
const mirror='터널 M을 좌우 반전한 모습. 두 전조등이 오른쪽을 비추지만 문에 적힌 네 글자는 거울에 비친 듯 순서와 모양이 뒤집혔다.';
const comparison=layout('두 컷',{
  Title:[box(20,4,1240,86),title(32)],
  Subtitle:[box(20,630,1240,82),title(23,light,'center',false)]
});
const left=(s,n)=>add(s,K,n+' 염전',altK,[0,96,637,528],[345,146,914]);
{
  const s=comparison(ink,{Title:'K 다음에는 어느 컷을 이을까요?',Subtitle:'같은 쪽으로 달리면서 TAXI가 똑바로 읽혀야 합니다'});
  if(gate){
    left(s,'선택');
    add(s,M,'선택 터널 M',altM,[643,96,637,261],[525,300,1080]);
    add(s,R,'선택 터널 R',altR,[643,363,637,261],[623,181,1020]);
    type(s,'첫 컷','K',[18,106,90,84],42,oxblood);
    type(s,'첫 후보','M',[1171,95,90,84],42,amber);
    type(s,'다음 후보','R',[1171,360,90,84],42,amber);
  } else {
    const frames=[
      [K,'K',altK,[243,477,1100]],
      [M,'M',altM,[624,489,972]],
      [R,'R',altR,[643,388,1028]]
    ];
    for(const [i,[file,id,alt,segment]] of frames.entries()){
      add(s,file,'선택 '+id,alt,[124,96+178*i,1156,172],segment);
      type(s,'컷 '+id,id,[3,96+178*i,118,172],52,amber);
    }
  }
  notes(s,[
    '[0:11~0:44] [K에서 전조등과 앞문을 차례로 짚는다.]',
    guided ? '“첫 컷은 케이. 염전에서 터널까지 쭉 갑니다. 계속 같은 쪽으로 달리고, 앞문에 쓴 택시도 똑바로 읽혀야 해요.”' :
      '“염전 케이부터 터널까지 쭉 갑니다. 우리 영화에서는 계속 같은 쪽으로 달리고, 앞문에 쓴 택시도 똑바로 읽혀야 해요.”',
    '[M과 R의 이름을 짚는다.] “엠일까요, 알일까요? 터널은 그대로 써도 되고 좌우를 통째로 뒤집어도 돼요.”',
    '[손을 내리고 10초 기다린다.] [한 컷을 속으로 골랐을 때 넘긴다.]'
  ],sources('K.png, M.png, R.png 확대. ','K는 고정하고 터널 장면 전체를 원본 그대로 쓰거나 좌우로만 뒤집을 수 있다. 상영본에는 확대나 삽입을 하지 않는다.'));
}

// Crop the same part of M twice, and mirror its second native picture in place.
// The I in TAXI and the T in its reflection fall under the same hand.
const reaction = edition!=='study' ? '택시가 돌아선 것 같죠?' :
  gate ? '두 차가 마주 옵니다' : '눈이 오른쪽으로 갔다가 왼쪽으로 돌아옵니다';
for (const flip of [false,true]){
  const word=flip?'M을 좌우로 뒤집으면':'M을 그대로 이으면';
  const s=comparison(ink,{Title:word,Subtitle:flip?'차는 오른쪽으로 갑니다. 앞문에는 뭐라고 쓰였죠?':reaction});
  let picture;
  if (gate){
    left(s,flip?'반전 비교':'원본 비교');
    picture=add(s,M,flip?'반전한 M':'원본 M',flip?mirror:altM,[643,96,637,528],[638,133,944]);
  } else {
    add(s,K,flip?'위 염전 반전 비교':'위 염전 원본 비교',altK,[0,96,1280,261],[236,457,1115]);
    picture=add(s,M,flip?'아래 반전한 M':'아래 원본 M',flip?mirror:altM,[0,363,1280,261],[642,459,937]);
  }
  if (flip) picture.position.merge({horizontalFlip:true});
  notes(s,flip?[
    guided ? '[0:56~1:12] [손끝 바로 위 T에서 같은 문의 왼쪽 끝 I로 손을 옮긴다.]' :
      '[0:56~1:12] [손끝의 T와 반대편의 I를 차례로 짚는다.]',
    '“방향은 맞았어요. 글자는요?” [3초 기다린다.]',
    '“맨 끝 글자, 알파벳 아이가 처음으로 왔죠. 알도 뒤집으면 방향과 글씨가 틀어져요.”',
    '[손을 내리고 염전으로 돌아간다.]'
  ]:[
    '[0:44~0:56] [두 차의 전조등을 차례로 짚는다.]',
    '“엠을 그대로 이으면 택시가 돌아선 것 같죠. 마지막 글자를 보세요. 뒤집어 볼까요?”',
    guided ? '[M 앞문의 I 바로 밑을 짚는다. 글자를 가리지 않고 손을 고정한 채 넘긴다.]' : '[M의 I를 짚은 채 넘긴다.]'
  ],sources('K.png, M.png 확대. ',flip?'M 사진 개체에 PowerPoint의 가로 뒤집기를 적용한 보기다.':'두 장면 모두 반전하지 않았다.'));
}

const release=layout('상영',{
  Title:[box(24,632,1232,76),title(25,light,'center',true)]
});
{
  const s=release(ink,{Title:'K'});
  add(s,K,'염전 전체',altK,whole,full);
  notes(s,[
    '[1:12~1:20] “케이의 전조등을 따라가세요.”',
    '[오른쪽 전조등에서 손을 내린다.] [3초 기다린다.] [바로 넘긴다.]'
  ],sources('K.png 전체. ', '앞 장면은 K로 정해져 있다.'));
}
{
  const s=release(ink,{Title:'R 원본'});
  add(s,R,'터널 전체',altR,whole,full);
  notes(s,[
    '[1:20~1:30] [2초 조용히 둔다.]',
    '“계속 오른쪽. 글자도 읽히죠? 케이 뒤에 알, 그대로 갑니다.”',
    '[화면을 켜 둔 채 마친다.]'
  ],sources('R.png 전체. ','K 다음에 R을 뒤집지 않고 잇는다.'));
}

await D.save(6,{shareMedia:true});
