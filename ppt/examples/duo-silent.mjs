import {dawn,pencils,shaft} from './duo-art.mjs';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';

const [folder]=process.argv.slice(2);
assert(/^\.work\/[a-z0-9-]+$/.test(folder));
const family = 'Noto Sans CJK KR Black';
const deck = await photographicDeck(family,folder);
const {layout,text,style,photo,notes,save}=deck;
const blue = '#002AB8', orange = '#F54806', paper = '#FFF3DD';
const all = box(0,0,1280,720);
const blank = layout('이쪽저쪽', {});
const sources = new Map();
function frame(fill = paper) {
 const slide = blank(fill, {});
 sources.set(slide, new Set());
 return slide;
}
function picture(slide, file, name, alt, position, x,y,width) {
 sources.get(slide).add(file.filename);
 return photo(slide,file,name,alt,position,[x,y,width]);
}

function plan(s,id,x,y,width){
 const {frame,crop,alt}=shaft(id,x+width/2,y,width);
 return picture(s,pencils,'한 상자의 '+(id+1)+'번째 자루',alt,frame,...crop);
}
function stock(slide,id) {
  picture(slide, dawn, '종이 '+id, '색연필로 그린 바다 그림의 빈 종이 부분', all, 0,0,840);
}
function type(slide, value, name, pt, color, x,y,w,h,alignment='center') {
  assert(!/[.。]$/.test(value));
  return text(slide, name, value, box(x,y,w,h), style(pt,color,{alignment, wrap:'none', verticalAlignment:'middle'}));
}
let elapsed = 0;
function hold(slide, seconds, cue) {
  const time = t => '0:'+String(t).padStart(2,'0');
  notes(slide, ['[' + time(elapsed)+'~'+time(elapsed + seconds)+'] ['+seconds+'초 무성 상영] '+cue],
           ['가상 제품 이쪽저쪽을 위해 AI로 만든 그림. 실제 색연필의 발색을 입증하는 자료가 아닙니다. 원본 파일 '+[...sources.get(slide)].join(', ')+'.']);
  elapsed += seconds;
}

{
  const s = frame(); stock(s,1);
  picture(s,pencils,'파랑 쪽','왼쪽을 가리키는 파란 심', box(584,120,696,160), 62,4,274);
  picture(s,pencils,'주황 쪽','오른쪽을 가리키는 주황 심', box(0,432,696,160), 1836,4,274);
  type(s,'이쪽','Title',186,blue,45,48,538,288);
  type(s,'저쪽','Subtitle',186,orange,697,360,538,288);
  hold(s,5,'한 자루의 양끝을 따라가며 제품 이름을 읽을 시간입니다.');
}
{
  const s = frame(); stock(s,2);
  type(s,'양끝 색연필 한 자루','Subtitle',58,blue,35,122,1210,110);
  picture(s,pencils,'맨 위 한 자루','왼쪽은 파랑, 오른쪽은 주황인 양끝 색연필 한 자루', box(0,315,1280,40), 0,1,2172);
  const product = type(s,'이쪽저쪽','Title',128,blue,35,397,1210,223);
  product.text.get('저쪽').color = orange;
  hold(s,5,'상자 맨 위 한 자루입니다. 파랑과 주황의 경계에서 두 심까지 시선을 옮길 시간을 둡니다.');
}
{
  const s=frame(blue);
  picture(s,dawn,'파도','푸른 색연필 선이 겹쳐진 바닷물', all, 63,694,432);
  type(s,'쓱쓱','Title',354,paper,161,91,958,514).rotation=-9;
  hold(s,5,'바다만 확대해 첫 번째 색과 가로로 겹친 선을 봅니다.');
}
{
  const s = frame(); stock(s,4);
  const pic=picture(s,pencils,'한 자루가 도는 순간','주황 심이 왼쪽 아래, 파랑 심이 오른쪽 위로 비스듬히 기운 한 자루',box(2,340,1276,40),0,1,2172);
  pic.rotation=155;
  type(s,'휙','Title',251,blue,228,37,403,382).rotation=-25;
  type(s,'돌려 잡고','Subtitle',88,orange,517,385,642,164).rotation=-25;
  hold(s,3,'손에 쥔 색연필의 양끝을 바꾸는 짧은 박자입니다.');
}
{
  const s=frame(orange);
  picture(s,dawn,'햇빛','주황 선을 촘촘히 칠한 커다란 원의 가장자리',all,842,169,695);
  type(s,'빙글','Title',329,paper,161,110,958,514).rotation=9;
  hold(s,5,'주황 선을 가까이 보고 나면 다음 장에서 그림 전체가 나타납니다.');
}
{
  const s=frame();
  picture(s,dawn,'아침','주황빛 해가 파란 바다에 비치는 그림',all,0,0,1672);
  type(s,'한 자루로','Title',84,blue,66,104,575,134,'left');
  type(s,'그린 아침','Subtitle',84,blue,66,239,575,134,'left');
  hold(s,5,'가까이서 본 두 색이 바다와 해였음을 드러냅니다.');
}
{
  const s=frame(); stock(s,7);
  // In both scenes the seventh tip lands on the same horizon.
  for(let i=0;i<12;i++) {
    const offset=i-6;
    plan(s,i,offset===0?117:0,478+offset*35+Math.sign(offset)*15,1163);
  }
  type(s,'한 상자에','Title',63,blue,48,57,361,140,'left');
  // Adjacent numeric and Hangul objects prevent automatic extra space between scripts.
  type(s,'12','자루 수',94,blue,415,34,186,184,'right');
  type(s,'자루','자루 단위',94,blue,601,34,240,184,'left');
  type(s,'24','색 수',94,orange,920,34,186,184,'right');
  type(s,'색','색 단위',94,orange,1106,34,142,184,'left');
  hold(s,6,'한 상자에 12자루가 들어 있고 24색이 모두 다릅니다. 살짝 꺼낸 한 자루를 봅니다.');
}
{
  const s=frame();
  picture(s,dawn,'이어 그릴 바다','해가 뜬 바다의 왼편이 비어 있다.',all,0,0,1672);
  picture(s,pencils,'그려 볼 색','일곱 번째 자루의 빨간색 심이 바다에 닿는다.',box(0,429,563,98),1763,372,346);
  type(s,'배 한 척','Title',78,blue,66,86,586,127,'left');
  type(s,'그려 볼래요？','Subtitle',73,blue,66,213,615,127,'left');
  hold(s,6,'해 곁의 빈 공간에 무엇을 그릴지 생각할 시간을 주고, 첫 장으로 돌아갑니다.');
}
assert.equal(elapsed,40);
await save(8);
