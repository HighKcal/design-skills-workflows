import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box} from './photographs.mjs';

// Full-resolution originals are embedded unchanged. A row is one editable picture.
async function source(filename,w,h){
 const blob=await fs.readFile('examples/duo/'+filename);
 assert.equal(blob.readUInt32BE(16),w);
 assert.equal(blob.readUInt32BE(20),h);
 return {w,h,filename,blob,contentType:'image/png'};
}
export const pencils=await source('pencils.png',2172,724);
export const dawn=await source('sun.png',1672,941);

const rows=[35,100,164,226,286,344,402,461,518,574,629,686];
const pairs=['파랑과 주황','하늘색과 노랑','청록과 금빛 노랑','짙은 청록과 귤색','초록과 살구색','진초록과 다홍','연두와 빨강','연보라와 진홍','보라와 진분홍','남색과 분홍','검정과 자홍','갈색과 자주색'];

export function shaft(id,cx,cy,width){
 const h=id===0?62:55;
 const height=h*width/pencils.w;
 return {
   frame:box(cx-width/2,cy-height/2,width,height),
   crop:[0,rows[id]-h/2,pencils.w],
   alt:'양끝 색연필 한 자루. 두 색은 '+pairs[id]+'.'
 };
}
