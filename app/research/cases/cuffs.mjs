/** Independent interpretation of the issued pattern. No app code or DOM. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../../runs/0011/frozen/brief/request.md',import.meta.url),'utf8');
const rows=[...source.matchAll(/^([1-8]) +([X.]{8})$/gm)];
assert.deepEqual(rows.map(m=>Number(m[1])),[8,7,6,5,4,3,2,1]);
export const motifs=Object.freeze(rows.reverse().map(m=>m[2]));
export const sides=Object.freeze(['L','R']);

export function stitches(hand,number){
  assert.ok(sides.includes(hand) && Number.isInteger(number) && number>=1 && number<=24);
  const index=(number-1)%8;
  const tones=hand==='L'?{'X':'귤','.':'쪽'}:{'X':'쪽','.':'귤'};
  const face=Array.from(motifs[index],symbol=>tones[symbol]).join('');
  const start=Array.from(face).reverse().join('');
  return {number,repeat:Math.ceil(number/8),row:index+1,face,start,round:start.repeat(5)};
}

export function at(hand,done){
  assert.ok(sides.includes(hand) && Number.isInteger(done) && done>=0 && done<=24);
  return {hand,done,next:done===24?null:stitches(hand,done+1)};
}

export function situation(L=7,R=15){
  return {L:at('L',L),R:at('R',R),complete:L===24 && R===24};
}

// A bare hand selects it without changing any count. A suffix records work
// completed or unravelled on that hand, independently of the focused panel.
export function walk(commands){
  let L=7,R=15;
  return [null,...commands].map(command=>{
    if(command!==null){
      assert.ok(/^[LR][+-]?$/.test(command));
      const change=command[1]==='+'?1:command[1]==='-'?-1:0;
      if(command[0]==='L')L+=change;
      else R+=change;
    }
    return {command,...situation(L,R)};
  });
}
export const visit=Object.freeze(['L+','R','R+','L','L-','L-','L+','R']);
// Visit both lower bounds first, then all 24 rows per hand. Finally reopen
// one half of a finished pair without changing its partner.
const many=(n,op)=>Array(n).fill(op);
export const full=Object.freeze([
  ...many(7,'L-'),'R',...many(15,'R-'),'L',
  ...many(24,'L+'),'R',...many(24,'R+'),'R-','R+',
]);
