import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { box, photographicDeck } from './photographs.mjs';
import { quiet } from '../tools/engine.mjs';
const [folder,kind='ask',view='seats',...extra]=process.argv.slice(2);
assert(['seats','numbers'].includes(view));
assert(folder && !extra.length && ['ask','find'].includes(kind));
const family='Noto Serif CJK KR Black';
const deck=await photographicDeck(family,folder);
const {presentation,layout,style,photo,notes,save,text}=deck;
const art={w:1672,h:941,blob:await fs.readFile('examples/row/seats.png'),contentType:'image/png'};
assert.deepEqual([art.blob.readUInt32BE(16),art.blob.readUInt32BE(20)],[art.w,art.h]);
const rows=(await fs.readFile('examples/row/available.csv','utf8')).trim().split(/\r?\n/).slice(1).map(s=>{
 const [letter,nums]=s.split(',');
 return {letter,open:nums.split(' ').map(Number)};
});
assert.equal(rows.map(r=>r.letter).join(''),'ABCDEFGH');
function together(records){
 const runs=[];
 for(const {letter,open} of records)for(const i of open){
   // No triples can start at 5 or 6 because of the aisle.
   if(i<=10&&i!==5&&i!==6&&[i+1,i+2].every(n=>open.includes(n)))runs.push(letter+i);
 }
 return runs;
}
assert.equal(rows.flatMap(row=>row.open).length,36);
assert.deepEqual(together(rows),['F3']);
const cream='#FFE7AC',orange='#FF5935',coal='#190B16',dim='#BE8784',rose='#FFF5DF';
const empty=layout('은막',{});
const type=(p,c)=>style(p,c,{alignment:'center',wrap:'none',verticalAlignment:'middle'});
const tx=(s,key,value,r,pt,c)=>text(s,key,value,box(...r),type(pt,c));
const full=[0,0,1280,720];
let serial=0;
const screen=(s,r,cut,alt)=>photo(s,art,'객석 '+(++serial),alt,box(...r),cut);
const artSource='가상 극장 예시. AI로 만든 포스터 삽화를 사용했다. 실제 객석을 찍은 사진이 아니다.';
const gridSource='별밤극장 가상 3월 8일 19시 회차, 18시 30분 집계. theater.md와 available.csv. 각 열의 6번과 7번 사이에 통로가 있다.';
const stamp=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
let elapsed=0;
function cue(s,sec,...lines){
 const time='['+stamp(elapsed)+'~'+stamp(elapsed+sec)+'] ';
 notes(s,[time+lines[0],...lines.slice(1)],s.images.items.length?[artSource,gridSource]:[gridSource]);
 elapsed+=sec;
}


// One letter per seat. During the question the audience sees numbers in the dark,
// never a picture of C7 attached to C6. Only the reveal has an aisle in the picture.
function photoStage(phase){
 const split=phase==='divide',ask=phase==='guess';
 const s=empty(cream);
 const zoom=1280/art.w;
 const pivot=1013*zoom;
 const half=split?83:0;
 if(ask){
   screen(s,full,[454,0,580],'영화관 불이 꺼졌다. 객석 윤곽만 어렴풋이 보인다.');
 }else if(split){
   screen(s,[0,0,pivot-half,720],[half/zoom,0,1013-half/zoom],'통로 왼쪽으로 붙어 있는 두 자리.');
   screen(s,[pivot+half,0,1280-pivot-half,720],[1013,0,art.w-1013-half/zoom],'통로 건너 오른편으로 떨어진 한 자리.');
   tx(s,'통로','통\n로',[pivot-half,152,half*2,411],85,coal);
 }else{
   screen(s,full,[0,0,art.w],'어두운 객석 사이에 빨간 의자 세 개가 붙어 있다.');
 }
 const xs=[484,839,1194].map((center,i)=>center*zoom+(i===2?half:-half));
 for(const [i,cx] of xs.entries()){
   tx(s,['Title','가운데','오른쪽'][i],'나란히'[i],[cx-128,0,256,254],145,cream);
   if(ask)tx(s,'후보 '+i,'C'+(5+i),[cx-132,240,264,256],116,orange);
   if(split||phase==='last'){
     const id=split?'C'+(5+i):'F'+(3+i);
     tx(s,'좌석 '+i,id,[cx-131,296,262,166],79,rose);
   }
 }
 if(ask)tx(s,'물음','？',[xs[2]+91,45,150,191],108,cream);
 return s;
}

const tables=[];
function map(show){
 const s=empty(coal);
 tx(s,'Title',show?'F열에서 찾았어요':'셋이 나란히 앉을 곳은？',[30,7,1220,104],50,cream);
 const tiles=view==='seats';
 const bevel=tiles?{width:5,style:'solid',fill:coal}:quiet;
 const data=rows.map(({letter,open},index)=>{
   const slots=Array.from({length:12},(_,i)=>open.includes(i+1)?String(i+1):'×');
   return [letter,...slots.slice(0,6),'통로'[index-3]||'',...slots.slice(6),letter];
 });
 const margin=37,span=1280-2*margin,lane=140,edge=62;
 const w=(span-2*edge-lane)/12;
 const tab=s.tables.add({rows:8,columns:15,values:data,...box(margin,125,span,510),
   columnWidths:[edge,...Array(6).fill(w),lane,...Array(6).fill(w),edge]});
 tab.name='별밤극장 빈자리';
 tab.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,
   firstColumn:false,lastColumn:false,totalRow:false};
 for(const [r,line] of data.entries()){
   tab.rows[r].height=510/8;
   for(const [c,label]of line.entries()){
     const cell=tab.getCell(r,c);
     const axis=c===0||c===14, middle=c===7, reserved=label==='×';
     const choice=show&&rows[r].letter==='F'&&c>=3&&c<=5;
     cell.fill=middle?cream:choice?(tiles?'#bf2011':orange):axis||!tiles?coal:reserved?'#2F1521':'#F8CD9A';
     cell.anchor='center';
     cell.margins={left:0,right:0,top:0,bottom:0};
     cell.borders={left:bevel,right:bevel,top:middle?quiet:bevel,bottom:middle?quiet:bevel};
     const size=axis?27:reserved?21:33;
     const fg=axis?orange:middle?coal:choice?(tiles?rose:coal):reserved?dim:tiles?coal:cream;
     cell.text.style=type(size,fg);
   }
 }
 tables.push(presentation.slides.items.length);
 tx(s,'좌석 기호','번호가 보이는 곳은 빈자리예요. ×는 이미 팔린 자리예요.',[36,645,1208,58],24,cream);
 return s;
}

const steps={
 title:()=>cue(photoStage('title'),11,'“별밤극장에 친구 셋이 왔어요.”','[화면의 세 글자를 차례대로 짚는다.]','“같은 줄에 꼭 붙어 앉고 싶대요.”','[2초 기다린다.]'),
 guess:()=>cue(photoStage('guess'),13,'“씨 열 오 번, 육 번, 칠 번. 번호만 보고 셋이 붙어 앉을지 알 수 있을까요?”','[4초 기다려 답을 듣는다.]'),
 divide:()=>cue(photoStage('divide'),12,'[먼저 2초 동안 여백을 보여 준다.]','“육 번과 칠 번 사이로 사람이 다녀요. 한 친구만 건너편에 앉아야 해요.”'),
 puzzle:()=>cue(map(false),22,'“번호가 보이는 곳이 빈자리예요. 같은 줄에서 셋이 꼭 붙어 앉을 곳을 찾아보세요.”','[10초 기다린다. 답을 가리키지 않는다.]'),
 solve:()=>cue(map(true),13,'“에프 열에 삼 번, 사 번, 오 번이 비어 있어요.”','[강조한 세 자리를 하나씩 짚어 보인다.]','“셋 사이를 가르는 통로도 없죠?”','[2초 기다린다.]'),
 last:()=>cue(photoStage('last'),9,'“이제 세 친구가 나란히 앉을 수 있겠죠?”','[3초 동안 글자와 자리 번호를 차례로 짚는다.]')
};
const list=kind==='find'?['title','puzzle','guess','divide','solve','last']:['title','guess','divide','puzzle','solve','last'];
for(const part of list)steps[part]();
assert.equal(elapsed,80);

await save(6,{tables});
