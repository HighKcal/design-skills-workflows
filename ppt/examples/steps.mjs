import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {box, photographicDeck} from './photographs.mjs';
const [folder,version='step']=process.argv.slice(2);
assert(['step','dot','dot-cover','echo','echo-cut'].includes(version));
assert(/^\.work\/[a-z0-9-]+$/.test(folder));
const font='Noto Serif CJK KR';
const {layout,photo,notes,style,save}=await photographicDeck(font,folder);
const files=[];
for(const [id,w] of [[2,3124],[3,3142],[4,3150],[5,3137],[6,2866]]){
  if(version==='dot-cover' && id!==3) continue;
  if(version==='echo-cut' && ![4,5].includes(id)) continue;
  files[id]={w,h:4096,blob:await fs.readFile('examples/steps/'+(45725+id)+'.jpg')};
}
if(version!=='dot-cover')files[7]={w:1900,h:1300,blob:await fs.readFile('examples/steps/heels.jpg')};
const red='#AB0D38',ink='#301720',paper='#FFF4DC';
const full=[0,0,1280,720];
const t=(size,c,align='center',bold=true)=>style(size,c,{alignment:align,bold,wrap:'none',verticalAlignment:'middle'});
const role=(pos,pt,c,a='center',b=true,r=0,kind='title')=>[{...box(...pos),rotation:r},t(pt,c,a,b),kind];
const blank=layout('판화 전체',{});
let seq=0;
const name=['','','세 색','카민만','네 색','검정만','완성','구두'];
const picture=(s,i,rect,crop,alt=name[i],shape='rect')=>photo(s,files[i],name[i]+' '+(++seq),alt,box(...rect),crop,shape);
// Centre of both knots and their separation on each sheet, in source pixels.
const marks={3:[1092,3547,75],4:[1113,3527,76],5:[1107,3512,73],6:[1007,3145,64],7:[980,719,176]};
function toes(i,width,cy){
 const [x,y,dx]=marks[i];const w=width*dx/75;
 return [x-w/2,y-w*cy/1280,w];
}
const face={2:[904,2624,330],3:[909,2635,332],4:[917,2616,332]};
const arm={2:[1320,3178,404],3:[1325,3190,406],4:[1339,3174,407]};

const print = 'Charles-Melchior Descourtis, 1785년 〈마을 결혼식〉. Nicolas Antoine Taunay의 그림을 바탕으로 제작. National Gallery of Art, Washington, Rosenwald Collection. CC0.';
const plates = '색의 순서와 이름은 워싱턴 국립미술관 전시 목록 5~6쪽을 따른다. https://www.nga.gov/sites/default/files/2026-12/tinker_tinker_checklist.pdf#page=5';
const keyplate = '마지막 검정에 더한 선과 명암은 Rijksmuseum Bulletin 404쪽의 설명을 따른다. https://bulletin.rijksmuseum.nl/article/download/9771/10268/16090#page=13';
const accession=i=>i===7?'완성본 1958.8.86의 구두 부분. https://www.nga.gov/artworks/45731-noce-de-village-village-wedding 및 https://api.nga.gov/iiif/5545d271-4605-4270-9055-25cd4c6c2faf/2150,8470,1900,1300/full/0/default.jpg':name[i]+' 인쇄물, 1958.8.8'+i+'. https://www.nga.gov/artworks/'+(45725+i)+'-noce-de-village-village-wedding';
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
let elapsed=0;
const guide=(slide,seconds,keys,lines,extra=[])=>{
  const from=clock(elapsed);
  elapsed+=seconds;
  const timing='['+from+'~'+clock(elapsed)+'] ';
  notes(slide,[timing+lines[0],...lines.slice(1)],[print,...keys.map(accession),...extra]);
};
const echo=version==='echo'||version==='echo-cut';
const answer=version==='step'||echo;
const w=282, ground=482;
const point=640-48000/w;
if(version!=='echo-cut'){
  const lead=answer?'또각':'두',follow=answer?'또각':'점';
  // Each word lands just above its pink mark. These marks are on the original sheet.
  const margin=answer?111:0;
  const side=answer?535:414;
  const size=answer?177:186;
  const rising=layout('발을 한 번씩',{
    Title: role([point-margin-side/2,193,side,316],size,red),
    '두 번째 발':role([1280-point+margin-side/2,70,side,316],size,red,'center',true,0,'body'),
    Subtitle:role([56,592,819,86],22,ink,'left',false,0,'subtitle')
  });
  const s=rising(paper,{Title:lead,'두 번째 발':follow,Subtitle:'1785년 〈마을 결혼식〉'});
  picture(s,3,full,toes(3,w,ground),'옅은 종이에 짙은 분홍 자국 둘. 왼쪽이 조금 아래에 있다.');
  guide(s,13,[3],[
    '“분홍 자국 두 개가 보이나요? 하나씩 짚어 보세요.”',
    '[4초 기다린다. 양손 검지로 하나씩 짚어 보인다. 손을 들기 어려우면 한쪽 점만 눈으로 골라도 좋다.]',
    '“손은 그대로!”'
  ],['한 판을 따로 찍은 자국과 완성본에서 같은 자리를 맞춘다. 서로 다른 종이의 사진이다.',plates]);
}
if(version==='dot-cover'){
  await save(1);
} else if(version==='echo-cut'){
  elapsed=93;
  shoes();
  assert.equal(elapsed,107);
  await save(3);
} else {
  await complete();
}

async function complete(){
  {
    const s=blank(paper);
    picture(s,7,full,toes(7,w,ground),'흰 구두 두 짝 앞에 분홍 장식이 하나씩 보인다.');
    guide(s,8,[7],[
      '[먼저 3초 말없이 같은 자리를 보여 준다.]',
      '“구두 앞에 하나씩 있네요!”'
    ]);
  }
  {
    const s=blank(paper);
    picture(s,6,full,[130,2084,2600],'잔치 풍경. 왼쪽에 흰옷을 입은 사람이 있고 앞에는 두 아이와 개가 있다.');
    guide(s,14,[6],[
      '“누구 구두였을까요?” [5초 기다린다.]',
      '“흰 치마를 따라 어깨까지 올라가요.” [손으로 짚어 올라간다.]'
    ]);
  }
  {
    const s=blank(paper);
    for(const [j,k] of [2,4].entries())picture(s,k,[j*640,0,640,720],face[k],
      (j?'네':'세')+' 색을 찍은 판화에서 흰옷을 입은 사람의 얼굴, 어깨와 파란 리본을 같은 크기로 본다.');
    guide(s,23,[2,4],[
      '“왼쪽 종이는 세 색, 오른쪽은 네 색이에요. 오른쪽에 더 찍은 곳을 짚어 보세요.”',
      '[7초 동안 대신 가리키지 않는다. 필요하면 파란 리본을 먼저 찾아보게 한다.]',
      '[아이의 답을 3초 듣는다.] “그 손, 그대로!”'
    ],[plates]);
  }
  {
    const isolate=layout('한 색의 자국',{
      Title:role([31,180,602,240],151,red),
      Subtitle:role([31,420,602,84],28,ink,'center',false,0,'subtitle')
    });
    const s=isolate(paper,{Title:'카민',Subtitle:'네 번째 색만 찍은 종이'});
    const [x,y,width]=face[3];
    picture(s,3,full,[x-width,y,width*2],
      '네 번째 색만 따로 찍은 판화. 앞 장 오른쪽의 어깨에 있던 꽃잎과 볼의 흔적이 보인다.');
    guide(s,16,[3],[
      '“손끝에 뭐가 남았나요?” [5초 기다린다. 아이가 본 곳을 먼저 듣는다. 다른 곳을 짚었다면 꽃잎과 볼로 손을 옮겨 본다.]',
      '“꽃잎과 볼, 처음 본 두 점도 다 카민이에요.”'
    ],[plates]);
  }
  {
    const left=[0,427,853], detail=layout('빨강을 두 번', {
      Title:role([434,43,412,84],45,ink),
      '물음':role([430,117,420,114],55,red,'center',true,0,'body')
    });
    const s=detail(paper,{Title:'카민 없이도','물음':'빨갰나요?'});
    for(const [j,k] of [2,3,4].entries()){
      const [x,y,width]=arm[k];
      picture(s,k,[left[j],0,j===1?426:427,720],[x,y-138,width],
        ['세 색을 찍은 판화. 아이의 소매가 벌써 빨갛다.','카민만 찍은 판화에 같은 소매 모양이 보인다.','네 색을 찍은 판화에서 소매의 빨강이 더 짙어 보인다.'][j]);
    }
    guide(s,19,[2,3,4],[
      '“왼쪽은 세 색만 찍었어요. 아이 소매가 카민 없이도 빨갰나요?”',
      '[5초 기다린다. 왼쪽 소매에서 가운데, 오른쪽으로 손을 옮긴다.]',
      '“가운데 카민을 겹치니 더 짙어졌죠?”'
    ],[plates]);
  }
  const wi=2866*720/4096, side=(1280-wi)/2;
  const stage=layout('마지막 질문',{
    Title:role([0,302,side,151],65,paper),
    '색':role([1280-side,185,side,151],57,paper,'center',true,0,'body')
  });
  shoes();
  {
    const s=stage(red,{Title:'어디에','색':'무슨 색?'});
    picture(s,6,[side,0,wi,720],[0,0,2866],'높은 구름 아래 천막과 사람들이 모인 1785년 〈마을 결혼식〉 전체.');
    guide(s,13,[6],[
      '“우리도 찍어 봐요. 어디에, 무슨 색을 더할까요?”',
      '[6초 동안 한 사람은 자리를 짚고 짝은 색을 말한다. 정한 색으로 판화 체험을 시작한다.]'
    ]);
  }
  assert.equal(elapsed,120);
  await save(10);
}

function shoes(){
  const word=(place,shade)=>role([place===0?0:853,place===0?302:185,427,151],67,shade);
  const four=echo?null:layout('네 색', {
    Title:word(0,red),
    '방향':word(1,red)
  });
  const only=echo?null:layout('검정 한 색', {
    Title:word(0,paper),
    '가름':word(1,paper)
  });
  // The same part of each print stays put as the centre strip opens to the full page.
  const heel=(s,i,alt)=>{
    if(echo)return picture(s,i,full,toes(i,w,ground),alt);
    const [x,y,dx]=marks[i], width=dx*498/75;
    const side=i===6?0:427;
    const visible=1280-side*2;
    picture(s,i,[side,0,visible,720],[x-width*visible/2560,y-width*420/1280,width*visible/1280],alt);
  };
  {
    const s=echo?blank(paper):four(paper,{Title:'네 색','방향':'먼저'});
    heel(s,4,'네 색을 찍은 종이. 구두 앞에 분홍 장식이 보인다.');
    guide(s,4,[4],[
      '“구두에 먼저 네 색을 찍고요.” [한쪽 발로 가볍게 박자를 짚는다.]'
    ],[plates]);
  }
  {
    const s=echo?blank(paper):only(ink,{Title:'검정','가름':'따로'});
    heel(s,5,'검정만 찍은 종이. 구두 굽의 선과 그늘이 보인다.');
    guide(s,5,[5],[
      '“이건 검정만. 맨 끝에 겹치면…” [오른쪽 구두의 굽을 짚고 다음 장에도 손을 둔다.]'
    ],[keyplate]);
  }
  {
    const s=blank(paper);
    const finalImage=echo?7:6;
    heel(s,finalImage,'구두 앞의 분홍 장식과 검정으로 또렷해진 굽. 다시 만난 완성본.');
    guide(s,5,[finalImage],[
      '“또각! 굽도, 분홍 장식도 한 장에!” [반대 발로 박자를 짚고 굽에서 장식으로 손을 옮긴다.]'
    ],[keyplate]);
  }
}
