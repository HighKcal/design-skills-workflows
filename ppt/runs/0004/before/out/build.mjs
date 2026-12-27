import path from 'node:path';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const [output, materials, skill]=process.argv.slice(2);
assert(output && materials && skill);
assert((await fs.stat(skill)).isDirectory());
const read = (name,encoding)=>fs.readFile(path.resolve(materials,name),encoding);
const info = await read('자료.md','utf8');
const rows = (await read('수위.csv','utf8')).trim().split(/\r?\n/).map(line=>line.split(','));
assert.equal(rows[0][2],'수면표고_ft');
const filenames = [...info.matchAll(/\| (lakemead_\w+\.jpg) \| (\d{4}년 \d+월 \d+일) \|/g)];
assert.equal(filenames.length,2);
const images = await Promise.all(rows.slice(1).map(async ([date,site,ft,series,id,kind],i)=>{
  const [year,month,day] = date.split('-').map(Number);
  const caption = year+'년 '+month+'월 '+day+'일';
  const [,name,when]=filenames[i];
  assert.equal(caption,when);
  assert.equal(site,'후버댐');
  assert.equal(series,'6123');
  assert.equal(kind,'일별 관측');
  const hundredths = Number(ft.replace('.',''));
  assert.equal(ft,(hundredths/100).toFixed(2));
  return {caption,id,site,name,blob:await read(name),hundredths,
    feet:Number(ft).toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2}),
    metres:(hundredths*3048/1e6).toFixed(1)};
}));
const [first,last]=images;
const delta=first.hundredths-last.hundredths;
assert(delta>0 && info.includes('0.3048 m'));
const drop=(delta*3048/1e6).toFixed(6);
const rounded=String(Math.round(Number(drop)));
const links=[...info.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m=>m[1]);
const [nasa, ,rise,nist]=links;
assert(nasa.includes('mead') && rise.includes('6123') && nist.includes('nist.gov'));
const credit=img=>img.caption+' Landsat 자연색 위성사진 일부. 영상 제작 NASA Earth Observatory / Lauren Dauphin, 관측 U.S. Geological Survey. '+img.name;
const atlas='NASA Earth Observatory, Lake Mead Keeps Dropping, Downloads. '+nasa;
const dataset='미국 개척국 RISE 6123, 후버댐 미드호 일별 수면 표고. 수위.csv 2행과 3행, 관측 ID '+first.id+', '+last.id+'. '+rise;
const conversion=first.feet+' ft − '+last.feet+' ft = '+(delta/100).toFixed(2)+' ft. 1 ft = 0.3048 m이므로 차이는 '+drop+' m. 표의 미터 값은 각각 소수 첫째 자리까지, 차이는 원값으로 계산해 정수까지 반올림. '+nist;

const family='Noto Sans CJK KR';
const deck=createDeck(family);
const {layout,style,text,notes}=deck;
const ink='#081B2A', paper='#FAF9F5', surf='#84EAD7', pale='#D8ECEF';
const strong={bold:true,wrap:'none'};
const titleRole=[box(42,24,1196,82),style(35,paper,strong)];
const dateRole=x=>[box(x,617,590,68),style(24,surf,{...strong,alignment:'center'}),'body'];
const cover=layout('첫 질문',{
  Title:[box(52,280,550,221),style(49,paper,strong)],
  Subtitle:[box(55,211,529,60),style(23,surf,{bold:true})],
});
const compare=layout('같은 자리 살펴보기',{
  Title:titleRole,
  '첫 촬영일':dateRole(40),
  '두 번째 촬영일':dateRole(650),
});
const measure=layout('수면 높이 비교',{
  Title:titleRole,
  Subtitle:[box(44,106,1190,69),style(24,pale,{wrap:'none'})],
});
const checked=value=>{assert(!/[.。]\s*$/.test(value));return value;};
const detail=(side=0)=>box(40+610*side,119,590,482);
const descriptions=[];
const photo=(slide,img,frame,alt,scale=0.68,cy=1960)=>{
  // Keep the same island at the same source coordinates in both close views.
  const cx=3088, hw=frame.width*scale/2, hh=frame.height*scale/2;
  const crop={left:(cx-hw)/5505,top:(cy-hh)/4588,
    right:1-(cx+hw)/5505,bottom:1-(cy+hh)/4588};
  assert(Object.values(crop).every(x=>x>=0 && x<1));
  const caption=img.caption+' 미국 미드호 위성사진';
  const descr=caption+'. '+alt;
  descriptions.push({caption,descr});
  return slide.images.add({blob:img.blob,contentType:'image/jpeg',position:frame,
    crop,geometry:'rect',alt:descr});
};

const a=cover(ink,{
  Title:checked('사진에서 어디까지\n알 수 있을까?'),
  Subtitle:checked('미국 미드호의 위성사진'),
});
photo(a,first,box(610,0,670,720),'황갈색 땅 사이로 짙은 남색 호수가 길게 뻗고 위쪽에서 두 갈래로 나뉜다. 가운데보다 조금 아래에 작은 섬들이 모여 있다.',4.26,1650);
notes(a,[
  '처음 20초. 사진 아래에서 위로 손을 움직이며 읽어 주세요. “미국 미드호를 위성에서 내려다봤어요. 황갈색 땅 사이로 짙은 남색 물이 길게 뻗다가 위쪽에서 두 갈래로 갈라져요.”',
  '“아래쪽에서 가운데로 올라오다 보면 작은 섬들이 있어요. 오늘은 그중 한 곳만 오래 들여다볼게요.”',
],[credit(first),atlas]);

const b=compare(ink,{Title:checked('가운데 섬의 둘레를 따라가 보세요'),'첫 촬영일':first.caption});
photo(b,first,detail(),'가운데에 둥근 섬이 있고 아래에 가느다란 꼬리가 두 갈래로 뻗는다. 왼쪽의 큰 땅과 섬 사이로 좁은 물길이 이어져 섬 사방에 물이 보인다.');
text(b,'관찰 질문','섬과 왼쪽 땅 사이에\n무엇이 보이나요?',box(688,259,550,192),
     style(32,paper,{bold:true,verticalAlignment:'middle',alignment:'center',wrap:'none'}));
notes(b,[
  '20초부터 1분까지. 사진 가운데 섬을 짚고 말해 주세요. “2000년 7월 6일이에요. 왼쪽엔 큰 땅이 있고 가운데엔 아래로 꼬리가 두 갈래 뻗은 작은 섬이 있어요.”',
  '“왼손을 펴서 큰 땅으로, 오른손은 가볍게 쥐어 섬으로 만들어 볼까요? 두 손 사이는 조금 띄워 두세요. 그 틈엔 뭐가 있을까요?” 5초 기다린 뒤 한 사람의 답을 듣습니다.',
  '섬의 왼쪽을 위에서 아래로 짚습니다. “두 손 사이로 물이 지나가요. 섬을 한 바퀴 따라가도 계속 물이 닿아요. 그 틈을 기억해 주세요.”',
],[credit(first),atlas]);

const c=compare(ink,{Title:checked('같은 섬의 왼쪽은 어떻게 달라졌나요?'),
  '첫 촬영일':first.caption,'두 번째 촬영일':last.caption});
photo(c,first,detail(),'확대한 사진 가운데 작은 섬의 왼편에 짙은 물길이 보인다. 물길은 섬 위아래의 물과 이어져 있다.');
photo(c,last,detail(1),'같은 범위를 확대한 사진에서 가운데 섬과 왼쪽 땅 사이가 밝은 땅으로 이어져 보인다. 섬의 오른쪽에는 짙은 물이 보인다.');
notes(c,[
  '1분부터 2분까지. “왼쪽은 2000년 7월 6일, 오른쪽은 2022년 7월 3일이에요. 같은 곳을 같은 크기로 확대했어요.” 사진마다 가운데 섬의 둥근 윗부분을 짚습니다.',
  '“왼쪽부터 차례로 읽을게요. 첫 사진은 갈색 땅, 가느다란 남색 물길, 둥근 섬 순서예요. 두 번째는 갈색 땅, 밝은 모래색 띠, 둥근 땅 순서예요.”',
  '“앞서 띄워 둔 두 손을 어떻게 놓으면 두 번째 사진이 될까요?” 7초 기다립니다. 옆 사람에게 변화를 한마디로 설명해 보게 합니다.',
  '두 손을 붙이며 “섬이 왼쪽 땅과 이어져 보여요. 사이의 물길이 더는 보이지 않네요. 그럼 수면이 몇 미터 달라졌는지도 이 사진에서 읽을 수 있을까요?” 답을 듣고 다음 장으로 넘깁니다.',
],[credit(first),credit(last),atlas]);

const d=measure(ink,{Title:checked('2022년 사진에는 섬 왼쪽 물길이 보이지 않아요'),
  Subtitle:checked('위에서 찍은 사진만으로는 수면이 몇 미터 달라졌는지 알 수 없어요')});
text(d,'Panel heading',checked('후버댐에서 잰 미드호 수면 높이'),box(43,211,726,60),style(23,paper,strong));
const grid=d.tables.add({rows:3,columns:3,...box(42,284,688,228),columnWidths:[286,212,190],values:[
  ['촬영일','피트(ft)','미터(m)'],...[first,last].map(r=>[r.caption,r.feet,r.metres]),
]});
grid.styleOptions={headerRow:true,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
for(let r=0;r<3;r++){
  grid.rows[r].height=[62,83,83][r];
  for(let k=0;k<3;k++){
    const cell=grid.getCell(r,k);
    cell.fill=[surf,'#123343','#173F50'][r];
    cell.margins={left:18,right:18,top:1,bottom:1};
    cell.anchor='center';
    cell.text.style=style(r===0?19:21,r===0?ink:paper,
      {bold:r===0||k===2,alignment:k===0?'left':'right',verticalAlignment:'middle',wrap:'none'});
    cell.borders={left:quiet,right:quiet,top:quiet,bottom:quiet};
  }
}
const result=text(d,'수면 높이 변화','약 '+rounded+' m\n낮아졌어요',box(762,238,474,284),
  style(35,paper,{...strong,verticalAlignment:'middle',alignment:'center'}));
result.text.get('약 '+rounded+' m').fontSize=70*96/72;
result.text.get('약 '+rounded+' m').color=surf;
text(d,'마무리 질문','사진과 측정 기록에서 각각 무엇을 알았나요?',box(42,585,1196,83),
  style(27,surf,{...strong,alignment:'center'}));
notes(d,[
  '2분부터 3분까지. 손을 옆으로 벌렸다가 위아래로 움직입니다. “사진에선 섬 옆 물길을 봤죠. 수면의 높이는 위아래로 재야 해요. 이 섬에서 물이 얼마나 깊은지와도 달라요.”',
  '표의 두 행을 차례로 짚습니다. “두 사진의 촬영일에 후버댐에서 해수면을 기준으로 잰 높이예요. 2000년 7월 6일엔 약 '+first.metres+'미터, 2022년 7월 3일엔 약 '+last.metres+'미터예요. 두 값을 빼면 약 '+rounded+'미터 낮아진 걸 알 수 있어요.”',
  '“옆 사람에게 사진으로 알아낸 한 가지와 높이를 재서 알아낸 한 가지를 말해 주세요.” 10초 기다린 뒤 한 가족의 설명을 듣습니다.',
  '필요하면 마무리합니다. “섬 왼쪽 물길이 보이지 않는 건 사진에서 찾았죠. 수면이 약 '+rounded+'미터 낮아졌다는 건 두 날의 측정값을 비교해서 알았어요.”',
],[atlas,dataset,conversion]);

// Preserve editable slide objects and the original JPEGs. The exporter can drop
// alt from native picture properties. Restore those properties before validation.
const dir=path.resolve(output);
await fs.mkdir(dir);
const {PresentationFile}=await import(path.resolve('tools/engine.mjs'));
const original=path.join(dir,'composition.pptx');
const prepared=path.join(dir,'candidate.pptx');
await (await PresentationFile.exportPptx(deck.presentation)).save(original);
execFileSync('python3',['-c',String.raw`
from xml.dom import minidom
from zipfile import ZipFile
import json, sys
P='http://schemas.openxmlformats.org/presentationml/2006/main'
captions=json.load(sys.stdin)
with ZipFile(sys.argv[1]) as src, ZipFile(sys.argv[2],'x') as dest:
    images={}
    duplicates={}
    for name in src.namelist():
        if name.startswith('ppt/media/'):
            data=src.read(name)
            main=images.setdefault(data,name)
            if main!=name:
                duplicates[name]=main
    assert len(images)==2
    labels={}
    for i,count in enumerate([1,1,2,0],1):
        name=f'ppt/slides/slide{i}.xml'
        xml=minidom.parseString(src.read(name))
        pics=xml.getElementsByTagNameNS(P,'pic')
        assert len(pics)==count
        for j,pic in enumerate(pics):
            props=pic.getElementsByTagNameNS(P,'cNvPr')[0]
            label=captions.pop(0)
            props.setAttribute('descr',label['descr'])
            props.setAttribute('name',label['caption']+(' 확대' if i>1 else ''))
        if i==4:
            xml.getElementsByTagNameNS(P,'graphicFrame')[0].getElementsByTagNameNS(P,'cNvPr')[0].setAttribute('name','후버댐 수면 높이 일별 관측값과 미터 환산값')
        labels[name]=xml.toxml(encoding='utf-8')
    assert not captions
    for part in src.infolist():
        name=part.filename
        if name in duplicates: continue
        data=labels[name] if name in labels else src.read(name)
        if name.endswith('.rels'):
            for old,main in duplicates.items():
                data=data.replace(('Target="/'+old+'"').encode(),('Target="/'+main+'"').encode())
                data=data.replace(('Target="../'+old[4:]+'"').encode(),('Target="../'+main[4:]+'"').encode())
        if name in ['docProps/app.xml','docProps/core.xml']:
            xml=minidom.parseString(data)
            for tag in ['dc:creator','lastModifiedBy','ap:Application','dcterms:created','dcterms:modified']:
                for el in xml.getElementsByTagName(tag):
                    el.parentNode.removeChild(el)
            for key,val in {'dc:title':'사진에서 어디까지 알 수 있을까?', 'ap:Slides':'4','ap:Notes':'4'}.items():
                for el in xml.getElementsByTagName(key):
                    el.firstChild.nodeValue=val
            data=xml.toxml(encoding='utf-8')
        dest.writestr(part,data)
`,original,prepared],{input:JSON.stringify(descriptions)});
execFileSync(process.execPath,[path.resolve('tools/refinalize.mjs'),dir,original,
  family,'12192000,6858000','4','4','-','--review'],{stdio:'inherit'});
const report=JSON.parse(execFileSync('python3',[path.resolve(skill,'scripts/inspect_deck.py'),
  path.join(dir,'out/deck.pptx'),'--json'],{encoding:'utf8'}));
assert.deepEqual(report.slides.flatMap(s=>s.pictures.map(p=>p.descr)),descriptions.map(p=>p.descr));
assert.deepEqual(report.slides.map(s=>s.hidden),[false,false,false,false]);
assert.deepEqual(report.slides.map(s=>s.tables.length),[0,0,0,1]);
assert.deepEqual(report.slides[3].tables[0].slice(1),
  images.map(({caption,feet,metres})=>[caption,feet,metres]));
