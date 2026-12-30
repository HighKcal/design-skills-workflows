import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {photographicDeck,box} from '../photographs.mjs';

const [dest, edition, ...more] = process.argv.slice(2);
const faces = {
  hush:'IBM Plex Sans KR',
  chuckle:'Diphylleia',
  note:'Gowun Batang',
  spool:'Gowun Batang',
  miles:'Diphylleia',
  pair:'Diphylleia',
};
assert(dest && Object.hasOwn(faces,edition) && !more.length, 'Pass an empty destination and one edition from studio.md.');
const d = await photographicDeck(faces[edition],dest,{portrait:!['spool','miles'].includes(edition)});
const ink='#051D29', cherry='#881321', paper='#FFF0D8', cream='#FDECD6', pale='#FFF2D9';
const forms=d.layout('인사',{});
const lay=d.layout('장갑',{});
let uid=0;
function line(s,txt,x,y,w,h,size,fill,opts={}) {
  return d.text(s,'문장 '+(++uid),txt,box(x,y,w,h),d.style(size,fill,{
    alignment:'center', verticalAlignment:'middle', wrap:'none', ...opts,
  }));
}

const wordCredit='이 작품을 위해 직접 쓴 글입니다.';
const imageCredit='이 작품을 위해 OpenAI ImageGen으로 만든 가상 장면입니다.';
function end(s,picture=false) {
  s.speakerNotes.text=picture?[wordCredit,imageCredit].join('\n'):wordCredit;
}

const stills={};
async function load(dir,key) {
  const blob = await fs.readFile(path.join(dir,key+'.png'));
  assert.equal(blob.subarray(1,4).toString(),'PNG');
  stills[key]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
}
for (const k of ['pair','platform','home','glass']) await load('research/series14/train/brief',k);
if (edition!=='hush') {
  const folder=path.join(path.dirname(dest),'art');
  for (const k of ['pass','fiber','rails','welcome','night','tug','hold']) await load(folder,k);
}
stills.still=stills.platform;

function still(s,k,txt,x,y,w,h,source) {
  return d.photo(s,stills[k],'겨울 '+(++uid),txt,box(x,y,w,h),source);
}

const captions={
  pass:'눈 덮인 푸른 산을 돌아 나오는 두 칸 열차의 창과 전조등이 주황색으로 빛난다.',
  glass:'젖은 차창에 빨간 벙어리장갑을 낀 손이 올라와 있다.',
  fiber:'열차의 푸른 좌석에서 빨간 털장갑 끝이 한 올 풀려 왼쪽으로 이어진다.',
  rails:'눈밭을 가로지르는 굵은 빨간 털실 아래에 왼쪽을 향하는 작은 두 칸 열차가 보인다.',
  welcome:'마중 나온 사람이 펼쳐 든 붉은 장갑 위에 털실 끝이 닿는다. 뒤에서는 불빛 두 개가 다가온다.',
  tug:'실 한 가닥이 왼쪽으로 팽팽하게 당겨지며 장갑 손목을 들어 올렸다.',
  still:'눈 오는 승강장. 베이지색 외투를 입고 벙어리장갑을 낀 손을 가만히 내렸다.',
  night:'뜨개코가 가득한 푸른 밤의 눈밭. 불을 켜고 왼쪽으로 달리는 작은 두 칸 기차 위로 기차만큼 굵은 붉은 털실이 건너간다.',
  hold:'기차가 역에 섰다. 외투 색이 다른 두 사람이 흰 줄이 든 빨간 장갑을 끼고 손을 잡았다. 한쪽 손목에 짧은 빨간 실이 남았다.'
};

function picture(key,crop,area=[0,0,720,1280],bg=ink) {
  const s=lay(bg,{});
  const {w,h}=stills[key];
  const width=Math.min(w,h*area[2]/area[3]);
  const frame=crop??[(w-width)/2,(h-width*area[3]/area[2])/2,width];
  still(s,key,captions[key],...area,frame);
  end(s,true);
  return s;
}

function say(s,words,top,size,color=pale,alignment='center',x=49,w=622) {
  const rowHeight=1.79*size;
  for(const [j,row] of words.split('|').entries()) {
    line(s,row,x,top+rowHeight*j,w,rowHeight,size,color,{alignment});
  }
}

// Set four starting positions before choosing the size and colour of each word.
function sound(out) {
  const s=forms(out?ink:cherry,{});
  const descending=out?[paper,'#F2CF9B','#93B0BA','#6A93A3']:['#FFF6CF','#FFD59C','#FFA080','#F78973'];
  const sizes=[114,102,90,78];
  for(let i=0;i<4;i++) {
    const k=out?i:3-i,f=sizes[k],w=f*2.82;
    const x=195+k*120;
    const mid=(out?[212,498,772,1035]:[217,478,752,1038])[i];
    line(s,'안녕',x-w*.5,mid-f*.88,w,f*1.76,f,descending[k]);
  }
  end(s);
}

if(edition==='hush') {
  {
    const s=lay(paper,{});
    still(s,'pair','짙은 녹색 의자 가운데로 손목을 기울인 빨간 벙어리장갑의 왼쪽 짝',42,391,298,808,[0,119,492]);
    still(s,'pair','눈이 묻은 털장갑. 다른 짝과 마찬가지로 손목에 흰 줄이 있다.',380,391,298,808,[532,119,492]);
    line(s,'한',42,75,298,240,103,ink,{bold:true});
    line(s,'켤레',380,75,298,240,103,ink,{bold:true});
    end(s,true);
  }
  {
    const s=lay(ink,{});
    still(s,'glass','겨울 기차 창에 빨간 벙어리장갑을 댔다. 역의 불빛이 비친다.',0,0,720,1280,[53,0,864]);
    line(s,'한 짝은',121,119,527,111,42,cream,{alignment:'left',bold:true});
    line(s,'기차를 탔다',121,216,540,100,40,cream,{alignment:'left'});
    end(s,true);
  }
  sound(true);
  {
    const s=lay(ink,{});
    still(s,'platform','승강장에 서서 손을 내린 사람의 빨간 장갑과 선로 끝 불빛 둘.',0,0,720,1280,[60,0,864]);
    line(s,'한 짝은',75,119,527,111,42,cream,{alignment:'right',bold:true});
    line(s,'마중을 나갔다',62,216,540,100,40,cream,{alignment:'right'});
    end(s,true);
  }
  sound(false);
  {
    const s=lay(paper,{});
    still(s,'home','한 외투의 주머니에 두 벙어리장갑이 나란히 들어갔다.',42,81,636,1118,[73,0,872]);
    line(s,'이제 한 주머니',104,793,512,117,37,paper);
    end(s,true);
  }
  await d.save(6);
}

if(edition==='chuckle') {
  let s=picture('pass');
  say(s,'한 올',108,84);
  say(s,'먼저',277,84);
  s=picture('still',[0,234,646]);
  say(s,'벌써 나왔어?',120,43,pale,'right',95,560);
  s=picture('glass',[111,0,864]);
  say(s,'난 아직|두 정거장 전인데.',146,37,pale,'left',103,571);
  s=picture('fiber');
  say(s,'내 장갑이 자꾸|네 쪽으로 풀린다.',131,40);
  picture('night');
  s=picture('welcome',[157,0,776]);
  say(s,'손에 닿으면|살짝만 당겨 봐.',119,44);
  s=picture('tug');
  say(s,'앗!',146,86);
  s=picture('hold');
  say(s,'살짝이라니까.',1031,44);
  await d.save(8);
}

if(edition==='note') {
  let s=picture('pass',[0,390,941],[0,397,720,883],paper);
  say(s,'한 올의 답장',107,72,cherry);
  s=picture('still',[6,244,641]);
  say(s,'거긴 많이 추워?',138,36,pale,'right',126,542);
  s=picture('glass',[112,0,864]);
  say(s,'나는 아직|두 정거장이나 남았어.',153,34,pale,'left',92,578);
  s=picture('fiber');
  say(s,'자꾸만',115,46);
  say(s,'네 쪽으로 풀린다.',210,43);
  picture('rails');
  s=picture('welcome',[157,0,776]);
  say(s,'네 손에 닿으면|살짝 당겨 봐.',153,43);
  s=picture('tug');
  say(s,'응,',155,46);
  say(s,'나도 느꼈어.',256,46);
  await d.save(7);
}

// The yarn meets at x=351 and x=929. Keep the three pictures independent.
function panels() {
  const s=lay(ink,{});
  still(s,'welcome','왼쪽에는 펼친 장갑과 손끝에 얹힌 실. 뒤로 전조등 두 개가 다가온다.',0,0,351,720,[190,24,644]);
  still(s,'rails','눈밭을 가로질러 가는 빨간 실 아래로 그와 맞먹는 굵기의 작은 열차가 왼쪽으로 향한다.',351,0,578,720,[0,261,941]);
  still(s,'fiber','오른쪽 장갑 손목에서 풀린 실이 세 사진에서 한 가닥으로 이어진다.',929,0,351,720,[0,234,617]);
  end(s,true);
  return s;
}
if(edition==='spool') {
  say(panels(),'실은,|보고 싶어.',87,50,cherry,'center',374,532);
  await d.save(1,{coverRole:'none'});
}

if(edition==='miles') {
  say(panels(),'두 정거장만큼|실이 풀렸다.',100,39,cherry,'center',373,534);
  await d.save(1,{coverRole:'none'});
}

if(edition==='pair') {
  const s=picture('night');
  say(s,'두 정거장만큼|실이 풀렸다.',195,48);
  await d.save(1,{coverRole:'none'});
}
