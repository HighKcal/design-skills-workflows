import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { photographicDeck, box } from './photographs.mjs';

const [destination, variant = 'poster', moment = '1830', ...extra] = process.argv.slice(2);
assert(['1830','1831'].includes(moment));
const later=moment==='1831', time=later?'18시 31분':'18시 30분';
assert(destination && !extra.length && ['poster', 'map'].includes(variant));
const family = variant === 'poster' ? 'Noto Serif CJK KR' : 'Noto Sans CJK KR';
const deck = await photographicDeck(family, destination);
const { layout, text, photo, style, notes, save } = deck;

const raw = (await fs.readFile('examples/row/available.csv', 'utf8')).trim().split(/\r?\n/);
assert.equal(raw.shift(), 'row,available');
const rows = raw.map(line => {
  const [row, values] = line.split(',');
  const numbers = values.split(' ').map(Number);
  if(later && row==='F'){
    assert(numbers.includes(4));
    numbers.splice(numbers.indexOf(4),1);
  }
  if(later && row==='D'){
    numbers.push(8);
    numbers.sort((a,b)=>a-b);
  }
  assert(numbers.every((n,i) => Number.isInteger(n) && n >= 1 && n <= 12 && (!i || n > numbers[i-1])));
  return { row, numbers, halves: [numbers.filter(n => n <= 6), numbers.filter(n => n > 6)] };
});
assert.equal(rows.map(r => r.row).join(''), 'ABCDEFGH');
const count = rows.reduce((sum,r) => sum + r.numbers.length, 0);
// Break at the aisle before looking for a run. C5 and C6 are together, C7 is across the aisle.
assert.equal(count,36);
const runs = rows.flatMap(({row,halves}) => halves.flatMap((side,half) =>
  side.filter(n => side.includes(n+1) && side.includes(n+2))
      .map(start => ({row,half,start}))));
assert.deepEqual(runs, later ? [{row:'D',half:1,start:8}] : [{row:'F',half:0,start:3}]);
const [group] = runs;
const trio = [group.start, group.start+1, group.start+2];
const blob = await fs.readFile('examples/row/seats.png');
const original = {blob, w:blob.readUInt32BE(16), h:blob.readUInt32BE(20), contentType:'image/png'};
assert.deepEqual([original.w,original.h], [1672,941]);

const ink = '#1D0B13', paper = '#FFF3D5', gold = '#FFBD6B';
const gap = { style:'solid', fill:'none', width:0 };
const edge = (top, bottom, left=gap, right=gap) => ({ left, right, top, bottom });
const type = (pt,color=paper,bold=false,alignment='center') =>
  style(pt, color, { alignment, bold, verticalAlignment:'middle', wrap:'none' });
const title = '세 분이세요?';
const panel = variant === 'poster' ? box(226,70,828,145) : box(24,76,526,123);
const page = layout(variant === 'poster' ? '별밤극장 빈자리' : '별밤극장 좌석도',
                    { Title:[panel,type(variant === 'poster' ? 79 : 60, paper, true)] });
assert(!title.endsWith('.'));
const slide = page(ink, {Title:title});

function label(name, words, frame, ...args) {
  if (['Title','Subtitle','Panel heading'].includes(name)) assert(!words.endsWith('.'));
  return text(slide,name,words,frame,type(...args));
}

// The three backrests are the only intended image/text overlap carrying seat numbers.
// Both crops use unmodified source bytes and preserve the drawing's aspect ratio.
function seats(frame, pt) {
  const scale = Math.max(frame.width / original.w, frame.height / original.h);
  const x = (original.w - frame.width / scale)/2, y = (original.h - frame.height / scale)/2;
  photo(slide,original,'세 자리','관객 사이의 빨간 의자 세 개가 나란히 비어 있는 가상의 극장 그림.',
        frame,[x,y,frame.width/scale]);
  const width = frame.width > 600 ? 200 : 134;
  const height = frame.width > 600 ? 115 : 80;
  trio.forEach((n,i) => {
    const cx = frame.left + (486 + i*350 - x)*scale;
    const cy = frame.top + (493 - y)*scale;
    label(group.row+'열 '+n+'번', group.row+n, box(cx-width/2,cy-height/2,width,height),pt,paper,true);
  });
}

function nativeTable(name,left,top,widths,heights,values,format) {
  const sum = a => a.reduce((x,y) => x+y);
  const table = slide.tables.add({left,top, width:sum(widths), height:sum(heights),
    rows:heights.length,columns:widths.length,columnWidths:widths,values});
  table.name=name;
  table.styleOptions={ headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,
    lastColumn:false,totalRow:false };
  heights.forEach((height,i) => {
    table.rows[i].height=height;
    widths.forEach((_,j) => {
      const cell=table.getCell(i,j);
      const [size,fg,bold,bg,borders]=format(i,j);
      cell.fill=bg;
      cell.borders=borders;
      cell.anchor='center';
      cell.margins={top:0,bottom:0,left:0,right:0};
      cell.text.style=type(size,fg,bold);
    });
  });
  return table;
}

if (variant === 'poster') {
  // The dark outer strips of the original illustration hold the two editable lists.
  seats(box(0,0,1280,720),57);
  label('상영 회차','별밤극장     3월 8일 19시 상영',box(230,24,820,44),19,gold,true);
  label('객석 안내','여기 세 자리가 나란히 비었어요.',box(218,213,844,50),21,paper,true);
  const line={width:1,style:'solid',fill:'#793935'};
  for (const half of [0,1]) {
    const left=half ? 1074 : 19;
    const name=half ? '오른쪽 빈자리' : '왼쪽 빈자리';
    label('Panel heading',name,box(left-7,56,201,48),21,gold,true);
    const values=[['열',half ? '7~12번' : '1~6번'],
      ...rows.map(({row,halves}) => [row,halves[half].join(', ')])];
    const list=nativeTable(name,left,122,[48,139],[46,...rows.map(()=>55)],values,(i,j) => {
      // Mark the row heading only. Its list may contain another, separate seat.
      const pick = i>0 && j===0 && rows[i-1].row===group.row && half===group.half;
      const size = i && j && rows[i-1].halves[half].length>3 ? 17 : 20;
      return [!i ? 16 : j ? size : 19,pick ? paper : !i || !j ? gold : paper,
        !!i,pick ? '#B92512' : '#190C11/92',edge(line,line)];
    });
    if(half===group.half){
      const index=rows.findIndex(r=>r.row===group.row)+1;
      list.getCell(index,1).text.get(trio.join(', ')).color='#FF754B';
    }
  }
  label('통로 위치','맨 앞은 A열, 6번과 7번 사이는 통로예요.',box(208,598,864,44),18,paper,true);
  label('확인 시각',time+' 기준     빈자리 '+count+'석     가상 영화관 예시',box(232,645,816,48),15,gold,true);
} else {
  seats(box(0,286,574,434),32);
  label('영화관','별밤극장     3월 8일 19시 상영',box(24,24,526,45),18,gold,true);
  label('빈자리 안내','여기 세 자리가 나란히 비었어요.',box(18,212,538,45),20,paper,true);
  const widths=[36,...Array(6).fill(45),55,...Array(6).fill(45),36];
  const start=588, width=widths.reduce((x,y)=>x+y);
  label('예매 현황','빈자리 '+count+'석',box(start,24,264,45),20,paper,true,'left');
  label('확인 시각',time+' 기준',box(start+width-298,24,298,45),17,paper,false,'right');
  label('Panel heading','스크린',box(start,79,width,44),18,gold,true);
  const number=j => j<7 ? j : j-1;
  const values=rows.map(({row,numbers},i) => widths.map((_,j) => {
    if (j===0 || j===14) return row;
    if (j===7) return i ? '' : '통\n로';
    return numbers.includes(number(j)) ? String(number(j)) : '×';
  }));
  const border={style:'solid',width:5,fill:ink};
  const table=nativeTable('빈자리와 예매한 자리',start,137,widths,Array(8).fill(55),values,(i,j)=>{
    const isLabel=j===0 || j===14 || j===7;
    const pick=!isLabel && rows[i].row===group.row && trio.includes(number(j));
    const free=values[i][j]!=='×';
    return [j===7 ? 15 : isLabel || free ? 18 : 15,
      isLabel ? gold : pick ? paper : free ? ink : '#BB9192',true,
      isLabel ? ink : pick ? '#C72A11' : free ? paper : '#41212B',
      edge(border,border,border,border)];
  });
  table.merge({startRow:0,endRow:7,startColumn:7,endColumn:7});
  label('좌석 범례','숫자는 빈자리, ×는 예매 완료',box(start,597,width,59),17,paper,true);
  label('가상 안내','가상 영화관 예시',box(start,656,width,30),13,gold);
}
notes(slide,[],[
  '별밤극장 가상 교육 자료, theater.md. 상영 시각, 확인 시각, 좌석 번호와 통로의 위치.',
  '별밤극장 빈자리 목록, available.csv A2:B9. '+(later?'18시 31분 가정. F4가 팔리고 D8이 취소됐다. ':'18시 30분 기준. ')+'총 '+count+'석이 비어 있다. 통로를 기준으로 나누면 세 자리가 연속으로 빈 곳은 '+group.row+'열 '+trio[0]+'번부터 '+trio[2]+'번까지 한 곳이다.',
  '세 자리 그림, seats.png. 이 예시를 위해 AI로 만든 장면.'
]);
await save(1,{tables:[1],coverRole:'none'});
