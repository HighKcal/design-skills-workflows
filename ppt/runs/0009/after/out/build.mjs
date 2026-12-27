import path from 'node:path';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

const [dest, src, resources] = process.argv.slice(2).map(arg=>path.resolve(arg));
const {box, createDeck, defineLayoutSlot, fillLayoutSlot, finish} = await import(path.resolve('tools/engine.mjs'));
const deck = createDeck('Noto Serif CJK KR');
const {presentation,style,text,notes} = deck;
const claret='#93171D', ink='#261F19', paper='#FFF3DC', night='#242323';
const face=(pt,color,bold=false,alignment='left',lineSpacing=1)=>style(pt,color,{bold,alignment,wrap:'none',lineSpacing});
const read=(s,label,str,x,y,w,h,pt,c=ink,opts={})=>text(s,label,str,box(x,y,w,h),
  face(pt,c,opts.bold,opts.align,opts.leading??1.15));
const sizes={base:[2850,2207],may:[2850,2207],august:[2671,3450],truss:[2850,2207],sand:[3250,2496],jack:[2850,2177]};
const originals=new Map(), descriptions=[];
// Store each unmodified plate. The visible rectangle is a native, reversible PowerPoint crop.
async function plate(s,id,alt,frame,cx,cy,span){
  const [w,h]=sizes[id],height=span*frame.height/frame.width;
  if(!originals.has(id)) originals.set(id,await fs.readFile(path.join(src,id+'.jpg')));
  const image=s.images.add({blob:originals.get(id),contentType:'image/jpeg',alt,position:frame});
  image.crop={left:(cx-span/2)/w,top:(cy-height/2)/h,right:1-(cx+span/2)/w,bottom:1-(cy+height/2)/h};
  image.lockAspectRatio=true;
  descriptions.push({slide:presentation.slides.items.indexOf(s)+1,alt});
}
// Fill editable layout roles after the plate so that type on the cover sits in its blank sky.
const master=presentation.masters.items.find(x=>x.name==='Content')??presentation.masters.items.at(-1);
function spread(name,bg,definitions){
  const layout=presentation.layouts.add(name);
  layout.setParentLayoutId(master.id);
  const slots=definitions.map(([name,position,style,type],index)=>
    defineLayoutSlot(layout,{name,type:type??'body',index,position,style}));
  const s=presentation.slides.add({layoutId:layout.id});
  s.background.fill=bg;
  return [s,(...lines)=>slots.forEach((slot,i)=>fillLayoutSlot(s,slot,lines[i]))];
}
const archive='Gustave Eiffel, La tour de trois cents mètres, Planches, Paris, 1900. ETH-Bibliothek Zürich, Rar 9704. Public Domain Mark. https://doi.org/10.3931/e-rara-28271';
const montage='Bertrand Lemoine, 에펠탑 운영처의 해설. https://www.toureiffel.paris/en/news/130-years/eiffel-tower-mounted-cylinders';
const works='에펠탑 운영처, 공사 기록. https://www.toureiffel.paris/fr/actualites/130-ans/la-construction-de-la-tour-eiffel-un-chantier-exemplaire';
const history='에펠탑 운영처, 공식 연혁의 첫 층 조립 설명. https://www.toureiffel.paris/en/the-monument/history';
const view=(label,no,w=2850,turn=0)=>label+'. https://www.e-rara.ch/i3f/v20/'+no+'/full/'+w+',/'+turn+'/default.jpg';
const summer='1888년 8월 21일';
const augustPlate=view('사진 8. '+summer+' 두 번째 층 조립',8976429,3450,270);
{
  const [s,write]=spread('창간 특집 표지',paper,[
    ['Title',box(72,145,1136,81),face(34,ink,true,'center'),'title'],
    ['제호',box(277,0,726,145),face(86,claret,true,'center')],
    ['호수',box(55,54,296,48),face(19,claret,true)],
    ['촬영일',box(870,56,355,48),face(16,claret,false,'right')],
  ]);
  await plate(s,'base','1887년 12월 7일. 비스듬히 올라온 에펠탑의 기둥들이 아직 서로 떨어져 있고, 가운데 나무 받침이 솟아 있다.',box(0,0,1280,720),1439,958,1658);
  write('에펠탑은 지금도 유압 잭 위에 서 있을까?','도시의 속','창간 특집','표지 사진  1887년 12월 7일');
  notes(s,[],[archive,view('사진 4. 1887년 12월 7일 에펠탑 하부 조립',8976425),'《도시의 속》 창간호에 보내온 가상의 독자 질문.']);
}

const middle=box(426,0,422,640), right=box(858,0,422,640);
const under=(c,pt)=>[
  ['가운데 도판 설명',box(426,654,422,56),face(pt,c,false,'center')],
  ['오른쪽 사진 설명',box(858,654,422,56),face(pt,c,false,'center')],
];
{
  const [s,write]=spread('첫 층의 두 시점',claret,[
    ['Title',box(37,237,382,100),face(46,paper,true),'title'],
    ...under(paper,18),
  ]);
  await plate(s,'may','1888년 5월 15일. 첫 층 한가운데의 가로보 밑에서 땅까지 X자 나무 격자가 이어진다.',middle,1409,1217,535);
  await plate(s,'august','1888년 8월 21일. 첫 층 아치 아래가 탁 트여 멀리 두 탑이 달린 건물의 정면이 보인다.',right,1351,2111,529);
  write('사라진 것은?','1888년 5월 15일',summer);
  read(s,'시간 간격','석 달 새',37,159,373,87,46,paper,{bold:true,leading:1});
  read(s,'사진 읽기','에펠탑 첫 층을 가로지르는\n긴 보를 눈으로 짚어 보자.\n그 한가운데서 땅까지 시선을\n내리면 무엇이 보일까?',42,394,358,195,18,paper,{leading:1.18});
  read(s,'촬영 조건','촬영 위치와 배율은 다를 수 있다.',43,659,366,41,13,paper);
  notes(s,[],[archive,view('사진 7. 1888년 5월 15일 첫 층 위로 기둥을 올리는 모습',8976428),augustPlate,'두 사진 속 첫 층 가운데를 각각 확대했다. 촬영 위치와 배율이 같다고 볼 수 없으므로 길이를 비교하지 않는다.']);
}

{
  const [s,write]=spread('가설대의 정면과 내부',paper,[
    ['Title',box(37,51,380,85),face(38,claret,true),'title'],
    ...under(claret,15.5),
  ]);
  // Align the support and its base with the preceding May view, leaving the plate on paper.
  await plate(s,'sand','도판 XXV의 그림 17. 첫 층의 큰 보 아래, 나무 가설대의 가운데 기둥과 격자가 5월 사진의 같은 자리에 놓인다.',middle,1854,1721,526);
  await plate(s,'truss','1888년 1월 14일 첫 층에서 내려다본 골조. 위쪽 보 사이에서 아래로 이어지는 가설대가 보인다.',right,1504,991,830);
  write('나무로 세운 탑','첫 층의 큰 보와 나무 가설대','1888년 1월 14일, 첫 층에서');
  read(s,'사진 속 변화','5월 사진 한가운데 선 나무 탑은\n첫 층의 큰 보를 잠시 떠받치던\n가설대다. 8월에는 그 자리가\n비어 뒤쪽 건물이 훤히 보인다.',41,165,370,174,17.5,ink,{leading:1.18});
  read(s,'첫 층 조립','첫 층에서 보와 네 기둥을 잇는\n일은 까다로웠다. 서로 떨어져\n비스듬히 올라온 기둥과 보에는\n이미 구멍이 뚫려 있었다. 철재를\n묶는 금속 핀인 리벳을 넣으려면\n이 구멍들이 꼭 맞아야 했다.',41,355,375,232,17.5,ink,{leading:1.18});
  read(s,'다음 질문','이 큰 보를 어떻게 맞췄을까?',41,645,378,65,18.5,claret,{bold:true});
  notes(s,[],[archive,view('도판 XXV, 그림 17. 아치의 보와 가설대 정면',8976394,3250),view('사진 5. 1888년 1월 14일 첫 층에서 본 골조',8976426),'앞 장 사진 7과 8에서 보이는 변화를 비교했다. 두 촬영일은 가설대를 설치하거나 철거한 날짜를 뜻하지 않는다.',montage]);
}

{
  const [s,write]=spread('두 장치의 단면',night,[
    ['Title',box(102,17,365,158),face(79,paper,true),'title'],
    ['정밀도 설명',box(634,74,592,80),face(22,paper)],
  ]);
  await plate(s,'sand','도판 XXV, 그림 11의 모래통 단면. 나무 받침 아래에 점으로 표시한 얇은 모래층이 있다.',box(112,187,402,312),2888,1803,248);
  await plate(s,'jack','도판 VI, 그림 17. 기둥 밑에서 쓰던 유압 잭의 세로 단면. 양쪽의 나사와 피스톤이 보인다.',box(634,187,504,312),1568,1136,702);
  write('1 mm','공사팀이 첫 층의 큰 보를 맞춘 정밀도다.');
  read(s,'Panel heading','모래통으로 보를 내렸다',111,517,501,61,23,paper,{bold:true});
  read(s,'모래통 작동 방식','나무 밑의 점무늬가 모래다. 가설대와 보\n사이에 둔 통에서 모래를 조금씩 빼면\n보가 천천히 내려왔다.',112,582,482,124,17,paper);
  read(s,'Panel heading','유압 잭으로 기둥을 움직였다',633,517,607,61,23,paper,{bold:true});
  read(s,'유압 잭 작동 방식','기둥 밑에 유압 잭을 설치했다. 손으로\n펌프를 움직이면 기둥의 위치를 몇 cm\n범위에서 조절할 수 있었다.',634,582,570,124,17,paper);
  notes(s,[],[archive,view('설계 도판 XXV, 그림 11. 모래통 단면의 Bois는 나무, Sable은 모래를 가리킨다',8976394,3250),view('설계 도판 VI, 그림 17. 유압 잭 단면',8976367),montage,works,history,'1 mm는 큰 보를 맞춘 정밀도다. 몇 cm는 유압 잭으로 기둥의 위치를 조절할 수 있던 범위다. 서로 다른 도면을 각각 확대했다.']);
}

{
  const [s,write]=spread('독자에게 보내는 답장',claret,[
    ['Title',box(69,150,533,112),face(44,paper,true),'title'],
    ['촬영일',box(70,648,472,48),face(15,paper)],
  ]);
  await plate(s,'august','1888년 8월 21일, 두 번째 층 조립 현장. 앞서 본 아치 위로 기둥이 더 올라갔다. 탑 아래에는 한 사람이 서 있다.',box(606,0,674,720),1348,1824,1612);
  write('잭을 빼낸 자리',summer+'  두 번째 층 조립 현장');
  read(s,'편지 수신인','《도시의 속》 독자님께',62,59,519,60,18,paper);
  read(s,'답장','에펠탑은 지금 유압 잭 위에 서 있지 않습니다.\n첫 층 조립을 마친 공사팀은 기둥 밑에서\n잭을 빼고 그 자리에 고정 쐐기를 끼웠습니다.',73,286,518,150,18,paper,{leading:1.25});
  read(s,'사진 속 사람','사진 오른쪽 아래에 선 사람이 보이시나요?\n그 위를 가로지르는 첫 층의 긴 보를\n맞춘 정밀도가 바로 1 mm였습니다.',73,465,509,130,18,paper,{leading:1.25});
  notes(s,[],[archive,augustPlate,montage,works,history,'첫 층 조립 뒤 유압 잭을 고정 쐐기로 바꾼 사실은 운영처의 공사 해설에 따른다. 사진은 시공 당시의 외관을 보여 준다.']);
}
// Restore picture descriptions lost on export. Do not flatten the photographic crops.
await fs.mkdir(dest);
const author=path.join(dest,'author');
await finish(deck,author,{explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover']});
const initial=path.join(author,'out/deck.pptx'),candidate=path.join(dest,'candidate.pptx');
const small=path.join(author,'media.pptx'),review=path.join(author,'pictures.json');
const metadata=path.join(resources,'scripts/picture_text.py');
execFileSync('python3',['tools/compact_media.py',initial,small],{stdio:'inherit'});
const saved=JSON.parse(execFileSync('python3',[metadata,small],{encoding:'utf8'}));
if(saved.pictures.length!==descriptions.length) throw Error('Missing picture');
saved.pictures.forEach((entry,i)=>{
  if(entry.slide!==descriptions[i].slide) throw Error('Picture order differs');
  entry.description=descriptions[i].alt;
});
await fs.writeFile(review,JSON.stringify(saved,null,2));
execFileSync('python3',[metadata,small,'--descriptions',review,'--save-as',candidate],{stdio:'inherit'});
execFileSync(process.execPath,['tools/refinalize.mjs',dest,initial,'Noto Serif CJK KR','12192000,6858000','5','','','--review'],{stdio:'inherit'});
execFileSync('python3',['tools/render.py',path.join(dest,'out/deck.pptx'),path.join(dest,'actual')],{stdio:'inherit'});
