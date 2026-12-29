import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief]=process.argv.slice(2);
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const D = await photographicDeck('Noto Serif CJK KR',dest);
const {layout,photo,text,style,notes,save}=D;
const still=async c=>({blob:await fs.readFile(path.join(brief,c+'.png')),w:1672,h:941,contentType:'image/png'});
const [K,M,R]=await Promise.all(['K','M','R'].map(still));
const night='#0B0B0B', paper='#FFEFD3', ochre='#FFBC47', ink='#161515';
const crop=(slide,pic,id,alt,dim,reg)=>photo(slide,pic,id,alt,box(...dim),reg);
function line(s,id,value,dim,pt,fill=paper,bold=false,align='left'){
 return text(s,id,value,box(...dim),style(pt,fill,{bold,alignment:align,wrap:'none'}));
}
const heading = style(35,ink,{bold:true,alignment:'center',wrap:'none'});
const whiteHeading=style(35,paper,{bold:true,alignment:'center',wrap:'none'});
const pair=layout('두 장면 대조',{
  Title:[box(36,47,568,92),heading],
  Subtitle:[box(676,47,568,92),whiteHeading],
});
const decision=layout('터널 장면 선택',{
  Title:[box(36,47,568,82),heading],
  Subtitle:[box(36,133,568,64),style(23,ink,{bold:true,alignment:'center',wrap:'none'})],
});
const original=layout('염전에서 찾을 단서',{
  Title:[box(36,47,568,92),heading],
  Subtitle:[box(706,211,552,70),style(24,ochre,{bold:true,wrap:'none'})],
});
const closeup=layout('앞문의 글자',{
  Title:[box(64,211,552,70),style(24,ochre,{bold:true,wrap:'none'})],
});
function statement(s,x,top,bottom){
 line(s,'주행 방향',top,[x,303,550,91],42,paper,true);
 line(s,'앞문의 글자',bottom,[x,393,550,91],42,paper,true);
}
const salt=(s,name)=>crop(s,K,name,'염전 K의 운전자와 전조등은 화면 오른쪽을 향한다. 앞문에는 TAXI라고 쓰여 있다.',[0,0,638,720],[579,81,756]);
const source=(frames,condition)=>[
 '스틸 제공  〈새벽 택시〉 수업용 AI 제작 이미지 '+frames,
 '편집 조건 출처  〈새벽 택시〉 의뢰서 「편집실에서 온 부탁」. '+condition,
];
{
 const cover=layout('영화 제목',{
  Title:[box(54,23,1172,216),style(112,'#321311',{bold:true,alignment:'center',wrap:'none'})],
 });
 const s=cover(night,{Title:'새벽 택시'});
 crop(s,K,'염전의 새벽','분홍빛 염전 앞을 지나는 빨간 택시. 뒷좌석 창에 해가 보인다.',[0,0,1280,720],[0,0,1672]);
 notes(s,[
 '00:00–00:09  ·  9초',
 '처음 2초는 말없이 영화를 보여 준다. 화면을 가리지 않고 뒷좌석 창에 걸린 해에서 운전자로 시선을 옮긴다.',
 '“뒷좌석 창에 해가 걸렸습니다. 빨간 택시가 염전을 가로지릅니다.”',
 '00:09에 ‘가로지릅니다’가 끝나면 넘긴다.',
 ],source('K.png 전체.','이 구간은 염전에 있는 빨간 택시로 시작한다.'));
}
{
 const s=original(night,{Title:'염전 K',Subtitle:'터널에 들어가도'});
 salt(s,'염전 장면의 앞부분');
 statement(s,706,'계속 오른쪽으로','TAXI는 똑바로');
 notes(s,[
 '00:09–00:25  ·  16초',
 '왼쪽은 수업용 확대다. 전조등을 짚고 화면 오른쪽으로 손을 움직인다.',
 '“염전 장면 K는 이대로 둡니다. 차 앞이 오른쪽이죠? 이 택시는 터널까지 쭉 전진합니다.”',
 '앞문의 T에서 I까지 짚는다. “다음 화면에서도 오른쪽으로 달려야 해요. 앞문의 티, 에이, 엑스, 아이도 똑바로 읽혀야 하고요.”',
 '00:25에 오른쪽 조건 문구를 두 터널 장면으로 바꿔 보여 준다.',
 ],source('K.png 앞부분 확대.','K는 수정할 수 없고 차는 항상 전진한다. 같은 화면 방향과 TAXI의 정상 표기가 이 작품의 조건이다.'));
}
{
 const s=decision(night,{Title:'K 다음은?',Subtitle:'그대로 쓸까, 좌우로 뒤집을까?'});
 salt(s,'선택의 기준이 되는 염전');
 crop(s,M,'터널 후보 M','터널 장면 M. 전조등은 왼쪽을 비추며 앞문에는 TAXI가 보인다.',[642,0,638,358],[404,225,1176]);
 crop(s,R,'터널 후보 R','터널 장면 R. 전조등은 오른쪽을 비추며 앞문에는 TAXI가 보인다.',[642,362,638,358],[0,0,1672]);
 line(s,'위쪽 촬영분','M',[665,18,103,88],41,paper,true);
 line(s,'아래쪽 촬영분','R',[665,380,103,88],41,paper,true);
 notes(s,[
 '00:25–00:48  ·  23초 중 선택 시간 9초',
 '두 후보를 같은 시간만큼 짚는다. “터널에서 찍은 같은 택시예요. 위가 M, 아래가 R입니다. 한 장면을 통째로 써야 하고, 바꿀 수 있는 건 좌우뿐입니다. 어느 쪽을 어떻게 이을지 골라 보세요.”',
 '00:39부터 9초간 손을 내리고 말없이 기다린다. 후보를 가리키거나 정답을 말하지 않는다. 00:48에 넘긴다.',
 ],source('K.png와 M.png 부분 확대, R.png 전경.','셋은 같은 차의 별도 촬영분이다. 터널 장면은 M 또는 R 전체를 그대로 쓰거나 좌우 반전한다. 다른 보정이나 중간 장면은 허용되지 않는다.'));
}
{
 const s=pair(night,{Title:'K는 오른쪽으로',Subtitle:'M은 왼쪽으로'});
 salt(s,'전조등 비교용 염전');
 crop(s,M,'터널의 전조등','M의 앞문 글자는 똑바로 보이지만 전조등은 K와 반대로 왼쪽을 비춘다.',[642,0,638,720],[589,150,660]);
 notes(s,[
 '00:48–01:00  ·  12초',
 '“M을 그대로 잇는다고 해 보죠. 앞문 글씨는 둘 다 잘 읽혀요. 그런데 전조등을 보세요.”',
 '화면 가운데서 두 차의 앞머리를 차례로 짚는다. “K는 오른쪽, M은 왼쪽. 택시가 돌아선 것 같죠?”',
 '01:00에 손을 M의 앞문으로 옮기며 넘긴다.',
 ],source('K.png와 M.png 앞부분 확대.','이 구간에서 택시는 방향을 바꾸지 않는다. 두 장면의 전조등 위치로 화면 속 방향을 비교했다.'));
}
{
 const s=closeup(night,{Title:'M을 좌우로 뒤집으면'});
 statement(s,64,'차는 오른쪽으로','글자는 거꾸로');
 crop(s,M,'M의 앞문 글자','반전 전 M의 앞문 확대. TAXI의 T가 왼쪽에 있고 I가 오른쪽에 있다.',[642,0,638,720],[930,356,348]);
 line(s,'확대 자료의 상태','반전 전의 M',[696,630,528,65],22,paper,true,'right');
 notes(s,[
 '01:00–01:12  ·  12초',
 '“그럼 M을 뒤집으면요? 차는 오른쪽을 향합니다.”',
 '지금 보이는 것은 반전 전 원본이다. I를 짚은 손을 T 쪽으로 옮긴다. “그런데 맨 끝 글자 아이가 맨 앞으로 오겠죠. 앞문 글씨까지 거울처럼 뒤집히니까요.”',
 '01:12에 손을 내리고 바로 넘긴다.',
 ],source('M.png 원본 앞문 확대.','반전은 터널 화면 전체에 적용한다. 글자만 따로 고칠 수 없으므로 M을 반전해도 두 조건이 동시에 맞지 않는다.'));
}
{
 const end=layout('터널로 이어지는 컷',{
 Title:[box(48,26,820,117),style(45,paper,{bold:true,wrap:'none'})],
 });
 const s=end(night,{Title:'K 다음엔 R 그대로'});
 crop(s,R,'최종 선택인 터널 R','R 원본. 빨간 택시의 전조등이 터널 오른쪽을 비춘다. 앞문의 TAXI도 똑바로 읽힌다.',[0,0,1280,720],[0,0,1672]);
 notes(s,[
 '01:12–01:30  ·  18초',
 '“그래서 이 영화에선 염전 K 다음에 터널 R을 그대로 잇습니다.”',
 '오른쪽 전조등과 앞문을 차례로 짚는다. “전조등은 여전히 오른쪽, 앞문의 글자도 똑바로 읽히죠. R을 뒤집으면 둘 다 어긋나요.”',
 '손을 내린다. “해는 사라져도 택시는 계속 달립니다.” 01:28부터 2초간 화면을 그대로 두고 01:30에 상영을 마친다.',
 ],source('R.png 전체.','이 작품의 두 조건에 맞춰 K와 R을 반전 없이 전 장면 그대로 잇는다. 방향을 유지해야 한다는 조건은 이 구간에 한정한다.'));
}
await save(6,{shareMedia:true});
