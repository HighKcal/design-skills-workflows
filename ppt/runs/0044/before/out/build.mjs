import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Black Han Sans',dest);
const scene=D.layout('장면',{});
const green='#004332', ivory='#FFF2D9';
const print=(slide,name,words,frame,size)=>D.text(slide,name,words,frame,D.style(size,ivory,{alignment:'center',verticalAlignment:'middle',wrap:'none'}));
const picture=async name=>{
  const blob=await fs.readFile(path.join(brief,name));
  return {blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
};
const cues=[
  '[0:00~0:06] “첫 공을 칠 시간입니다. 그런데요.” [탁구대 위를 둘러본다.]',
  '[0:06~0:18] “공이 없어요. 찾는 동안 대신 쳐 주세요. 손을 내리면 다 같이 읽어요.” [손을 든다.]',
  '[0:18~0:25] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]',
  '[0:25~0:31] “아직 찾고 있네요. 한 판 더 갈까요?” [손을 다시 든다.]',
  '[0:31~0:38] “자!” [손을 내린다.] [5초 관객이 함께 읽는다.]',
  '[0:38~0:45] “찾았다! 자, 이제 선수들 차례입니다.” [공을 가리키고 퇴장한다.]'
];
const still=async (n,file,name,description,crop)=>{
  const slide=scene(green,{});
  D.photo(slide,await picture(file),name,description,box(0,0,1280,720),crop);
  D.notes(slide,[cues[n-1]],['장면은 이 공연을 위해 OpenAI ImageGen으로 만든 가상 이미지('+file+')입니다. 화면 문구와 진행문은 직접 쓴 원고입니다.']);
  return slide;
};
const rally=D.layout('랠리',{});
const positions=[[120,271],[453,435],[712,302],[910,394],[1052,340],[1160,364]];
const play=(n,centres)=>{
  const slide=rally(green,{});
  centres.forEach(([x,y],i)=>print(slide,'타구 '+(i+1),i%2?'퐁':'핑',box(x-53,y-83,106,160),88));
  D.notes(slide,[cues[n-1]],['화면 문구와 진행문은 이 공연을 위해 직접 쓴 원고입니다.']);
};

const opening=await still(1,'eyes.png','탁구대 너머의 눈빛',
  '주황색 머리띠를 한 두 선수가 탁구대 양쪽 끝에서 눈만 내밀고 미간을 찌푸린다. 가운데 흰 선 위는 비어 있다.',[0,16,1536]);
print(opening,'개막작 제목','첫 공',box(125,9,1030,335),237);

const pair=await still(2,'rackets.png','주인 없는 라켓 두 자루',
  '초록 탁구대 오른쪽에 빨간 라켓과 검은 라켓이 손잡이를 맞댄 채 놓여 있다. 공은 보이지 않는다.',[96,0,1440]);
print(pair,'라켓 두 자루','라켓은\n둘인데',box(28,173,396,380),99);
play(3,positions);

const below=await still(4,'seek.png','탁구대 아래의 두 선수',
  '두 선수가 바닥에 손을 짚고 탁구대 아래를 들여다본다. 눈을 크게 뜨고 서로 다른 쪽을 살핀다.',[28,64,1508]);
print(below,'다시 객석에 묻기','한 판\n더?',box(78,166,378,388),112);
play(5,positions.map(([x,y])=>[1280-x,720-y]).reverse());

const ball=await still(6,'find.png','고리에 걸린 탁구공',
  '탁구대의 초록색 철제 고리에 흰 탁구공이 꼭 끼어 있다.',[30,0,1440]);
print(ball,'공을 찾은 순간','찾았다!',box(550,179,690,358),155);
await D.save(6);
