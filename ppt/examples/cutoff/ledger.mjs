// Fictional Runout decision at noon in London, 9 February 2027. All money is USD.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

export const base='runs/0010/frozen/brief/';
const records=(await fs.readFile(base+'sales.csv','utf8')).trim().split(/\r?\n/);
assert.equal(records.shift(),'date,paid_copies,cancelled_copies');
export const days=records.map((line,i)=>{
  const [date,p,c]=line.split(',');
  assert.equal(date, '2027-02-0'+(i+1));
  return {date,paid:Number(p),cancelled:Number(c),net:Number(p)-Number(c)};
});
const total=key=>days.reduce((n,d)=>n+d[key],0);
export const paid=total('paid'), cancelled=total('cancelled'), now=total('net');
export const offers=[{size:400,cost:4080},{size:600,cost:5040}];
export const cash=n=>'$'+n.toLocaleString('en-US');
export function test(n,{size,cost}){
  const receipts=n*16;
  const left=receipts-cost, spare=size-n;
  const minimum=Math.max(Math.ceil(7*size/10),Math.ceil((cost+600)/16));
  return {size,cost,n,receipts,left,spare,minimum,share:(100*n/size).toFixed(1)+'%',
    valid:spare>=0&&n*10>=size*7&&left>=600};
}
export function call(p,c=0){
  assert(Number.isSafeInteger(p)&&Number.isSafeInteger(c)&&p>=c&&c>=0);
  const runs=offers.map(o=>test(p-c,o));
  return {n:p-c,runs,order:runs.find(x=>x.valid)?.size??0};
}
export const ledger=call(paid,cancelled);
export const cutoff=[['Net paid copies','Cutoff rule'],['0–292','Refund all'],['293–400','Press 400'],
  ['401–419','Refund all'],['420–600','Press 600'],['601+','Refund all']];
assert.deepEqual([days.length,paid,cancelled,now],[7,367,25,342]);
assert.deepEqual(ledger.runs.map(r=>[r.minimum,r.left]),[[293,1392],[420,432]]);
// Check the exact copy printed on both slides, including the open upper band.
const bands=cutoff.slice(1).map(([label,action])=>{
 const match=/^(\d+)(?:–(\d+)|\+)$/.exec(label);
 assert(match,label);
 return {min:Number(match[1]),max:match[2]?Number(match[2]):Infinity,action};
});
assert.equal(bands.at(-1).max,Infinity);
for(let i=0;i<=601;i++) {
 const matches=bands.filter(({min,max})=>i>=min&&i<=max);
 assert.equal(matches.length,1);
 const order=call(i).order;
 assert.equal(matches[0].action,order?'Press '+order:'Refund all');
}
assert.deepEqual([23,22,4,3].map(n=>call(423,n).order),[400,0,0,600]);
assert.deepEqual([60,80].map(n=>call(now+n).order),[0,600]);
