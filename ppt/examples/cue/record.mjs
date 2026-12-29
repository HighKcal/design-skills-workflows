import fs from 'node:fs/promises';
import {quiet} from '../../tools/engine.mjs';
import {box,photographicDeck} from '../photographs.mjs';

const [dest]=process.argv.slice(2);
const {layout,text,photo,style,notes,save}=await photographicDeck('Gowun Batang',dest);
const ink='#17040F',page='#FFEDF1',darkRose='#950639',accent='#FFA5C6';
const s=layout('제작 기록',{})(page,{});
const silk={blob:await fs.readFile(new URL('./dance.png',import.meta.url)),w:941,h:1672,contentType:'image/png'};
photo(s,silk,'무대','바닥을 딛는 발끝 위로 휘감기는 진분홍빛 옷자락.',box(0,0,294,720),[0,754,373]);
const type=(size,color=ink,alignment='left')=>style(size,color,{alignment,wrap:'none',verticalAlignment:'middle'});
const t=(key,v,y,h,p,c=ink)=>text(s,key,v,box(344,y,909,h),type(p,c));
t('제목','활자 리허설 기록지',27,116,49);
t('단계','글꼴 문제를 처음 발견한 단계에 해당 글자를 적습니다.',144,65,23,darkRose);

const rows=[['공연 제목','조판 전','교정 PDF','원고 대조','추가 시간'],
 ['공연 1','','','',''],['공연 2','','','',''],['공연 3','','','','']];
const table=s.tables.add({name:'공연별 점검 기록',values:rows,rows:4,columns:5,
 left:343,top:236,width:887,height:299,columnWidths:[252,125,173,162,175]});
table.name='세 편의 시범 적용 기록';
table.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
const rule={style:'solid',width:1.65,fill:ink};
for(let r=0;r<4;r++){
 table.rows[r].height=r===0?68:77;
 for(let c=0;c<5;c++){
  const cell=table.getCell(r,c);
  cell.borders={top:quiet,left:quiet,right:quiet,bottom:r===0?quiet:rule};
  cell.fill=r===0?ink:page;
  cell.margins={top:0,bottom:0,left:9,right:8};
  cell.text.style=type(21,r===0?(c===1||c===2?accent:page):ink,c===0?'left':'center');
  cell.anchor='center';
 }
}
t('빈칸','검사 전에는 비워 두고, 글꼴 문제가 없으면 ‘없음’으로 적습니다.',539,57,20);
t('판정','원고와 대조해 고쳤으면 ‘수정’, 처음부터 맞으면 ‘일치’로 적습니다.',592,57,20);
t('시간','추가 시간은 두 담당자가 더 쓴 시간을 합해 분 단위로 적습니다.',645,57,20);
notes(s,['각 공연의 제목으로 첫 칸을 바꾸세요. 조판 전 검사에서 빠진 글자를 찾으면 두 번째 칸에, 교정 PDF에서 처음 발견한 글꼴 대체는 세 번째 칸에 해당 글자를 씁니다.','문제가 없으면 ‘없음’, 아직 확인하지 않았다면 빈칸으로 둡니다. 긴 제목이나 여러 글자가 넘치면 행을 늘리거나 별도 장에 옮겨 적습니다.','글꼴 변경 시 지면을 다시 승인받고, 표기를 고친 뒤에는 최종 대조를 반복하고 기록은 ‘수정’으로 남깁니다. 추가 시간은 실제로 더 쓴 시간만 기록합니다.'],['세 편의 가상 시범 적용을 위한 빈 표. OpenAI ImageGen으로 만든 공연 이미지.']);
await save(1,{tables:[1],coverRole:'none'});
