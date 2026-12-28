import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box, photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';
const [dest,cut='main']=process.argv.slice(2);
assert(['main','sheet','proof'].includes(cut));
const font='Instrument Serif';
const deck=await photographicDeck(font,dest);
const {text,style,layout,notes,photo,save}=deck;
const src='runs/0022/frozen/brief/';
async function still(file){
  const blob=await fs.readFile(src+file+'.png');
  assert.equal(blob.readUInt32BE(16),1672);
  assert.equal(blob.readUInt32BE(20),941);
  return {blob,w:1672,h:941,contentType:'image/png'};
}
const [basin,vera]=await Promise.all(['basin','vera'].map(still));
const pool='A lone red chair stands on the dry floor of an empty swimming pool, far below a ladder.';
const face='Dappled light falls on Vera’s face and her yellow bathing cap. Her eyes turn down to the right.';
const here='A red plastic chair on pale sunlit tiles casts a long striped shadow.';
const f=(size,col,ital=false,align='left')=>style(size,col,{alignment:align,italic:ital,verticalAlignment:'middle',wrap:'none'});
const put=(s,name,v,r,...type)=>text(s,name,v,box(...r),f(...type));
const open=layout('Low Season',{});
const frames=['Chair','Vera','Pool'];
const credit='Low Season. Fictional film treatment. Original AI stills supplied with the six-second teaser brief.';
let ref=0;
function shot(s,i,rect){
  const frame=box(...rect);
  assert.equal(frame.width*9,frame.height*16);
  // Number 0 hides the pool edge. Its 640 px wide crop still holds every chair leg.
  const area=i===0?[1005,433,640]:[0,0.25,1672];
  return photo(s,i===1?vera:basin,frames[i]+' '+(++ref),[here,face,pool][i],frame,area);
}
function sign(s,images){
  const files=[...new Set(images.map(i=>i===1?'vera.png':'basin.png'))];
  notes(s,[],[credit,...files.map(p=>'From the fictional brief, '+p+'.')]);
}

const beat=['0–2 s','2–4 s','4–6 s'];
const palindrome=[0,1,2,1,0];
const ruby='#AB2317',cream='#FFF4D9',deep='#202E24';
const slate=[354,30,896,504];

function takes(s,colour,type){
 const pairs=[['',...beat],['My cut','Chair','Vera','Pool'],['Alternative','Pool','Vera','Chair']];
 const ledger=s.tables.add({rows:3,columns:4,values:pairs,...box(354,551,896,154),columnWidths:[224,224,224,224]});
 ledger.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 const hair={style:'solid',width:1,fill:type};
 const none={left:quiet,right:quiet,top:quiet,bottom:quiet};
 for(const [i,row] of pairs.entries()){
  ledger.rows[i].height=i===0?44:55;
  for(const [j] of row.entries()){
   const c=ledger.getCell(i,j);
   c.fill='none';c.anchor='center';
   c.text.style=f(i===0?21:i===1?31:24,i===1?colour:type,!j,j===0?'left':'center');
   c.margins={left:0,right:0,top:0,bottom:0};
   c.borders={...none,top:i===1?hair:quiet,bottom:i===0?hair:quiet};
  }
 }
}

function frame(i,bg){
 const idx=palindrome[i];
 const p=bg===cream?ruby:cream;
 const q=bg===cream?deep:cream;
 const s=open(bg);
 const t=(k,v,x,y,w,h,size,c=q,italic=false,align='left')=>put(s,k,v,[x,y,w,h],size,c,italic,align);
 shot(s,idx,slate);
 if(i<3){
  t('Title','Low',30,14,327,175,124,p,true);
  t('Title continuation','Season',29,155,322,146,89,p,true);
  t('Beat',beat[idx],41,427,300,133,75,q);
  t('Instruction','Three stills, two seconds each',354,557,858,102,33,q);
 }else if(i===3){
  t('Header','Vera,',32,21,318,152,103,p,true);
  t('Header 2','again',35,145,315,150,103,p,true);
  t('Replay','Other cut',44,333,294,60,29,p,true);
  t('First','Pool, Vera, chair',44,382,305,60,29);
  t('Beat',beat[idx],41,455,327,104,63,q);
  t('Change','Before, I followed her gaze. Now I search her face.',352,562,889,95,33);
 }else{
  t('Title','I’d start',31,17,320,150,80,p,true);
  t('Title continuation','here',36,127,295,147,95,p,true);
  t('Aside','An ordinary seat.',40,317,307,63,30);
  t('Comment','Such a long way',40,383,296,65,30);
  t('Down','down to sit in it.',40,434,300,67,30);
  t('Action','Three stills. Straight cuts.',39,553,325,59,24);
  t('No words','No sound, titles',40,606,312,55,24);
  t('No movement','or movement.',40,647,300,55,24);
  takes(s,p,q);
 }
 sign(s,[idx]);
}
function feature(bg){
 // The wide view is both the end of one sequence and the beginning of the next.
 for(const i of palindrome.keys())frame(i,bg);
}

function strip(){
 const s=open(cream);
 const ink=deep,hl=ruby;
 const t=(k,w,x,y,b,h,size,c=ink,i=false,a='left')=>put(s,k,w,[x,y,b,h],size,c,i,a);
 t('Title','Low Season',28,2,684,147,96,hl,true);
 t('Direction','Six seconds',678,28,562,62,42,ink,true,'right');
 t('Spec','Three stills. Straight cuts. No sound, titles or movement.',590,94,650,45,24,ink,false,'right');
 for (let i=0;i<3;i++){
  const x=40+i*400;
  shot(s,i,[x,247,400,225]);
  t('Start '+i,beat[i],x+116,174,168,64,35,hl,false,'center');
  t('Return '+i,beat[2-i],x+116,477,168,64,29,ink,false,'center');
 }
 t('My cut','My cut',36,174,147,64,31,hl,true);
 t('Intent','Chair first. I follow her gaze.',39,564,580,95,41,hl);
 t('Alternative','Reverse',36,477,144,64,29,ink,true);
 t('Effect','Pool first. I search her face.',655,564,585,95,41,ink,false,'right');
 sign(s,[0,1,2]);
}

if(cut==='main'){
  feature(cream);
  await save(5,{tables:[5]});
}else if(cut==='sheet'){
  strip();
  await save(1,{coverRole:'none'});
}else{
  // Optional colour proofs with the final typesetting. These are separate from the treatment.
  for(const bg of [ruby,cream,'#002E24'])feature(bg);
  await save(15,{tables:[5,10,15]});
}
