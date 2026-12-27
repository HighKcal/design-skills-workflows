// In a live cut, move the photo number with the horizon, keeping Earth still.
import { box, exhibition } from './frames.mjs';
// Control for a visual comparison. Both copies show the same 2383 scans.
const fixed = process.argv.length === 4 && process.argv[3] === '--fixed';
if (fixed) process.argv.pop();
const { layout, style, text, photo, save, photos, cue, study } = await exhibition('Noto Sans CJK KR Black');
const [mono, scan, edit, last] = [0, 1, 2, 3];
const captions = [
  '달의 윗선이 지구 아래를 살짝 가린다. 지구가 처음 보일 때 찍은 흑백 사진.',
  '사진 2383의 스캔본. 세로로 선 달의 표면과 나란히 사진 번호가 서 있다.',
  '사진 2383의 편집본. 달도 사진 번호도 누워서 지구 밑에 놓인다.',
  '두 번째 컬러 사진. 떠오른 지구와 달의 지평선 사이에 검은 하늘이 더 넓어졌다.',
];
const ink = '#000000', red = '#FF4517', black = '#000000';
const glyph = (size,color=ink,align='left',extra={}) => style(size,color,{
  wrap:'none',alignment:align,verticalAlignment:'middle',...extra});
function type(s,name,str,rect,size,color=ink,align='left',rot=0,extra={}){
  if (['Title','Subtitle'].includes(name)) assert(!/[.。]$/.test(str));
  const placement = {...box(...rect),rotation:rot};
  return text(s,name,str,placement,glyph(size,color,align,extra));
}

// Coordinates specify Earth's intended center on the slide.
function expose(s,k,rect,scale,at,circle=false) {
  const {id,x,y}=photos[k];
  const [left,top,width]=rect;
  const px=x-(at[0]-left)/scale, py=y-(at[1]-top)/scale;
  const alt=circle ? '표지 숫자 90의 도 기호가 놓일 자리에 푸른 지구가 있다.' : captions[k];
  photo(s,photos[k],circle ? '표지의 지구' : id,alt,box(...rect),
    [px,py,width/scale],circle ? 'ellipse' : 'rect');
}
const voice=(s,k,lines)=>cue(s,lines,k);
const cover=layout('밤의 사진전',{
  Title:[box(901,352,362,252),glyph(84,ink,'left',{lineSpacing:0.82})]
});
const dark=layout('시차',{
  Title:[box(35,study ? 5 : 64,610,132),glyph(84,red)]
});
const hinge=layout('같은 필름의 두 방향',{
  Title:[box(36,21,502,72),glyph(25)]
});
{
  const s=cover(red,{Title:'지구가\n뜨던 날'});
  // The Earth takes the place of a degree sign on the exhibition poster.
  type(s,'전시 각도','90',[0,0,890,680],544,ink,'center');
  expose(s,last,[901,40,282,282],0.52,[1042,181],true);
  type(s,'전시명','아폴로 8호 사진전',[904,605,360,54],19);
  voice(s,last,[
    '0–12초. 어두워지면 우리도 모르게 달을 찾게 되죠. 오늘 밤은 잠시 달 쪽에서 이곳을 바라보겠습니다.',
    '숫자 오른쪽 작은 지구에 눈길이 닿을 때까지 기다린다.'
  ]);
}
{
  const s=dark(black,{Title:'2329'});
  expose(s,mono,[0,0,1280,720],0.81,[857,385]);
  if(!study) type(s,'사진 번호','사진 번호',[39,21,450,48],19,red);
  type(s,'촬영일','1968년 12월 24일',[39,study ? 136 : 208,505,46],19,red);
  type(s,'필름','첫 사진은 흑백',[39,study ? 170 : 248,470,46],19,red);
  voice(s,mono,[
    '12–30초. 아폴로 8호가 달을 돌던 중, 지구가 불쑥 나타났습니다. 윌리엄 앤더스가 흑백 필름에 담았습니다. 사진 번호는 2329번입니다.',
    '지구의 아래쪽과 달이 맞닿은 곳을 잠시 보여 준다.'
  ]);
}
{
  const s=hinge(red,{Title:'첫 컬러 사진의 스캔본'});
  type(s,'경과 시간','약 1분 뒤',[37,82,494,54],22);
  expose(s,scan,[560,0,516,516],0.18,[818,258]);
  // Film number and horizon share the same axis, rotating together on slide 4.
  if (fixed) type(s,'필름 번호','2383',[558,513,520,200],157,ink,'center');
  else type(s,'필름 번호','2383',[913,158,520,200],157,ink,'center',270);
  type(s,'사진 방향','달은\n오른쪽에',[33,366,518,351],100,ink,'left',0,{lineSpacing:0.9});
  voice(s,scan,[
    '30–49초. 필름을 바꾸니 번호도 바뀌었습니다. 첫 컬러 사진은 2383번입니다. 필름을 스캔한 이 사진에서는 오른쪽에 길게 서 있는 회색 띠가 달이에요.',
    '지구 왼쪽 아래로 말려 들어간 흰 구름을 한번 눈에 담아 두세요.'
  ]);
}
{
  const s=hinge(red,{Title:'같은 사진의 편집본'});
  type(s,'인화 방향','시계 방향으로 90°',[37,82,494,54],22);
  expose(s,edit,[560,0,516,516],0.306,[818,258]);
  type(s,'필름 번호','2383',[558,513,520,200],157,ink,'center');
  type(s,'사진 방향','달은\n아래에',[33,366,518,351],100,ink,'left',0,{lineSpacing:0.9});
  voice(s,edit,[
    '49–72초. 이번에는 달이 발밑에 있습니다. 아까 본 구름은 어디로 갔을까요?',
    '3초 쉰다. 여전히 2383번입니다. 편집본에서는 지구가 더 푸르게 보이죠. 사진을 시계 방향으로 90도 돌리자 우리에게 익숙한 지평선이 생겼습니다.'
  ]);
}
{
  const s=study ? dark(black,{Title:'2384'}) : layout('남은 하늘',{
    Title:[box(39,25,480,65),glyph(29,red)],
  })(black,{Title:'사진 2384'});
  expose(s,last,[0,0,1280,720],0.525,[680,141]);
  type(s,'경과 시간',study ? '약 30초 뒤' : '첫 컬러 촬영 약 30초 뒤',[39,study ? 136 : 98,505,46],19,red);
  type(s,'필름','두 번째 컬러 사진',[39,study ? 170 : 134,470,46],19,red);
  voice(s,last,[
    '72–90초. 다시 셔터를 눌렀을 때는 지구와 달 사이에 이렇게 넓은 밤하늘이 생겼습니다.',
    '천천히 말한다. 오늘 밤 우리가 서 있는 곳도 저 안에 있습니다.',
    '마지막 6초는 말없이 사진을 남긴다.'
  ]);
}
await save(5);
