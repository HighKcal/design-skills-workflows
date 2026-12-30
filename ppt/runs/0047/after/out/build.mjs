import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Diphylleia',dest,{portrait:true});
const cold='#04212D', wool='#9F1D1B', cream='#FFECCD';
function credit(slide,line){
  D.notes(slide,[],[line]);
  slide.speakerNotes.text=String(slide.speakerNotes.text).replace(/^Sources\n/,'출처\n');
}
const picture=async (slide,filename,name,description,frame,region)=>{
  const blob=await fs.readFile(path.join(brief,filename));
  const data={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
  D.photo(slide,data,name,description,frame,region);
  credit(slide,'글은 이 작품을 위해 직접 썼습니다. 그림은 OpenAI ImageGen으로 만든 가상 장면입니다.');
};
const photoPage=D.layout('한 켤레',{});
const station=D.layout('겨울역',{
  '시구':[box(228,167,438,168),D.style(45,cream),'body']
});
const call=D.layout('인사',{});
const centered=(slide,name,words,x,y,w,size)=>{
  D.text(slide,name,words,box(x-w/2,y,w,size*1.65),D.style(size,cream,{alignment:'center'}));
};
function greetings(welcome) {
  const slide=call(welcome?wool:cold,{});
  const colors=welcome?[cream,'#F9DABB','#F0C3A1','#E9AF97']:[cream,'#D5D7CE','#A5C0C5','#82A7B5'];
  for(let line=0;line<4;line++){
    const distance=welcome?3-line:line;
    const size=[180,110,67,41][distance];
    const left=72+156*distance,top=(welcome?112:180)+270*line;
    // 첫 획이 닿는 자리에 맞춰 글꼴 안의 여백을 뺀다.
    const frame=box(left-size*0.11,top-size*0.28,size*2.8,size*1.58);
    D.text(slide,'인사 '+(line+1),'안녕',frame,D.style(size,colors[distance]));
  }
  credit(slide,'글은 이 작품을 위해 직접 썼습니다.');
}
const page=box(0,0,720,1280);
const pair=photoPage('#020E16',{});
await picture(pair,'pair.png','나란히 놓인 장갑',
  '눈이 조금 묻은 빨간 벙어리장갑 한 켤레가 기차 창 아래 짙은 청록색 의자에 손목을 맞대고 놓여 있다.',
  box(0,100,720,1080),[0,0,1024]);
centered(pair,'제목 앞말','한',184,224,240,84);
centered(pair,'제목 뒷말','켤레',544,224,304,84);

const glass=station(cold,{'시구':'한 짝은\n기차를 탔다'});
await picture(glass,'glass.png','차창 안의 인사',
  '눈발이 날리는 기차 밖에서 본 창문. 물방울 맺힌 유리 너머로 빨간 벙어리장갑 한 짝이 손끝을 세우고 있다.',
  page,[80,0,864]);
greetings(false);

const platform=station(cold,{'시구':'한 짝은\n마중을 나갔다'});
await picture(platform,'platform.png','승강장의 기다림',
  '눈 내리는 승강장에 선 사람의 코트 자락 옆으로 빨간 벙어리장갑 한 짝이 보인다. 선로 저편에 열차의 불빛 두 개가 켜져 있다.',
  page,[64,0,864]);
greetings(true);

const pocket=photoPage(cold,{});
await picture(pocket,'home.png','주머니 안의 두 짝',
  '짙은 남색 외투의 주머니 하나에서 빨간 장갑 두 짝의 흰 줄무늬 손목이 나란히 내다보인다.',
  page,[54,0,864]);
centered(pocket,'끝 구절','이제 한 주머니',362,807,592,52);
await D.save(6);
