import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const [dest, brief, kit] = process.argv.slice(2).map(p => path.resolve(p));
const { createDeck, box, fillLayoutSlot, finish } = await import(path.resolve('tools/engine.mjs'));
const family = 'Noto Serif CJK KR';
const deck = createDeck(family);
const { layout, style, notes, text } = deck;
const ink = '#102762', cream = '#FFF3D8', rind = '#FFF0BE', pulp = '#FFD6C9';
const sources = [
  '원재료 사진. Evan-Amos, Grapefruit-Whole-&-Split, Public domain. https://commons.wikimedia.org/wiki/File:Grapefruit-Whole-%26-Split.jpg',
  '원재료 사진. Photos Public Domain, Grapefruit free, CC0 1.0. https://commons.wikimedia.org/wiki/File:Grapefruit_free.jpg'
];
const files = ['grapefruit.jpg', 'close.jpg'];
const media = await Promise.all(files.map(f => fs.readFile(path.join(brief, f))));
const photos = [];
const role = (x,y,w,h,size,colour=ink,bold=true,alignment='left') =>
  [box(x,y,w,h), style(size,colour,{bold,alignment,verticalAlignment:'middle',wrap:'none'})];
const label = (s, name, copy, ...params) => text(s, name, copy, ...role(...params));
function place(slide, pos, file, crop, name, descr, shape='ellipse') {
  const [iw,ih] = file === 0 ? [5100,2700] : [2592,2592];
  const [x,y,w,h]=pos;
  const [u,v,a]=crop;
  const b = a*h/w;
  assert(u>=0 && v>=0 && u+a<=iw && v+b<=ih);
  const photo = slide.images.add({
    blob:media[file], contentType:'image/jpeg', alt:descr, geometry:shape,
    position:box(x,y,w,h), crop:{left:u/iw,top:v/ih,right:1-(u+a)/iw,bottom:1-(v+b)/ih}
  });
  photo.alt=descr;
  photos.at(-1).push({file, name, descr, x:Math.round(x*9525), y:Math.round(y*9525)});
}
function start(make, colour) {
  photos.push([]);
  return make(colour,{});
}
function fill(s, values) {
  for (const slot of s.layout.placeholders.getAll()) {
    const copy = values[slot.name];
    assert(copy && !copy.endsWith('.'));
    fillLayoutSlot(s,slot,copy);
  }
}
const cover=layout('시음회 표지',{
  Title:role(0,210,1280,286,143,ink,true,'center'),
  Subtitle:role(783,647,453,54,18,ink,true,'right')
});
{
  const s=start(cover,cream);
  place(s,[44,87,608,608],0,[407,467,1850],'자몽 껍질','왼쪽 원 안에 주황빛 자몽 껍질의 작은 돌기들이 보입니다.');
  place(s,[628,25,608,608],0,[2985,689,1782],'자몽 단면','오른쪽 원 안에 반으로 가른 자몽의 붉은 과육과 하얀 속껍질이 보입니다.');
  fill(s,{Title:'두 번의 자몽', Subtitle:'식품관 여름 시음회'});
  label(s,'제안자','음료 스튜디오 여린',44,23,398,66,18);
  notes(s,[
    '(22초) 질문을 던진 뒤 사진 두 장을 왼쪽부터 짚고 잠시 쉰다.',
    '안녕하세요. 음료 스튜디오 여린입니다. 식품관에서 귤을 고르다가 “자몽을 두 번 맛보시겠어요?”라는 말을 들으면 어떤 맛을 기대하실까요?',
    '여린의 새 메뉴, 두 번의 자몽입니다. 자몽 한 종류로 두 잔을 만들어 한 분께 차례로 건넵니다.'
  ],[sources[0]]);
}
function serving(side, colour, order, title, copy, message, sound) {
  const first=side===0;
  const x = first ? 706 : 74;
  const c = first ? 44 : 628;
  const make=layout(first ? '첫 잔의 향' : '두 번째 잔의 맛',{
    Title:role(x-7,183,538,180,86),
    순서:[...role(x,103,496,60,22),'body']
  });
  const s=start(make,colour);
  if(first) {
    place(s,[c,56,608,608],0,[646,676,1472],'첫 잔의 재료','첫 잔에 향을 내는 자몽 껍질을 확대했습니다. 밝은 주황빛 표면에 작은 점이 촘촘합니다.');
  } else {
    place(s,[c,56,608,608],1,[455,272,1680],'두 번째 잔의 재료','주스에 쓰는 자몽 과육을 가까이에서 본 모습입니다. 붉은 과즙이 맺힌 알갱이가 보입니다.');
  }
  fill(s,{Title:title, 순서:order});
  label(s,'시음 순서',String(side+1),c,56,608,569,247,first?ink:cream,false,'center');
  label(s,'음료와 용량',copy,x,380,526,140,29,ink,false);
  label(s,first?'두 잔을 드리는 순서':'시음 질문',message,x,560,537,68,20,ink,true);
  notes(s,sound,[sources[side]]);
}
serving(0,rind,'첫 잔','껍질의 향','자몽 껍질의 향을 우린\n차가운 탄산수 40mL','한 분께 두 잔을 차례로 드립니다.',[
  '(23초) 왼쪽 껍질을 짚는다. 마지막 한마디를 손님께 말하듯 건네고 한 박자 쉰다.',
  '귤을 까고 나면 손끝에 향이 남지요?',
  '첫 잔에서는 자몽으로 그 순간을 떠올려 보셨으면 합니다. 자몽 껍질의 향을 우린 차가운 탄산수 40밀리리터를 내고 이렇게 권합니다.',
  '“한 모금 드시기 전에, 잠깐 향부터 맡아 보세요.”'
]);
serving(1,pulp,'두 번째 잔','과육의 맛','과육을 짜서 만든\n자몽 주스 60mL','주스에서도 첫 잔의 향이 느껴지나요?',[
  '(23초) 오른쪽 과육을 짚는다. 화면 아래의 질문을 건넬 때 청중을 바라본다.',
  '첫 잔을 비우신 분께 이번에는 붉은 과육을 짠 자몽 주스 60밀리리터를 드립니다.',
  '“방금 맡은 향이 주스에서도 느껴지세요?”',
  '한 분께 두 잔을 차례로 드리는 이유가 이 질문에 있습니다. 귤 코너 바로 옆에서 손님과 이런 대화를 나누고 싶습니다.'
]);
const plan=layout('하루 운영 계획',{
  Title:role(48,75,1184,203,82,cream,true,'center'),
  Subtitle:role(85,258,1110,61,22,cream,false,'center')
});
{
  const s=start(plan,ink);
  fill(s,{Title:'12명씩 네 차례',Subtitle:'토요일 하루 정원은 48명입니다'});
  label(s,'장소','귤 코너 옆 무료 시음회',150,30,980,58,20,cream,true,'center');
  for (let i=0; i<4; i++) {
    const x=133+274*i;
    place(s,[x,366,98,98],0,[495,535,1724],(i+1)+'회차 껍질',(i+1)+'회차 첫 잔을 나타내는 주황빛 자몽 껍질입니다.');
    place(s,[x+94,354,98,98],0,[2949,632,1888],(i+1)+'회차 과육',(i+1)+'회차 두 번째 잔을 나타내는 붉은 자몽 단면입니다.');
  }
  label(s,'Panel heading','식품관에 부탁드릴 것',59,514,566,64,23,cream,true,'center');
  label(s,'Panel heading','여린이 준비할 것',655,514,566,64,23,cream,true,'center');
  label(s,'공간','2m 카운터 한 곳과 냉장 공간',45,581,594,77,24,cream,false,'center');
  label(s,'준비물과 진행 인원','재료와 잔, 진행자 두 명',642,581,591,77,24,cream,false,'center');
  notes(s,[
    '(32초) 사진 한 쌍이 한 회다. 네 쌍을 짚은 다음 아래에서 왼쪽과 오른쪽의 역할을 구분해 설명한다.',
    '한 번에 열두 분씩 모시고 토요일 하루 동안 네 차례 운영하겠습니다. 하루 정원은 마흔여덟 분이고, 두 잔 모두 무료입니다.',
    '식품관에는 귤 코너 옆 2미터 카운터 한 곳과 냉장 공간을 부탁드립니다.',
    '재료와 잔은 여린이 가져옵니다. 진행자 두 명이 잔을 건네고 마시는 순서를 안내하겠습니다.'
  ],[sources[0],'하루 시음 정원은 회당 12명에 4회를 곱한 48명입니다.']);
}
const ask=layout('승인 요청',{
  Title:role(245,187,790,223,90,ink,true,'center'),
  Subtitle:role(247,418,786,84,29,ink,true,'center')
});
{
  const s=start(ask,'#FFFFFF');
  place(s,[0,0,308,720],0,[1536,108,1090],'껍질','왼쪽 가장자리에서 주황빛 통자몽의 둥근 껍질이 보입니다.','rect');
  place(s,[972,0,308,720],0,[2701,420,975],'과육','오른쪽 가장자리에서 자몽의 단면과 과육이 보입니다.','rect');
  fill(s,{Title:'토요일 하루',Subtitle:'시음 행사 승인을 부탁드립니다'});
  label(s,'메뉴','두 번의 자몽',321,57,638,65,21,ink,true,'center');
  label(s,'승인 후 협의','날짜와 비용 분담은 승인 후 협의합니다.',296,592,688,65,18,ink,false,'center');
  notes(s,[
    '(20초) 왼쪽 껍질과 오른쪽 과육을 차례로 짚고 한 박자 쉰다.',
    '귤을 고르던 손님께 “자몽을 두 번 맛보시겠어요?” 하고 말을 건네는 일부터 여린이 맡겠습니다.',
    '토요일 하루, 식품관에서 두 번의 자몽 시음회를 열 수 있도록 승인해 주시겠습니까? 날짜와 비용 분담은 승인 후에 함께 정하겠습니다.'
  ],[sources[0]]);
}
assert.equal(photos.length,5);
await fs.mkdir(dest);
await finish(deck,path.join(dest,'author'),{
  explicitTotalSlideCount:5,requiredNativeChartOwnerSlides:[],requiredNativeTableOwnerSlides:[],
  layoutArgs:['--cover-role','cover']
});
const original=path.join(dest,'author','out','deck.pptx');
const candidate=path.join(dest,'candidate.pptx');
const compact=path.join(dest,'compact.pptx');
const run=(prog,args,input)=>execFileSync(prog,args,{input,stdio:['pipe','inherit','inherit']});
run('python3',['tools/compact_media.py',original,compact]);
const fix=String.raw`
import json, posixpath, re, sys
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile
from xml.sax.saxutils import quoteattr
meta, files = json.load(sys.stdin)
base = Path(sys.argv[3])
def read(data):
    root=ET.fromstring(data)
    out=[]
    for pic in root.iterfind('.//{*}pic'):
        pr=pic.find('{*}nvPicPr/{*}cNvPr')
        off=pic.find('{*}spPr/{*}xfrm/{*}off')
        rid=next(v for k,v in pic.find('{*}blipFill/{*}blip').attrib.items() if k.endswith('}embed'))
        out.append((pr,rid,int(off.get('x')),int(off.get('y'))))
    return out
def amended(content, ident, name, descr):
    pattern=r'<p:cNvPr\b(?=[^>]*\bid="'+re.escape(ident)+'")[^>]*>'
    def replace(m):
        tag=m.group()
        for key,value in [('name',name), ('descr',descr)]:
            old=r' '+key+r'="[^"]*"'
            new=' '+key+'='+quoteattr(value)
            if re.search(old,tag):
                tag=re.sub(old,lambda match:new,tag,count=1)
            else:
                tag=tag.replace('<p:cNvPr','<p:cNvPr'+new,1)
        return tag
    updated,count=re.subn(pattern,replace,content)
    assert count==1
    return updated
updates={}
with ZipFile(sys.argv[1]) as src:
    for i,rows in enumerate(meta,1):
        part='ppt/slides/slide%d.xml'%i
        rels=ET.fromstring(src.read('ppt/slides/_rels/slide%d.xml.rels'%i))
        links={e.get('Id'):posixpath.normpath(posixpath.join('ppt/slides',e.get('Target'))).lstrip('/') for e in rels}
        data=src.read(part)
        expected={(row['x'],row['y']):row for row in rows}
        assert len(read(data))==len(expected)
        if not rows: continue
        content=data.decode()
        for props,rid,x,y in read(data):
            row=expected[x,y]
            assert src.read(links[rid])==(base/files[row['file']]).read_bytes()
            content=amended(content,props.get('id'),row['name'],row['descr'])
        updates[part]=content.encode()
        for props,rid,x,y in read(updates[part]):
            assert props.get('descr')==expected[x,y]['descr'] and props.get('name')==expected[x,y]['name']
        a=ET.fromstring(data)
        b=ET.fromstring(updates[part])
        for root in (a,b):
            for props in root.findall('.//{*}pic/{*}nvPicPr/{*}cNvPr'):
                for key in ('name','descr'): props.attrib.pop(key,None)
        assert ET.tostring(a)==ET.tostring(b)
    with ZipFile(sys.argv[2],'x') as dst:
        for entry in src.infolist():
            dst.writestr(entry.filename,updates.get(entry.filename,src.read(entry.filename)),compress_type=entry.compress_type)
    with ZipFile(sys.argv[2]) as dst:
        assert src.namelist()==dst.namelist()
        for part in src.namelist(): assert dst.read(part)==updates.get(part,src.read(part))
`;
run('python3',['-c',fix,compact,candidate,brief],JSON.stringify([photos,files]));
run(process.execPath,['tools/refinalize.mjs',dest,original,family,'12192000,6858000','5','-','-','--review']);
const ppt=path.join(dest,'out','deck.pptx');
run('python3',['tools/render.py',ppt,path.join(dest,'actual')]);
const sha=async p=>createHash('sha256').update(await fs.readFile(p)).digest('hex');
const digest=await sha(ppt);
assert.equal(digest,await sha(candidate));
assert.equal(digest,JSON.parse(await fs.readFile(path.join(dest,'actual','render.json'),'utf8')).sha256);
assert.equal(JSON.parse(await fs.readFile(path.join(dest,'private','checks.json'),'utf8')).finalSha256,digest);
const report=execFileSync('python3',[path.join(kit,'scripts','inspect_deck.py'),ppt,'--json']);
await fs.writeFile(path.join(dest,'private','review.json'),report);
console.log('Verified', digest);
