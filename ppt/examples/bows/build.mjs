import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';

// Extract the two original ESA/Webb JPEGs beside dest before running (see studio.md).
const [dest,cut='slit',edition='show',...extra]=process.argv.slice(2);
assert(dest && ['open','slit'].includes(cut) && ['small','show'].includes(edition) && !extra.length);
const D=await photographicDeck('Diphylleia',dest);
const {layout,photo,text,style,notes}=D;
const black='#060508', milk='#FFF5DA', yellow='#FFD85D', red='#FF736D';
const letter=(n,c=milk,alignment='left')=>style(n,c,{wrap:'none',verticalAlignment:'middle',alignment});
const words=(s,name,line,area,...font)=>text(s,name,line,box(...area),letter(...font));
const large=edition==='show';
const src=async(id,h,dx,dy,hash,credit,title)=>{
  let w=4000;
  const url='https://esawebb.org/images/'+id+'/';
  if(large){
    [id,w,h,hash]=id==='weic2205a' ? ['cliff',14575,8441,'99771479d4d83f439c95792b54069e7fd368f416c021346b1aa85058b3ca4d79']:
      ['jets',14570,8452,'4fd1d8978931666dd8d2e6045a9f9b6bc3e1b5a4f5e1c47a4e2becbc9d585539'];
  }
  const blob=await fs.readFile(path.join(path.dirname(dest),id+'.jpg'));
  assert.equal(createHash('sha256').update(blob).digest('hex'),hash);
  return {w,h,blob,dx,dy,credit,notice:[title+'. '+credit+'. '+url,
    'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · 화면에 맞춰 사진 일부를 확대하거나 잘랐다.']};
};
const a='NASA, ESA, CSA, and STScI';
const gold=await src('weic2205a',2317,0,0,
  '0c36eb0d1d7ccb097652895e9597cc0678a35148ab494697a387f1a55889230f',a,'NIRCam Image of the “Cosmic Cliffs” in Carina');
const rose=await src('carinanebula3',2320,1,2,
  'cb64ad7ceeb34e41b4cb43f0a44bf0efde3541927c79f2845c5d8fbd08a3a887',a+', J. DePasquale (STScI)','Carina Nebula Jets (NIRCam Narrowband Filters)');
const paper='Reiter 외 (2022), MNRAS 517, 5382–5405. https://doi.org/10.1093/mnras/stac2820 ';
const bows=paper+'그림 9, MHO 1643과 MHO 1644. 별 무리 아래 두 밝은 활은 한 흐름의 같은 쪽에 있다. 가까이서 갈라지는 MHO 1644는 별도 흐름이다.';
const map='NASA Science, Cosmic Cliffs, Color Info. https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/ ';
const desc='가스와 먼지의 황갈색 경계가 별이 흩어진 남색 하늘을 향해 산처럼 솟아 있다.';
const north='보랏빛 별이 놓인 봉우리 오른쪽, 살짝 들어간 능선 옆에 별 무리가 있다.';
const ink='밝은 별 무리의 오른쪽 아래에 짧고 긴 두 활이 아래로 휜다.';
const view=layout('사진',{});
function credit(s,file,long=false){
  words(s,'사진 저작자',file.credit,long?[24,675,1232,35]:[24,675,479,35],13);
}
// Place the gap between the bows at (796,360). The base of the two image crops differs slightly.
// These are display anchors in two composites, never astrometric measurements.
function take(s,file,label,alt,frame,scale){
  const [x,y,w]=frame;
  return photo(s,file,label,alt,box(...frame),[
    (2487+file.dx+(x-796)/scale)*file.w/4000,(1156+file.dy+(y-360)/scale)*file.w/4000,w/scale*file.w/4000]);
}
const stage=[0,0,1280,720], tall=[564,0,464,720];
const screen=(s,f,label,alt,frame,k)=>{
  take(s,f,label,alt,frame,k);
  credit(s,f,frame[0]===0);
};
{
  const s=layout('첫 장',{Title:[box(74,133,778,177),letter(90,milk,'center')]})(black,{Title:'별이 쓴 두 획'});
  photo(s,gold,'우주 절벽',desc+' 봉우리 옆에 두 별이 길게 빛을 뻗는다.',box(...stage),[0,4,2100].map(v=>v*gold.w/4000));
  words(s,'사진 저작자',gold.credit,[24,11,530,35],13);
  notes(s,['[0:00~0:12] [4초 기다린다.]',
    '“오늘 찾을 글씨는 별이 썼어요. 딱 두 획입니다.”'],gold.notice);
}
const slit=cut==='slit';
const mid=slit?[564,0,464,720]:[0,0,1280,674];
{
  const s=view(black,{});
  screen(s,gold,'첫 단서',north,stage,.321);
  notes(s,['[0:12~0:32]',
    '“제임스 웹 우주망원경이 찍은 우주 절벽이에요. 산처럼 보이는 건 가스와 먼지입니다.”',
    '[가운데보다 조금 오른쪽, 두 봉우리 사이의 별 무리를 손끝으로 짚는다.]',
    '“여기 옹기종기 모인 별들을 보세요.” [3초 기다린다.]'],gold.notice);
}
{
  const s=view(black,{});
  screen(s,gold,'별 무리','별 무리가 커지면서 그 아래 보라색 별과 흐릿한 노란 자국이 보인다.',mid,.95);
  notes(s,['[0:32~0:45] [밝은 별 무리에서 약간 오른쪽 아래로 손을 옮긴다.]',
    '“별 무리에서 오른쪽 아래를 볼까요? 노란 자국이 보이나요?” [4초 기다린다.]'],[...gold.notice,bows]);
}
for(const [file,tone,name] of [[gold,yellow,'노랑'],[rose,red,'빨강']]){
  const first=file===gold;
  const s=layout(name,{Title:[box(47,226,495,202),letter(100,tone)],
    Subtitle:[box(55,413,476,65),letter(25)]})(black,{Title:'4.7 µm',Subtitle:first?'이 빛에 입힌 색':'같은 빛에 입힌 색'});
  words(s,'배정한 색',name[0]+'\n'+name[1],[1044,224,204,259],67,tone,'center');
  screen(s,file,name+'의 두 획',ink+' 두 무늬는 '+name+'으로 표시한 파장의 빛을 담고 있다.',tall,2.02);
  notes(s,first?[
    '[0:45~1:07]',
    '“웹은 눈에 안 보이는 적외선을 봅니다. 이 사진에서는 파장이 사 점 칠 마이크로미터인 빛에 노란색을 입혔어요.”',
    '[아래쪽의 밝은 활 끝을 짚는다.] “바로 이 자리를 봐 주세요.” [2초 기다린다.]'
  ]:[
    '[1:07~1:26] [손끝을 그대로 둔다.]',
    '“같은 관측에서 세 가지 빛을 골라 다시 만든 사진이에요. 같은 파장의 빛에 이번엔 빨강을 입혔어요.”',
    '[손을 내린다.] “두 획이 보이죠?” [3초 기다린다.]'
  ],[...file.notice,map+'처음에는 F470N에 노랑을 배정했다.',
    'https://esawebb.org/images/carinanebula3/ 두 번째는 F470N을 빨강으로, F444W를 초록으로, F187N을 파랑으로 표시했다. 두 시점을 비교하는 사진이 아니다.',bows]);
}
{
  const s=layout('활',{Title:[box(49,197,495,110),letter(55)],Subtitle:[box(49,325,492,120),letter(34)]})(black,
    {Title:'두 활을 만든',Subtitle:'흐름은 몇 줄기일까요?'});
  screen(s,rose,'두 개의 활',ink,tall,2.02);
  words(s,'안쪽','안쪽 활',[1053,264,193,75],26,red);
  words(s,'바깥쪽','바깥 활',[1053,363,193,75],26,red);
  notes(s,['[1:26~1:50] [안쪽 활과 바깥 활을 차례로 가리킨다.]',
    '“갓 태어나는 별은 가스를 뿜어냅니다. 가스가 주변 물질에 부딪히면 이렇게 활 모양의 충격파가 생겨요.”',
    '“이 두 활을 만든 가스의 흐름은 몇 줄기일까요?” [5초 기다린다.]'],[...rose.notice,bows]);
}
{
  const s=layout('사이',{Title:[box(50,206,486,112),letter(48)],Subtitle:[box(50,320,479,123),letter(30)]})(black,
    {Title:'두 활 사이에도',Subtitle:'희미한 수소의 빛이\n이어집니다'});
  screen(s,rose,'두 활 사이','안쪽 활 아래에서 바깥 활을 향해 엷은 붉은빛이 이어진다.',tall,4.2);
  words(s,'가까운 쪽','안쪽 활',[1053,210,192,75],26,red);
  words(s,'먼 쪽','바깥 활',[1053,419,192,75],26,red);
  notes(s,['[1:50~2:05] [두 활 끝을 차례로 짚고 그 사이 엷은 빛 바로 옆에서 멈춘다.]',
    '“두 활이 나란히 휘었죠. 그 사이에서도 수소 분자가 희미하게 빛나요.” [손이나 포인터를 치우고 4초 기다린다.]'],
    [...rose.notice,bows,paper+'MHO 1643. 안쪽 활 너머의 퍼진 빛은 바깥 활이 파낸 빈 공간을 시사한다. 합성 사진의 붉은색만으로 광원을 판별하지 않는다.']);
}
{
  const s=layout('물결',{Title:[box(34,197,506,253),letter(113,red)]})(black,{Title:'한 줄기'});
  screen(s,rose,'활이 있는 쪽','밝은 두 활 위로 별 무리가 보이고, 두 활은 모두 같은 쪽으로 휜다.',[564,0,716,720],1.29);
  notes(s,['[2:05~2:24] [두 활에서 거꾸로 위의 별 무리까지 한 번에 짚어 올라간다.]',
    '“두 활을 거슬러 가면 저 별 무리 쪽으로 이어져요. 이 경우 연구진은 두 활이 한 흐름의 같은 쪽에 생겼다고 봤어요.”',
    '[2초 기다린다.]'],[...rose.notice,bows]);
}
{
  const s=layout('발견',{Title:[box(39,100,483,333),letter(220,red)],Subtitle:[box(55,431,467,86),letter(26)]})(black,
    {Title:'24',Subtitle:'새로 찾은 가스의 흐름'});
  screen(s,rose,'붉은 능선','별 무리를 지나 멀리 물러서자 붉은빛이 감도는 구름과 그 위의 별들이 보인다.',[564,0,716,720],.45);
  notes(s,['[2:24~2:44]',
    '“수소 분자의 빛을 따라 이 일대에서 새로 찾은 흐름은 스물네 줄기예요. 방금 본 게 그중 하나죠.”',
    '[손을 내린다.] “물러나 볼까요?” [2초 기다린다.]'],[...rose.notice,paper+'초록 및 표 2. 분자수소 방출을 바탕으로 새로 찾은 유출의 수이며 개별 별의 수로 바꿔 말할 수 없다.']);
}
{
  const s=view(black,{});
  screen(s,gold,'다시 우주 절벽',desc+' '+north+' 그 별 무리 아래에 두 활이 작게 남는다.',stage,.321);
  notes(s,['[2:44~3:00]',
    '“처음 본 사진입니다. 별이 쓴 두 획, 어디에 있었죠?” [6초 기다린다.]',
    '[관객이 짚고 나면 별 무리에서 오른쪽 아래로 손을 옮겨 두 노란 활을 짚는다.] “여기 있네요.” [2초 기다린다.]'],[...gold.notice,bows]);
}
await D.save(10,{shareMedia:true});
