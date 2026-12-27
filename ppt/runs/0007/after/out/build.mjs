import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [dest,inputs,resources]=process.argv.slice(2).map(p=>path.resolve(p));
const {createDeck,box,finish,defineLayoutSlot,fillLayoutSlot}=await import(path.resolve('tools/engine.mjs'));
const F='Noto Serif CJK KR', red='#8E152D', dark='#440C20', cream='#FFFADA', white='#FFFFFF';
const deck=createDeck(F);
const {presentation,style,notes}=deck;
// 두 도판의 구도는 각 좌표계의 비율로 저장하고 사진은 원본 바이트를 유지한다.
const G=[await fs.readFile(path.join(inputs,'grapefruit.jpg')),4352,2304], C=[await fs.readFile(path.join(inputs,'close.jpg')),2592,2592];
const captions = [];
const photo=(page,src,px,py,sw,position,alt,shape='rect')=>{
  const [blob,w,h]=src, sh=sw*position.height/position.width;
  const crop={left:px/w,top:py/h,right:1-(px+sw)/w,bottom:1-(py+sh)/h};
  assert(Object.values(crop).every(v=>v>=0&&v<1));
  const image=page.images.add({blob,contentType:'image/jpeg',position,fit:'cover',crop,alt,geometry:shape});
  captions.push(alt);
  return image;
};
function joined(page,x,y,h) {
  const w=h*.525;
  photo(page,G,1158-2122*.525,140,2122*.525,box(x-w,y,w,h),'왼쪽 절반에는 통자몽의 주황빛 껍질이 보입니다.');
  photo(page,G,3305,425,1827*.525,box(x,y,w,h),'오른쪽 절반에는 가른 자몽의 붉은 과육이 보입니다.');
}
const fmt=(pt,c=red,bold=false,alignment='center',extra={})=>style(pt,c,{bold,alignment,wrap:'none',verticalAlignment:'middle',...extra});
const slot=(x,y,w,h,...args)=>[box(x,y,w,h),fmt(...args)];
function layout(name,items){
 const master=presentation.masters.items.at(-1), base=presentation.layouts.add(name);base.setParentLayoutId(master.id);
 const roles=Object.entries(items).map(([name,[position,style,type]],index)=>defineLayoutSlot(base,{name,type:type??(name==='Title'?'title':name==='Subtitle'?'subtitle':'body'),index,position,style,bodySubtitle:false}));
 return (bg,values,background=()=>{})=>{
  const page=presentation.slides.add({layoutId:base.id});page.background.fill=bg;
  background(page);
  for(const r of roles){const value=values[r.name];if(value!=null){assert(!(/^(Title|Subtitle)$/.test(r.name)&&value.endsWith('.')));fillLayoutSlot(page,r,value)}}
  return page;
 }
}
const fruitSource='원재료 사진은 Evan-Amos의 Grapefruit-Whole-&-Split입니다. 퍼블릭 도메인. https://commons.wikimedia.org/wiki/File:Grapefruit-Whole-%26-Split.jpg';
const pulpSource='원재료 사진은 Photos Public Domain의 Grapefruit free입니다. CC0 1.0. https://commons.wikimedia.org/wiki/File:Grapefruit_free.jpg';
const plan='여린, 「백화점 식품관의 여름 시음회 제안」 중 시음 순서와 제공량.';
const offer='여린, 「백화점 식품관의 여름 시음회 제안」 중 운영 조건과 승인 요청.';
const cover=layout('여름 시음회',{
 Title:slot(308,242,664,214,82,red,true),
 주최:slot(326,42,628,90,21,red,true),
 Subtitle:slot(326,592,628,76,21,red)
});
const front=cover(white,{Title:'두 번의 자몽',주최:'음료 스튜디오 여린',Subtitle:'백화점 식품관 여름 시음회 제안'},s=>{
 photo(s,G,1309,111,951,box(0,0,314,720),'화면 왼쪽에서 통자몽의 주황빛 껍질이 가운데로 둥글게 들어옵니다.');
 photo(s,G,2340,437,803,box(966,0,314,720),'오른쪽에는 가른 자몽의 붉은 과육이 보입니다. 흰 속껍질이 둥근 가장자리를 감쌉니다.');
});
notes(front,[
 '안녕하세요. 음료 스튜디오 여린입니다. 이번 여름, 식품관에서 귤을 고르던 손님에게 저희가 이렇게 말을 건네 보려고 합니다.',
 '“손님, 자몽은 어디부터 맛보세요?”',
 '두 쪽을 번갈아 짚고 2초 기다린다. 시작한 지 18초가 되면 넘긴다.'
],['여린, 「백화점 식품관의 여름 시음회 제안」 중 메뉴 소개.',fruitSource]);

const pour=layout('두 잔의 순서',{
 순서:slot(48,57,1184,73,26,dark,true),
 Title:slot(30,167,1220,255,134,dark,true),
 메뉴:slot(40,444,1200,78,29,dark,true),
 용량:slot(40,549,1200,95,38,dark)
});
const first=pour(white,{순서:'첫 잔',Title:'껍질의 향',메뉴:'자몽 껍질을 우린 차가운 탄산수',용량:'40mL'},s=>
 photo(s,G,323,680,1680,box(0,0,1280,720),'통자몽의 주황빛 겉껍질을 확대했습니다. 표면에 작은 점들이 촘촘히 보입니다.'));
notes(first,[
 '껍질 사진을 보여 주며 2초 기다린다.',
 '귤을 깔 때를 떠올려 보세요. 한 조각을 입에 넣기도 전에 손끝에서 향이 나죠. 자몽의 그 첫 순간을 잔에 담고 싶었습니다. 그래서 껍질 향을 우린 차가운 탄산수 40밀리리터를 먼저 건넵니다.',
 '첫 잔을 건네듯 손을 내밀고 잠시 쉰다. 여기까지 43초.'
],[plan,fruitSource]);
const second=pour(white,{순서:'두 번째 잔',Title:'과육의 맛',메뉴:'과육을 짜서 만든 자몽 주스',용량:'60mL'},s=>
 photo(s,C,792,740,1304,box(0,0,1280,720),'가른 자몽의 붉은 과육을 확대한 사진입니다. 과즙이 맺힌 알갱이가 빛납니다.'));
for(const field of second.placeholders.items) field.text.color=cream;
notes(second,[
 '붉은 과육으로 바뀐 화면을 2초 보여 준다.',
 '첫 잔의 향이 아직 남아 있을 때, 같은 손님께 두 번째 잔을 드립니다. 이번에는 과육을 짠 자몽 주스 60밀리리터입니다.',
 '손님이 한 모금 드시면 이렇게 여쭤보려고 합니다. “아까 맡은 향이 주스에서도 나나요?”',
 '한 박자 쉬고 다음 장으로 넘긴다. 여기까지 1분 8초.'
],[plan,pulpSource]);
const count=layout('하루 시음 인원',{
 Title:slot(24,27,1232,100,40,red,true),
 회당:slot(38,239,360,74,24,red),
 인원:slot(38,313,360,129,60,red,true),
 기간:slot(882,239,360,74,24,red),
 횟수:slot(882,313,360,129,60,red,true),
 안내:slot(36,584,1208,86,24,red)
});
const service=count(white,{
 Title:'한 분께 두 잔을 차례로 드립니다',회당:'한 번에',인원:'12명씩',기간:'하루에',횟수:'네 번',
 안내:'총 48명이 무료로 시음할 수 있습니다.'
},s=>joined(s,640,137,440));
notes(service,[
 '가운데 자몽의 껍질에서 과육 쪽으로 천천히 짚는다.',
 '이렇게 두 잔이 한 분 몫입니다. 진행자가 먼저 탄산수를 건네고, 그분이 마시면 이어서 주스를 드립니다. 한 번에 열두 분씩, 하루에 네 번 손님을 모시겠습니다. 마흔여덟 분 모두 무료로 참여하실 수 있습니다.',
 '인원을 읽을 시간을 두고 넘긴다. 여기까지 1분 32초.'
],[offer,'하루 시음 정원은 한 회 12명에 4회를 곱한 48명입니다.',fruitSource]);
const request=layout('행사 승인',{
 Title:slot(30,30,1220,190,98,cream,true),
 Subtitle:slot(36,229,1208,74,32,cream),
 공간:slot(34,381,598,63,25,cream,true),
 식품관:slot(34,453,598,66,23,cream),
 진행:slot(648,381,598,63,25,cream,true),
 여린:slot(648,453,598,66,23,cream),
 협의:slot(58,589,1164,76,19,cream)
});
const close=request(red,{
 Title:'토요일 하루',Subtitle:'‘두 번의 자몽’ 시음회를 승인해 주시겠습니까?',
 공간:'식품관에 부탁드립니다',식품관:'2m 카운터 한 곳과 냉장 공간',
 진행:'여린이 준비합니다',여린:'재료와 잔, 진행자 두 명',
 협의:'행사 날짜와 비용 분담은 승인 후 협의합니다.'
});
notes(close,[
 '식품관에는 2미터 카운터 한 곳과 냉장 공간을 부탁드립니다. 재료와 잔은 여린이 챙기고 진행자 두 명이 현장을 맡겠습니다.',
 '날짜와 비용 분담은 승인 후에 함께 정하겠습니다. 올여름, 토요일 하루만 귤 코너 옆에서 이 두 잔을 선보여도 될까요?',
 '바이어를 바라보고 답을 기다린다. 전체 2분.'
],[offer]);
await fs.mkdir(dest);
const original=path.join(dest,'author');
await finish(deck,original,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});
const source=path.join(original,'out','deck.pptx');
const run=(exe,...args)=>execFileSync(exe,args,{encoding:'utf8',maxBuffer:16*1024*1024});
const py=(...args)=>run('python3',...args);
const pictureTool=path.join(resources,'scripts','picture_text.py');
let sourceForDescriptions=source;
const candidate=path.join(dest,'candidate.pptx');
const duplicate=py('-c',`import sys,zipfile,hashlib
with zipfile.ZipFile(sys.argv[1]) as z:
 media=[hashlib.sha256(z.read(n)).digest() for n in z.namelist() if n.startswith('ppt/media/')]
 print(len(media)-len(set(media)))`,source).trim();
if(+duplicate>0){
 sourceForDescriptions=path.join(original,'private','shared.pptx');
 console.log(py('tools/compact_media.py',source,sourceForDescriptions).trim());
}
const pictures=pptx=>JSON.parse(py(pictureTool,pptx));
const fields=pictures(sourceForDescriptions);
assert.equal(fields.pictures.length,captions.length);
if(fields.pictures.some((p,i)=>p.description!==captions[i])){
 fields.pictures.forEach((p,i)=>p.description=captions[i]);
 const file=path.join(original,'private','descriptions.json');
 await fs.writeFile(file,JSON.stringify(fields,null,2));
 console.log(py(pictureTool,sourceForDescriptions,'--descriptions',file,'--save-as',candidate).trim());
}else await fs.copyFile(sourceForDescriptions,candidate);
run(process.execPath,'tools/refinalize.mjs',dest,source,F,'12192000,6858000','5','-','-','--review');
const final=path.join(dest,'out','deck.pptx');
const reopened=pictures(final);
assert.deepEqual(reopened.pictures,fields.pictures);
assert.equal(reopened.sha256,pictures(candidate).sha256);
console.log(py('tools/render.py',final,path.join(dest,'actual')).trim());
const rendered=JSON.parse(await fs.readFile(path.join(dest,'actual','render.json'),'utf8'));
assert.equal(reopened.sha256,rendered.sha256);
assert.equal(rendered.slides.length,5);
const checks=JSON.parse(await fs.readFile(path.join(dest,'private','checks.json'),'utf8'));
assert.equal(checks.finalSha256,rendered.sha256);
assert.equal(checks.presentationLayout.finding_count,0);
