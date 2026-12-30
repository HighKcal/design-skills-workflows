import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Black Han Sans',dest);
const scene=D.layout('무대',{});
const image=async name=>{
  const blob=await fs.readFile(path.join(brief,name+'.png'));
  return {blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
};
const stage=()=>scene('#102669',{});
const full=box(0,0,1280,720);
const hold=[0,106,1536];
const tip=await image('tip');
const open=await image('open');
const rest=await image('rest');
const feed=await image('feed');
const caught=await image('catch');
const navy='#0B2569';
const credit=(slide,key,cue)=>D.notes(slide,[cue],[
  '의뢰인 제공 '+key+'.png · OpenAI ImageGen으로 만든 나무 새 표 집게 쫑긋의 콘셉트 이미지.'
]);

{
  const slide=stage();
  D.photo(slide,rest,'무대에 고개를 내민 새','노란 바탕 오른편에서 푸른 나무 새의 동그란 눈과 다문 주황 부리가 보인다.',full,[0,201,820]);
  D.text(slide,'첫인사','공연이\n끝나면',box(60,28,734,462),D.style(146,navy));
  credit(slide,'rest','[0:00~0:06] “오늘 본 연극, 표는 어디에 둘까요?” [관객을 보고 넘긴다.]');
}
{
  const slide=stage();
  D.photo(slide,tip,'꼬리에 닿은 손끝','오른쪽 위에서 내려온 손끝이 치켜든 꼬리 끝에 닿았다. 왼쪽 주황 부리는 꼭 닫혀 있다.',full,hold);
  credit(slide,'tip','[0:06~0:16] “이 친구에게 표를 어떻게 맡길까요?” [4초 대답을 기다린다.] [넘긴다.]');
}
{
  const slide=stage();
  D.photo(slide,open,'부리가 활짝','오른쪽 손가락이 꼬리를 수평으로 꾹 내리자 금빛 축 왼편의 위쪽 부리가 들린다.',full,hold);
  credit(slide,'open','[0:16~0:22] “꼬리를 꾹 누르면 부리가 벌어져요.” [손으로 흉내 내고 넘긴다.]');
}
{
  const slide=stage();
  D.photo(slide,feed,'두 손 사이의 새','한 손으로 꼬리를 누른 채, 다른 손으로 분홍 표 한 장의 끝을 아래쪽 부리에 살짝 얹는다.',full,hold);
  credit(slide,'feed','[0:22~0:29] “그대로 누르고, 다른 손으로 표 끝을 얹어요.” [넘긴다.]');
}
{
  const slide=stage();
  D.photo(slide,caught,'앙','맞물린 주황 부리 사이에 분홍 표의 절취선이 보인다. 표 아래쪽은 공중에 대롱대롱 매달렸다.',full,[68,281,973]);
  credit(slide,'catch','[0:29~0:36] “꼬리를 놓으면, 앙! 표를 물었어요.” [잠시 보여 주고 넘긴다.]');
}
{
  const slide=stage();
  D.photo(slide,caught,'표를 맡은 쫑긋','작은 새가 표를 물고 홀로 앉아 있다. 꼬리는 처음처럼 위로 올라갔다.',full,[0,16,1536]);
  D.text(slide,'새 이름','쫑긋',box(60,28,582,251),D.style(173,navy));
  D.text(slide,'마지막 인사','오늘의 표를 부탁해',box(72,284,462,86),D.style(36,navy));
  credit(slide,'catch','[0:36~0:45] “쫑긋, 오늘의 표를 부탁해. 꺼낼 땐 꼬리를 다시 꾹!” [인사한다.]');
}
await D.save(6);

