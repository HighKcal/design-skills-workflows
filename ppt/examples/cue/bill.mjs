import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from '../photographs.mjs';
const [dest,cast]=process.argv.slice(2);
assert(['first','ready','typo'].includes(cast));
const family = cast==='first'?'Instrument Serif':'Gowun Batang';
const title = cast==='typo'?'HÀ NÔI':'HÀ NỘI';
const {layout,text,photo,style,notes,save}=await photographicDeck(family,dest,{portrait:true});
const fig={blob:await fs.readFile(new URL('./dance.png',import.meta.url)), w:941,h:1672,contentType:'image/png'};
const cream='#FFF3E9',pink='#FFA4CA';
const s=layout('Evening announcement',{})('#10030C',{});
photo(s,fig,'Dance','A dancer in a magenta dress turns, one foot touching the floor.',box(0,0,720,1280),[0.25,0,940.5]);
const centre=(key,value,y,h,p,c=cream)=>text(s,key,value,box(6,y,708,h),
  style(p,c,{alignment:'center',verticalAlignment:'middle',wrap:'none'}));
centre('Company','North Window Dance',20,58,24,pink);
centre('Performance',title,72,260,132);
centre('Venue and run','16–18 May 2027    River Hall',318,70,24);
notes(s,[],['A fictional studio commission. The campaign image was created with OpenAI ImageGen.',
  'Approved spelling: HÀ NỘI. Selected font: '+family+'.',
  cast==='typo'?'This is a deliberately mistyped control. Do not distribute.':cast==='first'?'Examine the actual font used for Ộ in this proof before replacing the typeface.':'Digital announcement for the fictional North Window Dance.']);
await save(1,{coverRole:'none'});
