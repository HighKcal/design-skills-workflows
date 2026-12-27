// Two ways through the same eight frames. All crops are PowerPoint picture settings.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {box,photographicDeck} from './photographs.mjs';
const [folder,cut='out',variation='gate']=process.argv.slice(2);
assert(['in','out'].includes(cut) && ['gate','edge','press','hair'].includes(variation));
const inverse=cut==='out', serif=variation!=='press';
const family=variation==='hair'?'Noto Serif CJK KR Light':serif?'Noto Serif CJK KR':'Noto Sans CJK KR Black';
const {photo,layout,notes,text,style,save}=await photographicDeck(family,folder);
const black='#0F0D0B',red='#F33D0F',paper='#FFFAEC';
const angles=['DP704228','DP704227'], originals=[];
for(const id of angles) originals.push({w:4000,h:3000,blob:await fs.readFile('examples/lacquer/'+id+'.jpg')});
const credit='The Metropolitan Museum of Art, Footed Bowl, Japan, late 16th to early 17th century, Negoro ware, 2015.500.2.12. Gift of Florence and Herbert Irving, 2015. Public domain, CC0. https://www.metmuseum.org/art/collection/search/40302';
const wear='네고로 칠기의 일반적인 기법과 쓰면서 드러나는 바탕색을 설명한다. 특정 흔적의 원인이나 사용 연도를 사진만으로 확정하지 않는다. Cleveland Museum of Art, Tray, 1973.16. https://www.clevelandart.org/art/1973.16';
const whole=[0,0,1280,720], full=layout('전면',{});
const copy=(s,name,value,frame,size,color,alignment='center',opts={})=>text(s,name,value,box(...frame),style(size,color,
  {alignment,verticalAlignment:'middle',wrap:'none',...opts}));
const inner='안쪽의 주홍빛 옻칠에 어두운 자국과 잔선이 있다.';
const outer='그릇 옆면이 밝은 주홍빛을 띠고 입술처럼 얇은 가장자리가 가로로 뻗는다.';
const opening='검은 바탕 위에 붉은 옻을 올리는 순서를 이야기한다. 사진은 모두 같은 완성품을 다른 각도와 배율로 본 것이다. 안팎의 흔적 자체가 층의 순서를 증명하지는 않는다.';
const looking='겉빛에서 시작해 그릇의 안쪽과 밑칠을 찾아가는 순서다. 가장자리와 표면이 다른 연도에 찍힌 것으로 소개하지 않는다.';
const timeline=[
  [8,"“그릇 하나가 검정에서 시작합니다.” [3초 가운데를 본다]","[2초 여백을 둔다] “마지막에 찾은 검정, 맨 먼저 칠한 색이죠.”"],
  [10,"“검은 옻을 먼저 칠합니다. 다 만든 뒤에도 보일까요?” [2초 기다린다]","“안팎 모두 붉은 옻 밑에 검은 옻을 칠했어요.” [3초 가운데의 짙은 점을 본다]"],
  [11,"[2초 안쪽의 점을 짚는다] “처음엔 가려져요. 오래 쓰면 붉은 칠이 닳아 밑칠이 보이죠.”","[3초 말없이 바닥의 짙은 점을 짚는다] “옻칠이 닳으면 무슨 색이 보이나요?” [2초 기다린다]"],
  [12,"“여기가 방금 본 곳이에요.” [3초 그릇 안을 짚는다] “일본에서 만든 네고로 칠기입니다.”","“굽을 그대로 두고 조금 위에서 내려다보죠.” [2초 그릇 안을 본다] “바닥을 잘 봐 주세요.”"],
  [13,"“굽을 보면서 눈높이를 낮춰 보세요.” [3초 굽을 짚는다] “지름은 사십 센티미터예요.”","“일본의 네고로 그릇입니다. 지름이 사십 센티미터예요.” [2초 기다린다] “아래쪽 굽을 보세요.”"],
  [9,"“겉에서도 검은 자국을 찾아볼까요?” [4초 겉면의 작은 점을 짚는다]","“위쪽의 가느다란 선을 따라가 보세요.” [4초 선을 눈으로 좇는다]"],
  [9,"“안팎 모두 검정 위에 붉은 옻을 올립니다.” [3초 가운데를 본다]","“만들 때 붉은 옻을 여러 번 올렸어요.” [3초 사진에 비친 빛을 본다]"],
  [8,"[2초 단어를 먼저 보인다] “맨 끝에 칠한 색이 먼저 보이죠.”","“제일 먼저 마주치는 색입니다.” [3초 가운데를 본다]"]
];
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
let elapsed=0;
const script=[];
function frame(n){
  const side=Number(n>=4),j=side?7-n:n,bg=side?red:black,ink=side?black:paper;
  const s=full(bg);
  const detail=side?outer:inner;
  const show=(rect,region,alt=detail)=>photo(s,originals[side],angles[side]+' '+n,alt,box(...rect),region);
  const word=side?'주홍':'검정', layer=side?'덧칠':'밑칠';
  const area=side?[970,1110,1620]:[1260,1176,1480];
  if(j<2){
    if(variation==='edge'){
      // The black base comes up from below. The vermilion coat comes down from above.
      const h=j?401:58, top=side?720-h:0;
      const scale=area[2]/1280;
      show([0,top,1280,h],[area[0],area[1]+top*scale,area[2]]);
      const start=side?0:h;
      for(const [i,t]of Array.from(j?layer:word).entries()){
        const offset=j?329:211;
        copy(s,'제호 '+i,t,[offset+i*(640-offset),start,640-offset,720-h-(j?10:27)],j?141:302,ink);
      }
    }else{
      const width=j?491:52;
      const left=(1280-width)/2;
      const scale=area[2]/1280;
      show([left,0,width,720],[area[0]+scale*left,area[1],width*scale]);
      const letters=Array.from(j?layer:word);
      for(let i=0;i<2;i++)copy(s,'제호 '+i,letters[i],[i?1280-left:0,j?403:0,left,j?268:709],j?151:358,ink);
    }
  }else if(j===2){
    show(whole,area);
  }else{
    if(side){
      show(whole,[0,215,4000],'낮은 굽이 달린 주홍빛 그릇을 옆에서 본 모습.');
      copy(s,'밖','밖',[490,1,300,220],127,paper);
    }else{
      show(whole,[0,469,4000],'비스듬히 위에서 내려다본 같은 그릇. 타원형 가장자리 안으로 어둡게 빛나는 바닥이 보인다.');
      copy(s,'안','안',[490,232,300,220],127,paper);
    }
  }
  const [dur,a,b]=timeline[n],cue='['+clock(elapsed)+'~'+clock(elapsed+dur)+'] '+(inverse?b:a);
  const src=[credit,'https://images.metmuseum.org/CRDImages/as/original/'+angles[side]+'.jpg',wear];
  if(!elapsed)src.push(inverse?looking:opening);
  notes(s,[cue],src);script.push(cue);
  elapsed+=dur;
}
for(let i=0;i<8;i++)frame(inverse?7-i:i);
assert.equal(elapsed,80);
await fs.writeFile(folder+'/recital.txt',script.join('\n'));
await save(8);
