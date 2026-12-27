// A book sequence. Step back, then cut close as black becomes blue.
import { box, exhibition } from './frames.mjs';
const { layout, style, text, photo, save, photos, cue, study } = await exhibition('Noto Serif CJK KR');
const paper='#F7F4EB', ink='#11110F', blue='#103FBF';

let plateNumber=0;
function print(slide, frame, pos, alt, x=0.5, y=0.5, span=1) {
  const original = photos[frame];
  const {id, w, h} = original;
  const width = Math.min(w, h * pos.width / pos.height) * span;
  const height = width * pos.height / pos.width;
  photo(slide, original, id + ' · ' + (++plateNumber), alt, pos, [w*x-width/2,h*y-height/2,width]);
}
function type(pt,color=ink,bold=false,alignment='left',extra={}) {
  return style(pt,color,{bold,alignment,verticalAlignment:'middle',wrap:'none',...extra});
}
function caption(s,name,value,pos,pt=15,color=ink,bold=false,alignment='left',extra={}){
  return text(s,name,value,pos,type(pt,color,bold,alignment,extra));
}
function plate(name,title,pos,pt,color=ink,bold=false,alignment='left',extra={}){
  if(title.endsWith('.')) throw Error('Unwanted full stop in title');
  const template=layout(name,{Title:[pos,type(pt,color,bold,alignment,extra),'title']});
  return template(paper,{Title:title});
}
{
  // Cover and first print deliberately show different enlargements of the same exposure.
  const s=plate('전시 포스터','지구가 뜨던 날',box(12,460,1256,235),144,ink,true,'center');
  caption(s,'전시','윌리엄 앤더스 사진전',box(43,13,354,44),15.5,ink,true);
  caption(s,'탐사선','APOLLO 8',box(460,13,360,44),15,ink,true,'center');
  caption(s,'촬영일','1968. 12. 24.',box(895,13,343,44),15.5,ink,false,'right',{italic:true});
  print(s,0,box(44,74,1192,379),'달의 지평선 위로 막 모습을 드러낸 지구의 흑백 확대 사진.',0.548,0.487,0.62);
  cue(s,[
    '0~12초. 첫 2초는 말없이 사진을 보여 주세요.',
    '오늘 밤 이곳에 오시면서 달을 보셨나요? 잠시 달에서 우리 쪽을 바라보겠습니다.',
  ],0);
}
{
  const s=plate('흑백 인화','흑백',box(35,195,508,280),178,ink,true);
  caption(s,'프레임 번호','AS08-13-2329',box(48,32,390,50),17,ink,true);
  caption(s,'촬영 순서','첫 번째 사진',box(47,626,430,56),21);
  print(s,0,box(580,40,652,640),'첫 흑백 사진. 지구의 아래쪽이 달 표면에 살짝 가려져 있다.');
  cue(s,[
    '12~28초. 지구 아래의 달 표면을 가리킵니다.',
    '1968년 12월 24일, 아폴로 8호가 달을 돌고 있었습니다. 윌리엄 앤더스가 첫 장을 찍었을 때는 아직 지구의 아랫부분이 달에 가려져 있었죠.',
  ],0);
}
{
  // A close view lets the audience memorize the spiral cloud before the comparison.
  const s=plate('첫 컬러 인화','파랑',box(783,216,489,278),174,blue,true);
  print(s,2,box(0,0,739,720),'첫 컬러 사진 속 지구를 확대한 모습. 검은 하늘에 푸른 바다와 흰 구름이 보인다.',0.568,0.514,0.274);
  caption(s,'프레임 번호','AS08-14-2383',box(794,32,430,50),17,blue,true);
  caption(s,'촬영 순서','약 1분 뒤, 첫 컬러 사진',box(793,626,460,56),21,blue);
  cue(s,[
    '28~44초. 색이 드러난 뒤 잠시 기다립니다.',
    '약 1분 뒤, 앤더스가 컬러 필름에 담은 지구입니다. 지구 왼쪽에 소용돌이처럼 말려 들어간 흰 구름이 보이시나요? 잠시 그 모양을 기억해 주세요.',
  ],2);
}
{
  // Printed and scanned versions share an angular scale, each with its own crop.
  let s;
  if (study) {
    s=plate('두 인화의 방향','90°',box(535,214,210,133),84,blue,true,'center');
    print(s,1,box(44,45,491,552),'AS08-14-2383 필름 스캔. 오른쪽에 달이 있다.',0.615,0.442,0.617);
    print(s,2,box(745,45,491,552),'같은 AS08-14-2383의 편집본. 달이 아래에 놓인다.',0.570,0.644,0.676);
    caption(s,'같은 원본','같은 사진',box(535,348,210,63),28,blue,true,'center');
    caption(s,'원본 표기','AS08-14-2383',box(44,618,231,50),16,ink,true);
    caption(s,'편집본 표기','AS08-14-2383',box(745,618,231,50),16,ink,true);
    caption(s,'왼쪽 인화','필름 스캔',box(288,618,247,50),17,ink,false,'right');
    caption(s,'오른쪽 인화','편집본',box(989,618,247,50),17,ink,false,'right');
  } else {
    s=plate('두 인화의 방향','90°',box(512,550,256,147),80,blue,true,'center');
    print(s,1,box(44,42,596,488),'사진 2383의 필름 스캔. 달이 오른쪽에 서 있다.',0.5,0.51,0.756);
    print(s,2,box(640,42,596,488),'같은 사진 2383의 편집본. 달이 아래에 놓인다.',0.568,0.592,0.79);
    caption(s,'원본 표기','AS08-14-2383',box(44,569,380,52),17,ink,true);
    caption(s,'편집본 표기','AS08-14-2383',box(851,569,385,52),17,ink,true,'right');
    caption(s,'왼쪽 인화','필름 스캔',box(44,625,380,53),21,ink);
    caption(s,'오른쪽 인화','같은 사진의 편집본',box(803,625,433,53),21,ink,false,'right');
  }
  cue(s,[
    '44~70초. 오른쪽 사진의 구름을 짚은 뒤, 왼쪽 사진에서 같은 구름을 찾도록 3초 정도 기다립니다.',
    '왼쪽에서도 같은 구름을 찾아보세요. 시계 방향으로 90도 돌리면 오른쪽에 서 있던 달이 발아래로 옵니다. 구름도 따라 돌지요. 두 공개본의 색조는 다르지만 사진 아래 번호는 어때요? 둘 다 2383입니다. 앤더스가 셔터를 누른 건 한 번이었죠.',
  ],1,2);
}
{
  // A deliberate overlay in empty sky closes the sequence without a paper border.
  const s=layout('밤하늘',{})(paper,{});
  print(s,3,box(0,0,1280,720),'두 번째 컬러 사진. 지구와 달의 지평선 사이에 넓은 검은 공간이 생겼다.',0.50,0.658,1);
  caption(s,'Title','우리는 저기에 산다',box(50,339,1180,130),40,paper,false,'center');
  caption(s,'프레임 번호','AS08-14-2384',box(45,30,330,48),16,paper,true);
  caption(s,'촬영 순서','약 30초 뒤, 두 번째 컬러 사진',box(840,30,395,48),16,paper,false,'right');
  cue(s,[
    '70~90초. 지구와 달 사이의 검은 하늘에 시선을 두고, 끝 문장 뒤 4초간 멈춥니다.',
    '약 30초 뒤, 앤더스가 한 번 더 셔터를 누릅니다. 지구와 달 사이가 벌써 이만큼 벌어졌습니다. 이 전시장도, 오늘 밤 우리가 돌아갈 집도 모두 저 안에 있습니다.',
  ],3);
}
await save(5);
