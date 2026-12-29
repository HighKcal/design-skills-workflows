// Fixed pages and speaker copy. The guest designer supplies only slide 3.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {box,photographicDeck}=await import(pathToFileURL(path.resolve('examples/photographs.mjs')));

export async function show(dest,compose){
 const name='Bagel Fat One';
 const {layout,photo,text,style,notes,save}=await photographicDeck(name,dest);
 const sheet={blob:await fs.readFile(new URL('frogs.png',import.meta.url)),w:1254,h:1254,contentType:'image/png'};
 const frames={red:[22,102,558,461],green:[669,102,557,461],blue:[21,716,548,463],leap:[571,669,675,551]};
 const alts={
  red:'하트와 별이 그려진 빨간 장난감 개구리가 오른쪽을 보고 웅크렸다.',
  green:'옆구리에 노란 별이 있는 초록 장난감 개구리가 오른쪽을 보고 웅크렸다.',
  blue:'노란 동그라미가 있는 파란 장난감 개구리가 오른쪽을 보고 웅크렸다.',
  leap:'노란 별이 있는 초록 장난감 개구리가 뒷다리를 쭉 펴고 오른쪽으로 뛰고 있다.',
 };
 const cream='#FFF5DA',navy='#1C1545',pink='#FF9BC6',sun='#FEDB32';
 const source='가족 무대 「폴짝!」의 가상 장난감 놀이. 삽화는 이 무대를 위해 ImageGen으로 만든 frogs.png 원본의 일부다.';
 const voice=[
  ['[0:00~0:08]','“깡통 개구리 사진관이 열렸어요. 누가 왔을까요?”'],
  ['[0:08~0:22]','“빨강, 초록, 파랑. 손님은 몇 마리죠?”','[3초 동안 대답을 기다린다.]','“세 마리! 초록이부터 찍어 볼게요.”'],
  ['[0:22~0:43]','[3초 동안 화면만 보게 한다.]','“찰칵은 몇 번, 초록이가 뛴 건 몇 번일까요?”','[3초 동안 대답을 기다린다.]','“찰칵, 찰칵, 찰칵. 한 번 뛰는 동안 사진은 세 장이나 찍혔네요.”'],
  ['[0:43~1:00]','“이번엔 다섯 장! 초록이가 뛸 때마다 손뼉을 쳐요.”','[4초 동안 왼쪽부터 사진을 하나씩 짚는다.]','“짝, 짝! 두 번 뛰었어요. 바쁘다, 초록아!”'],
 ];
 const face=(pt,c,alignment='center')=>style(pt,c,{alignment,verticalAlignment:'middle',wrap:'none'});
 const put=(s,k,key,left,top,width,crop=frames[key],alt=alts[key])=>{
   const [x,y,w,h]=crop;
   assert(w>0&&h>0);
   return photo(s,sheet,k,alt,box(left,top,width,width*h/w),[x,y,w]);
 };
 const top=(k,bg,v,r,pt,c)=>layout(k,{Title:[box(...r),face(pt,c)]})(bg,{Title:v});
 const a=top('폴짝!',sun,'폴짝!',[19,46,611,383],174,navy);
 put(a,'뛰는 초록이','leap',477,38,792);
 notes(a,voice[0],[source]);
 const b=top('사진관 손님',cream,'몇 마리일까요?',[65,37,1150,187],91,navy);
 for(const [i,key] of ['red','green','blue'].entries())put(b,'손님 '+(i+1),key,34+i*414,290,380);
 notes(b,voice[1],[source,'한순간에 함께 온 장난감 셋.']);
 if(compose){
   const s=layout('초록이의 사진',{})(cream,{});
   await compose({s,text,style,box,face,put,frames,alts,name,cream,navy,pink,sun});
   notes(s,voice[2],[source,'초록이 한 마리의 사진 세 장. 차례대로 웅크림, 공중, 착지.']);
 }
 const d=top('손뼉 놀이',pink,'이번엔 몇 번 뛰었을까요?',[34,64,1212,164],70,navy);
 for(const [i,key] of ['green','leap','green','leap','green'].entries())
   put(d,'사진 '+(i+1),key,12+i*254,340,240);
 notes(d,voice[3],[source,'초록이 한 마리의 연속 사진 다섯 장. 공중에 있는 두 장은 서로 다른 두 번의 점프다.']);
 return save(compose?4:3);
}
