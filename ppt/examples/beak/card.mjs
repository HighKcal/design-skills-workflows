import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';

const [dest,mode='wish',seat='A8',...rest]=process.argv.slice(2);
assert(dest && !rest.length && /^[A-Z][1-9]$/.test(seat) && ['story','echo','empty','cry','draw','wish','paint'].includes(mode));
const D=await photographicDeck('Yeon Sung',dest,{portrait:true});
const {text,notes,style,photo,layout}=D;
const blob=await fs.readFile(path.join(path.dirname(dest),'art','stub.png'));
assert.equal(createHash('sha256').update(blob).digest('hex'),'a6193e68091246fe150631ed756fc2953a66adaff718d89c4377686055439f3f');
const art={blob,w:941,h:1672,contentType:'image/png'};
const blue='#082876',red='#931516',paper='#FFEEB9';
const s=layout('쫑긋',{})('#821000',{});
photo(s,art,'막을 살짝 열고', '붉은 막 사이로 파란 나무새 쫑긋이 내다본다. 주황 부리에 별이 찍힌 커다란 분홍 표를 물었다.',
 box(0,0,720,1280),[0,0,940.5]);
let count=0;
const put=(v,x,y,w,h,size,align='center',angle=0,color=blue)=>{
 const t=text(s,v+' '+(++count),v,box(x,y,w,h),style(size,color,{alignment:align,verticalAlignment:'middle',wrap:'none'}));
 if(angle)t.rotation=angle;
 return t;
};
// Editable writing lies inside the pink paper or in the folds of the curtain.
const paint=mode==='paint', final=paint||mode==='wish';
const blank=mode==='empty'||mode==='draw'||paint;
if(mode==='story'||mode==='empty'||final){
 put('쫑긋아,',36,54,421,162,97,'left',-8,paper);
 put(paint?'다음에 또 보자!':'이것도 맡아 줘',56,197,370,87,47,'left',-8,paper);
 put(paint?'한 번 더 보고 싶은 장면':'내가 웃음을 터뜨린 순간',155,421,430,69,32,'left');
 if(!blank){
  put('사자가',91,525,492,162,111,'center',-4);
  put('에취!',108,680,455,201,155,'center',5,red);
 }
 if(!paint)put(final?'우리 또 만날 때까지!':'다시 볼 때까지',90,957,498,92,40);
 put(seat,86,1132,74,45,32,'center');
 put(final?'12월 30일':'오늘의 표',300,1132,292,45,25,'right');
}else if(mode==='echo'||mode==='draw'){
 put('나의 앙코르',164,417,337,73,41,'left');
 put(seat,481,414,113,74,39,'right',0,red);
 put('한 번 더 보고 싶은 장면',98,520,483,93,39);
 if(!blank){
  put('사자가',85,648,496,157,107,'center',-5);
  put('에취!',111,797,469,193,146,'center',4,red);
 }
 put('쫑긋아, 다음에 또 보자!',72,1134,532,42,26);
}else{
 put('한 번 더!',37,59,436,177,103,'left',-8,paper);
 put('다시 보고 싶은 장면',160,416,424,77,36,'left');
 put('사자가 재채기할 때',96,555,484,102,53);
 put('에취!',82,681,515,267,192,'center',-6,red);
 put('쫑긋아, 다음에 또 보자!',90,995,492,82,34);
 put('오늘의 표',95,1135,328,41,26,'left');
 put(seat,464,1132,121,44,33,'right');
}
notes(s,[blank?'한 장을 인쇄해 아이가 그리거나 직접 쓸 자리를 비웠다.':'공연을 본 뒤 자기 대답으로 바꿔 쓰는 기념표. 사자가 재채기한 순간을 예로 넣었다.'],['실제 입장권이 아닌 가상의 공연이다. 날짜와 좌석은 예시다. OpenAI ImageGen으로 만든 나무새와 표. 글자는 따로 편집할 수 있다.']);
await D.save(1,{coverRole:'none'});
