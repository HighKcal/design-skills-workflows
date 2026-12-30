import assert from 'node:assert/strict';
import {photographicDeck, box} from '../../examples/photographs.mjs';

// The reader saw just one of slides 2–9. Do not send the whole file for a first reading.
const [dest] = process.argv.slice(2);
assert(dest && process.argv.length === 3);
const d = await photographicDeck('IBM Plex Sans KR', dest, {portrait:true});
const ink='#051D29', cherry='#881321', paper='#FFF0D8';
const forms = d.layout('인사', {});
let uid=0;
function word(s,txt,x,y,w,h,size,fill,bold=false) {
  d.text(s, '문장 '+(++uid), txt, box(x,y,w,h), d.style(size,fill,{
    alignment:'center', verticalAlignment:'middle', wrap:'none', bold,
  }));
}
const credit = '이 작품을 위해 직접 쓴 글입니다.';
function greeting(out,kind) {
  const s = forms(out?ink:cherry,{});
  const descending = out?[paper,'#F2CD9E','#8FB0B7','#5B8595']:['#FFF7D1','#FFDDAF','#F3997A','#E06D61'];
  const uniform = kind==='same' || kind==='light';
  const starts = kind==='space' ? (out?[127,467,750,987]:[210,425,665,950]) : [124,391,658,925];
  for(let i=0; i<4; i++) {
    const k=out?i:3-i;
    const f=uniform?96:[150,110,77,48][k];
    const x=uniform?174+k*124:100+f*1.15+k*158;
    const mid=uniform?214+i*274:starts[i]+f*.59;
    const w=f*2.82;
    word(s,'안녕',x-w*.5,mid-f*.88,w,f*1.76,f,descending[k],k<2 && kind==='same');
  }
  s.speakerNotes.text=credit;
}

const s = forms(ink,{});
word(s,'첫인사',60,465,600,305,105,paper,true);
s.speakerNotes.text=credit;
for(const kind of ['same','light','step','space']) {
  for(const out of [true,false]) greeting(out,kind);
}
await d.save(9);
