import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Black Han Sans', dest);
const green='#004534';
const chalk='#FFF0D8';
const field=D.layout('객석 랠리',{});
const score=[105,477,739,925,1062,1175];
const typeset=(slide,name,text,rect,size)=>D.text(slide,name,text,rect,D.style(size,chalk,{alignment:'center',verticalAlignment:'middle'}));
const heights=[273,424,313,395,334,379];
function rally(reverse) {
  const slide=field(green,{});
  [...'핑퐁핑퐁핑퐁'].forEach((letter,i)=>{
    const x=reverse ? 1280-score[5-i] : score[i];
    const y=reverse ? 720-heights[5-i] : heights[i];
    typeset(slide,`제${i+1}구 ${letter}`,letter,box(x-56,y-96,112,192),94);
  });
  return slide;
}

const cinema=D.layout('경기장',{});
async function tableau(file,name,alt,top) {
  const slide=cinema(green,{});
  const blob=await fs.readFile(path.join(brief,file+'.png'));
  const image={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
  D.photo(slide,image,name,alt,box(0,0,1280,720),[0,top,1536]);
  return slide;
}
const credit=(slide,cue,image)=>{
  const sources=['진행문과 화면 문구는 이 공연을 위해 직접 쓴 원고입니다.'];
  if(image) sources.push('장면은 이 공연을 위해 OpenAI ImageGen으로 만든 가상 장면입니다. ('+image+'.png)');
  D.notes(slide,[cue],sources);
};

const opening=await tableau('eyes','탁구대 너머의 선수들','주황색 머리띠를 맨 두 선수가 초록 탁구대 위로 눈만 내밀고 미간을 찌푸린다.',56);
typeset(opening,'제목','첫 공',box(110,9,1060,369),233);
credit(opening,'[0:00~0:06] “첫 공을 칠 시간입니다. 그런데요.” [탁구대 위를 둘러본다.]','eyes');

const paddles=await tableau('rackets','두 라켓','초록 탁구대에 빨간 라켓과 검은 라켓이 나란히 놓였다. 곁에 공은 보이지 않는다.',18);
typeset(paddles,'라켓은','라켓은',box(75,186,371,159),99);
typeset(paddles,'둘인데','둘인데',box(75,307,371,159),99);
credit(paddles,'[0:06~0:18] “공이 없어요. 찾는 동안 대신 쳐 주세요. 손을 내리면 다 같이 읽어요.” [손을 든다.]','rackets');

credit(rally(false),'[0:18~0:25] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]');

const search=await tableau('seek','탁구대 아래의 선수들','두 선수가 탁구대 아래에 엎드려 눈을 크게 뜨고 서로 다른 방향을 살핀다.',57);
typeset(search,'한 판','한 판',box(87,175,373,165),112);
typeset(search,'더?','더?',box(87,314,373,165),112);
credit(search,'[0:25~0:31] “아직 찾고 있네요. 한 판 더 갈까요?” [손을 다시 든다.]','seek');

credit(rally(true),'[0:31~0:38] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]');

const reveal=await tableau('find','공의 은신처','탁구대 아래 다리에 달린 초록색 금속 고리에 흰 탁구공 한 알이 꼭 끼어 있다.',0);
typeset(reveal,'발견','찾았다!',box(550,170,699,303),139);
credit(reveal,'[0:38~0:45] “찾았다! 자, 이제 선수들 차례입니다.” [공을 가리키고 퇴장한다.]','find');

await D.save(6);

