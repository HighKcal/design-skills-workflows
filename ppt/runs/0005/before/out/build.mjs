import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const dest=path.resolve(process.argv[2]);
const input=path.resolve(process.argv[3]);
const resources=path.resolve(process.argv[4]);
const [request,catalog]=await Promise.all(['request.md','그림.md'].map(n=>fs.readFile(path.join(input,n),'utf8')));
assert(request.includes('표지 포함 5장') && request.includes('3분 30초'));
const index=new Map();
for(const line of catalog.split('\n')){
  const m=line.match(/^\| (\S+) \| (\S+\.jpg) \| \[([^\]]+)\]\((https:\/\/www.nga.gov\/artworks\/[^)]+)\)/u);
  if(!m) continue;
  const [,name,file,title,url]=m;
  const blob=new Uint8Array(await fs.readFile(path.join(input,file)));
  index.set(name,{blob,source:name+' 그림은 '+title+'. '+url});
}
assert.equal(index.size,4);
const blue='파랑어치', red='홍학', owl='올빼미', eagle='독수리';
// Pixel windows denote a consistent view of each source. The original bytes remain embedded.
const windows={
  [blue]:[981,70,82,658,'꽃이 핀 나뭇가지에 파란 깃털을 가진 새 세 마리가 모여 있어요.'],
  [red]:[1175,64,561,507,'홍학이 긴 분홍색 목을 굽혀 끝이 검은 부리를 물가로 내밀어요.'],
  [owl]:[1247,71,426,537,'검은 무늬가 있는 흰 올빼미가 고개를 기울이고 노란 눈으로 바라봐요.'],
  [eagle]:[1183,318,83,433,'짙은 갈색 독수리가 고개를 들어 갈고리처럼 휜 부리를 벌려요.']
};
const closeups={
  [owl]:[1247,88,454,316],
  [eagle]:[1183,408,70,311],
  [red]:[1175,58,665,341]
};
const events=[];
const deck=createDeck('Noto Sans CJK KR');
const {style,text,layout,notes}=deck;
const ink='#123D40', dark='#11393B', paper='#FCF9F0', butter='#FFE6A0',
      green='#3A5955', accent='#9E362C', mist='#C9E3D9';
const type=(pt,color,bold=false,alignment='left')=>style(pt,color,{bold,alignment,wrap:'none'});
function openPage(make,color,values){
  for(const role of ['Title','Subtitle']) if(values[role]) assert(!/[.。]$/u.test(values[role]));
  const slide=make(color,values);
  events.push({slide,values,pics:[],words:[],cues:[],sources:[]});
  return slide;
}
function caption(slide,id,value,frame,format){
  events.at(-1).words.push(value);
  return text(slide,id,value,frame,format);
}
function art(slide,name,context,frame,view='row'){
  const item=index.get(name);
  const [h,x,y,w]=view==='cover' ? [1247,36,41,724] :
                      view==='portrait' ? closeups[name] : windows[name];
  const visibleH=w*frame.height/frame.width;
  assert(x+w<=800 && y+visibleH<=h);
  const crop={left:x/800,top:y/h,right:(800-x-w)/800,bottom:(h-y-visibleH)/h};
  const desc=view==='cover' ? '어두운 하늘 아래 가지에 흰 올빼미 두 마리가 앉아 있어요. 아래쪽 올빼미는 고개를 기울였어요.' : windows[name][4];
  const alt=context+' '+name+' 그림. '+desc;
  const pic=slide.images.add({blob:item.blob,contentType:'image/jpeg',alt,
    position:frame,geometry:view==='portrait'?'ellipse':'rect',crop});
  pic.name=context+' '+name;
  pic.crop=crop;
  pic.lockAspectRatio=true;
  events.at(-1).pics.push({name,alt});
}
function speak(slide,lines){
  const ev=events.at(-1);
  ev.cues=lines;
  ev.sources=[
    '수업용 새 도감의 규칙과 예시는 수업 요청서의 가상 사례를 따릅니다.',
    'John James Audubon 원화, Robert Havell, Jr. 판화. 미국 국립미술관(National Gallery of Art, Washington) 소장. 퍼블릭 도메인. 화면에서는 도판 일부를 확대했습니다.',
    ...[...new Set(ev.pics.map(p=>p.name))].map(name=>index.get(name).source)
  ];
  notes(slide,ev.cues,ev.sources);
}
function turn(row,choice){
  assert(row.length<=3 && new Set(row).size===row.length);
  const expanded=[choice,...row.filter(n=>n!==choice)];
  return {row:expanded.slice(0,3),removed:expanded[3]};
}
const initial=[blue,red,owl];
const again=turn(initial,owl);
const last=turn(again.row,eagle);
assert.deepEqual(again,{row:[owl,blue,red],removed:undefined});
assert.deepEqual(last,{row:[eagle,owl,blue],removed:red});
const cover=layout('새 도감',{
  Title:[box(62,240,526,295),type(46,butter,true)]
});
const left=64, pitch=390, width=372, height=294;
const stages=['맨 앞','가운데','맨 뒤'];
const rows=layout('최근에 연 그림',{
  Title:[box(left,27,1152,80),type(37.5,ink,true)],
  Subtitle:[box(left,108,1152,53),type(21,green)],
  ...Object.fromEntries(stages.map((place,i)=>[place,[box(left+i*pitch,471,width,67),type(26,ink,true,'center'),'body']])),
  '함께 생각하기':[box(192,595,1024,66),type(26,accent,true),'body']
});
const poster=layout('다음 줄 만들기',{
  Title:[box(62,20,1160,77),type(35,butter,true)],
  Subtitle:[box(64,98,1152,55),type(20,paper)]
});
{
  const s=openPage(cover,dark,{Title:'새 도감 앱은\n방금 본 그림을\n어떻게 기억할까?'});
  art(s,owl,'표지의',box(596,0,684,720),'cover');
  speak(s,[
    '0:00~0:20  오른쪽 판화를 가리키며 “여기 올빼미가 몇 마리 보이나요?”라고 묻고 4초 기다립니다.',
    '위아래를 짚으며 “두 마리죠. 그런데 도감 앱에서 이 그림을 열면 한 자리만 써요. 몇 마리가 그려졌든 그림 한 점이니까요.”'
  ]);
}
function rowPage(title,subtitle,row,small,context,prompt){
  const s=openPage(rows,paper,{
    Title:title, Subtitle:subtitle, ...Object.fromEntries(stages.map((k,i)=>[k,row[i]])), '함께 생각하기':prompt
  });
  row.forEach((n,i)=>art(s,n,'최근 그림 줄의 '+stages[i]+'에 있는',box(left+pitch*i,171,width,height)));
  art(s,small,context,box(64,565,104,104),'portrait');
  return s;
}
{
  const s=rowPage('최근에 연 그림 세 점만 줄에 남아요',
    '맨 왼쪽이 가장 최근에 연 그림이에요. 같은 그림은 한 자리만 차지해요',
    initial,owl,'이제 다시 열','올빼미를 다시 열면 줄이 어떻게 바뀔까요?');
  speak(s,[
    '0:20~1:05  큰 그림 세 점을 왼쪽부터 한 점씩 짚습니다. “파랑어치, 홍학, 올빼미예요. 가장 최근에 연 그림은 어느 쪽이죠?” 3초 기다린 뒤 왼쪽 끝을 짚습니다.',
    '“아래 작은 동그라미는 지금 열 그림이에요. 오른쪽 끝의 올빼미를 다시 열면 세 자리에 누가 남을까요?”',
    '화면을 그대로 두고 8초 기다립니다. “이번엔 짝에게 왼쪽부터 세 이름을 말해 보세요.” 한 팀의 답을 듣고 다음 화면으로 넘깁니다.'
  ]);
}
{
  const s=rowPage('다시 연 올빼미가 맨 뒤에서 맨 앞으로 왔어요',
    '올빼미는 한 자리만 차지해요. 파랑어치와 홍학은 원래 순서대로 한 칸씩 밀려요',
    again.row,eagle,'이제 열','독수리를 열면 어떤 그림이 줄에서 빠질까요?');
  speak(s,[
    '1:05~1:55  “맨 뒤에서 올빼미 그림을 꺼내 왼쪽 끝에 놓았어요. 파랑어치와 홍학은 순서를 바꾸지 않고 한 칸씩 오른쪽으로 갔죠.” 앞에서부터 세 그림을 짚습니다.',
    '“이번에는 아래 독수리를 열 거예요. 독수리는 지금 줄에 없으니 맨 왼쪽에 새로 넣어야 해요. 자리는 셋뿐인데, 어떤 그림을 빼야 할까요? 왜 그렇게 생각해요?”',
    '정답을 가리키지 않고 10초 기다립니다. “지금 보이는 줄을 기준으로 생각해 보세요.” 한두 명에게 이유를 듣고 나서 화면을 넘깁니다.'
  ]);
}
{
  const s=rowPage('맨 뒤에 있던 홍학이 줄에서 빠져요',
    '독수리를 맨 앞에 넣으니 네 점이 됐어요. 그중 가장 오래전에 연 그림이 홍학이에요',
    last.row,last.removed,'줄에서 빠진','홍학은 도감에 그대로 남아요. 다시 열 수도 있어요.');
  speak(s,[
    '1:55~2:35  “누가 처음에 맨 뒤였죠?” 3초 기다립니다. “올빼미였어요. 그런데 다시 열어서 맨 앞으로 왔죠. 그때부터 맨 뒤는 홍학이었어요.”',
    '왼쪽부터 세 그림을 짚습니다. “독수리를 넣으면 독수리, 올빼미, 파랑어치, 홍학이 돼요. 네 번째 홍학만 줄에서 빼요.”',
    '아래 홍학을 짚으며 “홍학을 다시 보려면 어디에서 찾을까요?” 4초 기다립니다. “최근 그림 줄에서만 빠졌으니 도감에서 얼마든지 열 수 있어요.”'
  ]);
}
{
  const s=openPage(poster,dark,{
    Title:'새 도감 앱에서 다음 줄을 만들어 봐요',
    Subtitle:'네 그림 중 하나를 골라 다음 줄을 왼쪽부터 써 봐요. 빠진 그림이 있나요? 왜 그럴까요?'
  });
  const names=[...last.row,last.removed];
  names.forEach((name,i)=>{
    const outside=i===3;
    const x=64+i*270+(outside?100:0);
    const desc=outside?'줄 밖':['지금 줄의 맨 앞','가운데','맨 뒤'][i];
    const col=outside?butter:mist;
    caption(s,'위치 '+name,desc,box(x,158,242,42),type(17.5,col,true,'center'));
    const frame=outside?box(x+25,206,192,192):box(x,206,242,192);
    art(s,name,desc+'에 있는',frame,outside?'portrait':'row');
    caption(s,'그림 이름 '+name,name,box(x,403,242,51),type(21,paper,true,'center'));
  });
  caption(s,'자리와 순서','서로 다른 그림 세 점만 남겨요. 가장 최근에 연 그림이 맨 왼쪽이에요.',
    box(64,469,1152,52),type(21,butter,true));
  const rules=[
    ['줄에 있으면','그 그림만 맨 왼쪽으로 옮겨요. 나머지 그림은 원래 순서대로 둬요.'],
    ['줄에 없으면','맨 왼쪽에 끼워 넣어요. 네 점이 될 때만 맨 뒤를 빼요. 빠진 그림도 도감에 남아요.']
  ];
  rules.forEach(([key,value],i)=>{
    const y=544+i*66;
    caption(s,'조건 '+(i+1),key,box(64,y,177,54),type(19.5,mist,true));
    caption(s,'방법 '+(i+1),value,box(244,y,974,54),type(19.5,paper));
  });
  speak(s,[
    '2:35~3:30  “위에 있는 네 그림 중 딱 한 점을 골라요. 지금 줄은 독수리, 올빼미, 파랑어치예요. 고른 그림을 열면 누가 어느 자리에 올까요?”',
    '15초 동안 각자 왼쪽부터 세 이름을 적게 합니다. 10초 동안 짝과 서로의 줄을 살피며 빠진 그림이 있는지, 왜 그런지 묻게 합니다.',
    '“같은 그림을 두 번 쓰진 않았나요? 나머지 순서도 확인해 보세요.” 줄에 있던 그림과 밖에 있던 그림을 고른 답을 하나씩 듣습니다.',
    '답 확인용. 독수리를 고르면 그대로입니다. 올빼미를 고르면 올빼미, 독수리, 파랑어치예요. 파랑어치를 고르면 파랑어치, 독수리, 올빼미예요. 이 세 경우에는 아무 그림도 빠지지 않아요.',
    '도감에서 홍학을 다시 열면 홍학, 독수리, 올빼미예요. 네 번째가 된 파랑어치만 줄에서 빠집니다.'
  ]);
}
await fs.mkdir(dest);
const original=path.join(dest,'original');
await finish(deck,original,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});
const source=path.join(original,'out','deck.pptx');
const edited=path.join(dest,'candidate.pptx');
// Preserve the original pictures and crops. Restore the picture descriptions omitted on export.
const labelPictures=String.raw`
from sys import argv, stdin
from xml.etree import ElementTree as ET
from xml.sax.saxutils import quoteattr
from zipfile import ZipFile
import re, json
pictures=json.load(stdin)
p="{http://schemas.openxmlformats.org/presentationml/2006/main}"
with ZipFile(argv[1]) as initial, ZipFile(argv[2],"x") as corrected:
    for info in initial.infolist():
        data=initial.read(info)
        slide=re.fullmatch(r'ppt/slides/slide(\d+)\.xml',info.filename)
        if slide:
            text=data.decode()
            values=pictures[int(slide.group(1))-1]
            props=ET.fromstring(data).findall(f'.//{p}pic/{p}nvPicPr/{p}cNvPr')
            assert len(props)==len(values)
            by_id={}
            for shape,record in zip(props,values,strict=True):
                assert shape.attrib["name"].endswith(record["name"])
                by_id[shape.attrib['id']]=record
            def decorate(m):
                node=m[0]
                attrs=by_id.pop(re.search(r' id="([^"]+)"',node)[1])
                node=re.sub(r' (title|descr)="[^"]*"','',node)
                return node[:-1]+' title='+quoteattr(attrs['name'])+' descr='+quoteattr(attrs['alt'])+'>'
            text=re.sub(r'<p:nvPicPr><p:cNvPr\b[^>]*>',decorate,text)
            assert not by_id
            data=text.encode()
        elif info.filename=='docProps/core.xml':
            text=data.decode('utf-8-sig')
            text=re.sub(r'<(dc:creator|lastModifiedBy|dcterms:created|dcterms:modified)\b[^>]*>[^<]*</\1>', '',text)
            data=re.sub(r'<dc:title>[^<]*</dc:title>', '<dc:title>새 도감 앱은 방금 본 그림을 어떻게 기억할까?</dc:title>',text).encode()
        elif info.filename=='docProps/app.xml':
            text=re.sub(r'<ap:Application>[^<]*</ap:Application>','',data.decode())
            for field in ('Slides','Notes'):
                text=re.sub(f'<ap:{field}>[0-9]+</ap:{field}>',f'<ap:{field}>{len(pictures)}</ap:{field}>',text)
            data=text.encode()
        corrected.writestr(info,data)
`;
execFileSync('python3',['-c',labelPictures,source,edited],{input:JSON.stringify(events.map(e=>e.pics))});
execFileSync(process.execPath,['tools/refinalize.mjs',dest,source,deck.fontPolicy.families[0],'12192000,6858000','5','-','-','--review'],{stdio:'inherit'});

const saved=JSON.parse(execFileSync('python3',[path.join(resources,'scripts','inspect_deck.py'),path.join(dest,'out','deck.pptx'),'--json'],{encoding:'utf8'}));
assert.equal(saved.slides.length,5);
for(const [i,slide] of saved.slides.entries()){
  const ev=events[i];
  assert(!slide.hidden && !slide.timing);
  for(const line of [...Object.values(ev.values),...ev.words]) assert(slide.text.includes(line),line);
  assert.deepEqual(slide.pictures,ev.pics.map(p=>({title:p.name,descr:p.alt})));
  assert.equal(slide.notes.length,1);
  for(const line of [...ev.cues,...ev.sources]) assert(slide.notes[0].includes(line),line);
}
