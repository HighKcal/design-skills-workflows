import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';
const [dest,mode='night',...rest]=process.argv.slice(2);
assert(dest && !rest.length && [
 'night','glove','blank','run','saunter','pass','still','carry','tie','aside','hush',
 'satin','double','single','ajar','add'
].includes(mode));
const hashes={
  "coat": "697be419733fb276ba4cc125d104b18bb07052430175bb02993b5ab1ab7901a2",
  "shut": "cee52daeaea0ee539e05bbcad2159eca40a4a369a5c93b663dfa63657bd199cc",
  "touch": "67608dfb6759ae9d91f7cb23131ba707069c1c0933d20cc5cde4b436b46e7b65",
  "open": "ca8ef6a7918d8c53b572564f70fa2e4f908c481787e864a75228ffc369b9ff37",
  "turn": "05a7ef381ff29a394c0c3aa28e996c9feff37580f0e2b46ef71e195efcfc9366",
  "match": "779c231b3e615aad124ba2c05c13a6ec75d82bd7f9f8dd540d701a76c422086d",
  "edge": "227976939969ceda276f21f2dc5b5c7258e3578d20ae99571934bdcd7ab537f6",
  "give": "e2baedb1f45376e5caa77ed1c54eec7bdd876ac0d959788913ecb9d131f51c38",
  "fade": "15172f69afc1fead5f29e585b0d6abc6150244d2dae049f7e19d2ad3f596da37"
};

const D=await photographicDeck('Instrument Serif',dest,{portrait:true});
const {layout,notes,photo,style,text}=D;
const stage=layout('At the opera',{});
const wine='#2B0608', bone='#FFEED4';
const full=[0,0,720,1280];
const fixed=[155,0,705.375];
const stock={}, shots=new Map();
let counter=0;
function page(bg=wine){const s=stage(bg,{});shots.set(s,[]);return s}
const number=()=>++counter;
function word(s,body,x,y,w,h,pt,italic=false,color=bone,align='center'){
 return text(s,body+' '+number(),body,box(x,y,w,h),style(pt,color,{alignment:align,italic,verticalAlignment:'middle',wrap:'none'}));
}
function image(s,k,alt,crop=fixed,frame=full){
 shots.get(s).push(k);
 return photo(s,stock[k],k+' '+number(),alt,box(...frame),crop);
}
const details={
 shut:'Closed green claim tag with its ring uppermost and a small brass tab on the lower left.',
 touch:'A fingertip touches the small brass tab on the left of the closed tag.',
 edge:'The cover has moved right, revealing part of a black mark on ivory.',
 turn:'The fingertip has moved right with the green cover. The ring and the uncovered ivory plate point up. A black crescent has appeared.',
 open:'A glossy black crescent on ivory, clear of the green cover.',
 give:'A white glove catches the brass ring. The guest still holds the tag at the bottom.',
 fade:'Only the white glove holds the open tag. The guest has let go.',
 match:'An open tag held below a camel coat. Its black crescent matches a smaller one hanging from the hanger.',
 coat:'A camel coat with a black crescent on the tag hanging from its hanger.'
};
for(const name of Object.keys(details)){
 const raw=['shut','touch','turn','open','coat'].includes(name)?'research/series13/tag/brief':path.join(path.dirname(dest),'art');
 const blob=await fs.readFile(path.join(raw,name+'.png'));
 assert.equal(createHash('sha256').update(blob).digest('hex'),hashes[name],name);
 stock[name]={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'}
}
function frame(k,view=fixed){const s=page();image(s,k,details[k],view);return s;}

function opening(){
 const s=frame('shut',[153,0,705.375]);
 word(s,'Interval',8,400,704,278,166,true);
 word(s,'At the coat check',151,693,354,99,33);
}
function raise(k='edge'){
 const s=frame(k);
 word(s,'Your',487,609,224,119,66);
 word(s,'turn.',482,714,232,137,67,true);
}
function spot(){
 const s=frame('open',[233,445,448]);
 word(s,'Show the',164,617,387,105,57,false,wine);
 word(s,'attendant',164,706,387,107,57,false,wine);
 word(s,'your symbol.',162,815,405,123,55,true,wine);
}
function push(k){
 const s=frame(k);
 word(s,'Push',490,599,218,129,68);
 word(s,'right.',477,717,234,147,72,true);
}
function hands(withLine){
 const s=frame('give',[0,0,940.5]);
 if(withLine){
  word(s,'Return',408,958,293,120,58);
  word(s,'the tag.',394,1060,310,144,68,true);
 }
}
function part(withLine){
 const s=frame('fade',[0,0,940.5]);
 if(withLine)word(s,'Good night.',18,1043,684,204,112,true);
}

function ticket(s,twin=false){
 const top=1107;
 if(twin){
  word(s,'Same symbol,',19,top,331,1280-top,45,false,bone,'right');
  word(s,'same coat.',367,top,332,1280-top,53,true,bone,'left');
 }else{
  word(s,'Show the attendant',7,top,396,1280-top,39,false,bone,'right');
  word(s,'your symbol.',416,top,293,1280-top,40,true,bone,'left');
 }
}
function match(cut){
 if(cut==='film'||cut==='aside'){
  const x=cut==='film'?426:410;
  const s=frame('match',[0,0,940.5]);
  word(s,'Same symbol,',x,1078,x===426?282:290,74,x===426?38:39);
  word(s,'same coat.',x,1154,x===426?282:294,92,x===426?48:50,true);
 }else if(cut==='hush'){
  const s=page();
  image(s,'match',details.match,[0,169,940.5],[0,0,720,920]);
  word(s,'Same symbol,',15,912,690,156,61);
  word(s,'same coat.',12,1041,696,173,86,true);
 }else{
  const s=page();
  image(s,'match',details.match,[0,96,940.5],[0,0,720,1107]);
  ticket(s,true);
 }
}
// Keep the moons on the hanger and on the previous close-up at nearly the same height.
function mark(cut){
 const s=page();
 if(cut==='run'){
  image(s,'turn',details.turn,[155,0,705.375],[0,0,720,1107]);
 }else if(cut==='hush'){
  image(s,'open',details.open,[237,692-321*432/720,432],[0,0,720,920]);
  word(s,'Show the attendant',15,912,690,156,61);
  word(s,'your symbol.',12,1041,696,173,86,true);
  return;
 }else{
  image(s,'open',details.open,[217,692-351*472/720,472],[0,0,720,1107]);
 }
 ticket(s);
}
function narrow(){
 const s=page(bone);
 const ink=wine;
 image(s,'shut','Hold the ring above the green cover.',[274,3,433],[0,0,303,414]);
 image(s,'touch','A fingertip meets the brass tab on the left side of the cover.',[169,604,386],[0,420,303,441]);
 image(s,'open','A black crescent next to the open green cover.',[240,425,396],[0,867,303,413]);
 const line=(v,y,pt,it=false)=>word(s,v,340,y,367,101,pt,it,ink,'left');
 line('Keep the ring',89,52);
 line('at the top.',185,62,true);
 line('Push the small',488,48);
 line('brass tab',570,53);
 line('to the right.',662,62,true);
 line('Show the symbol',918,43);
 line('and return',1003,54,true);
 line('the tag.',1094,57,true);
}
function strips(){
  const s=page();
  image(s,'shut','The ring above the leather and the pivot.',[46,0,858],[0,0,720,236]);
  word(s,'Keep the ring at the top.',22,238,676,123,45);
  image(s,'touch','Push the brass tab on the left to the right.',[2,652,941],[0,378,720,246]);
  word(s,'Push the small brass tab',8,632,704,93,44);
  word(s,'to the right.',10,715,700,96,54,true);
  image(s,'turn','The tab on the right and the crescent that has emerged.',[38,539,854],[0,829,720,245]);
  word(s,'Show the symbol',20,1084,680,80,43);
  word(s,'and return the tag.',10,1162,700,91,47,true);
}

// Earlier studies use the same images and words. See studio.md for their viewing order.
function firstCut(){
 const a=frame('shut');
 word(a,'Interval',8,383,704,292,164,true);
 word(a,'At the coat check',45,693,630,96,39);
 const b=frame(mode==='ajar'?'edge':'touch');
 word(b,'Your',492,694,216,105,69);
 word(b,'turn.',486,795,227,128,68,true);
 if(mode==='add')frame('edge');
 frame('turn');
 const c=page();
 image(c,'open',details.open,[237,469,429],[0,0,720,864]);
 word(c,'Show the attendant',18,912,684,116,60);
 word(c,'your symbol.',9,1024,702,171,84,true);
 const s=page();
 if(mode==='single'){
  image(s,'coat',details.coat,[69,428,910],[0,0,720,864]);
  word(s,'Same symbol,',18,912,684,116,60);
  word(s,'same coat.',9,1024,702,171,84,true);
 }else if(mode==='double'){
  image(s,'open',details.open,[24,526,860],[0,0,720,345]);
  word(s,'Same symbol, same coat.',10,356,700,137,50,true);
  image(s,'coat',details.coat,[80,285,870],[0,505,720,775]);
 }else{
  image(s,'match',details.match,[0,0,940.5]);
  word(s,'Same symbol, same coat.',10,541,700,92,44,true);
 }
 strips();
}
if(mode==='pass'){
 narrow();
}else if(['satin','double','single','ajar','add'].includes(mode)){
 firstCut();
}else if(['night','glove','blank'].includes(mode)){
 opening();
 raise('touch');
 push('edge');
 frame('turn');
 spot();
 match('film');
 hands(mode!=='blank');
 if(mode!=='glove')part(mode!=='blank');
}else if(['run','saunter'].includes(mode)){
 opening();
 push('touch');
 frame('edge');
 if(mode==='saunter')frame('turn');
 mark(mode);
 match(mode);
 narrow();
}else{
 opening();
 raise(mode==='carry'||mode==='still'?'touch':'edge');
 if(mode==='carry')frame('edge');
 frame('turn');
 mark(mode);
 match(mode);
 strips();
}

for (const [s,files] of shots) notes(s,[],['Concept for a fictional opera house. Created with OpenAI ImageGen. No venue or physical use test. Small differences in the hardware and leather between pictures. Images: '+files.join(', ')+'.']);
await D.save(shots.size);
