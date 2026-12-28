import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';

const [dest,edition='race']=process.argv.slice(2);
assert(['race','starts','finish'].includes(edition));
const d=await photographicDeck('Do Hyeon',dest);
const {layout,text,style,notes,photo,save,chart}=d;
const P=layout('바람제',{});
const black='#151414',rasp='#FD4221',ultra='#153BE3',ivory='#FFF5DE',warm='#FDD052',rose='#FFAABE';
const face=(pt,c,align='left')=>style(pt,c,{alignment:align,wrap:'none',verticalAlignment:'middle'});
const t=(s,key,v,r,pt,c=black,align='left')=>text(s,key,v,box(...r),face(pt,c,align));

const b='runs/0020/frozen/brief/';
const source='바람제 계측실의 가상 기록지. 두 선수가 코스 절반까지 통과한 시각과 결승 시각은 한 경기장 시계로 잰 값이다.';
const art='주황 옷의 윤슬과 파랑 옷의 다온은 이 행사를 위해 AI로 만든 삽화다. 두 사람의 화면 위치는 주행 중 실제 거리 차를 나타내지 않는다.';
const pair=await Promise.all(['orange','blue'].map(async (key,i)=>({blob:await fs.readFile(b+key+'.png'),contentType:'image/png',w:1536,h:1024,name:i?'다온':'윤슬'})));
let n=0;
function ride(s,i,frame,area,alt){
  const src=pair[i];
  return photo(s,src,src.name+' '+ ++n,src.name+alt,box(...frame),area||[0,0,1536]);
}

const data=[[0,62,130],[10,75,136]];
const start=data.map(r=>r[0]),mid=data.map(r=>r[1]),end=data.map(r=>r[2]);
const take=(to,from)=>to.map((v,i)=>v-from[i]);
const trip=take(end,start),front=take(mid,start),back=take(end,mid);
assert.deepEqual([front,back,trip],[[62,65],[68,61],[130,126]]);
const sec=t=>t+'초';
const charts={};
const mute={visible:false,tickLabelPosition:'none',line:quiet,minorGridlines:null,majorGridlines:null};
const refs=[source,art];
const lines=[
  ['0:00~0:10','“바람제 여러분! 주황 윤슬 출발! 경기장 시계 영 초.” [2초 뒷바퀴를 가리킨다.]'],
  ['0:10~0:21','[숫자 1과 뒷바퀴의 0을 짚는다.] “십 초가 흘렀습니다. 파랑 다온, 출발! 시계는 계속 갑니다.” [2초 전체를 보인다.]'],
  ['0:21~0:40','“절반을 지났습니다. 경기장 시계에는 육십이 초와 칠십오 초. 그런데 다온은 십 초 늦게 출발했죠?” [2초 마지막 열을 보여 준다.] “전반은 윤슬이 삼 초 앞섭니다.”'],
  ['0:40~1:04','“윤슬이 결승선을 통과합니다. 백삼십 초! 육 초 뒤에 다온도 도착합니다.” [왼쪽 출발과 오른쪽 도착을 짚는다.] “출발해서 완주까지 덜 걸린 선수, 이름을 외쳐 주세요!” [6초 관중이 답할 때까지 기다린다.]'],
  ['1:04~1:23','[1초 파란 줄의 왼쪽을 가리킨다.] “자, 둘 다 출발을 맞춰 보면, 다온이 이깁니다! 십 초 늦게 출발해서 육 초 늦게 들어왔죠. 다온이 사 초 덜 걸렸습니다!” [2초 바뀐 두 기록을 읽게 한다.]'],
  ['1:23~1:40','[두 후반 기록을 짚는다.] “후반, 윤슬 육십팔 초, 다온 육십일 초! 칠 초를 벌어서 삼 초를 뒤집었죠. 다온의 사 초 차 우승입니다! 두 선수에게 박수!” [2초 박수에 맞춰 마친다.]']
];
let index=0;
function call(s){
  const [time,line]=lines[index++];
  notes(s,['['+time+'] '+line],[...refs,'출발, 중간, 결승 통과 시각은 윤슬 0·62·130초, 다온 10·75·136초다. 같은 코스이며 가장 짧은 시간에 완주한 선수가 이긴다. 두 계측점 사이에서 실제로 추월했는지는 측정하지 않았다.']);
}
const head='바람제    사이클 개인 기록전';
const opening=layout('두 출발',{
  Title:[box(49,91,710,132),face(102,black),'title'],
  Subtitle:[box(54,231,547,67),face(40,black),'subTitle']
});
function startAt(i){
  const colour=i?rose:warm;
  const s=opening(colour,{Title:pair[i].name+' 출발',Subtitle:i?'윤슬보다 10초 늦게':'경기장 시계 0초에'});
  t(s,'대회',head,[54,20,757,78],31);
  const x=418,w=1280-x,f=1.465;
  ride(s,i,[x,8,w,Math.floor(1024/f)],[0,0,w*f],i?'의 뒷바퀴에서 출발 시각 10초를 읽는다.':'의 뒷바퀴가 0초를 가리킨다.');
  // The digit overlaps the opaque rear disc on purpose. Keep the unit inside the zero.
  if(i)t(s,'십의 자리','1',[x-95,321,180,329],291,black,'center');
  t(s,'영','0',[x+84,321,233,329],291,colour,'center');
  t(s,'단위','초',[576,427,80,63],37,colour,'center');
  call(s);
}

function timingTable(s,k,x,y,widths,heights){
  const names=pair.map(p=>p.name);
  const values=k
  ?[['선수','전반','후반','전체'],...names.map((v,i)=>[v,sec(front[i]),sec(back[i]),sec(trip[i])])]
  :[['선수','중간 시각','출발 시각','전반'],...names.map((v,i)=>[v,sec(mid[i]),sec(start[i]),sec(front[i])])];
  const sum=items=>items.reduce((a,b)=>a+b,0);
  const bounds=box(x,y,sum(widths),sum(heights));
  sprintTable(s,values,bounds,widths,heights,2.4,(r,j)=>
      face(!r?23:j===(k?2:3)?39:32,black,j===0?'left':'right'));
}

function sprintTable(s,values,bounds,columnWidths,heights,thickness,cellStyle){
  const tile=s.tables.add({rows:heights.length,columns:columnWidths.length,values,...bounds,columnWidths});
  tile.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
  const band={style:'solid',width:thickness,fill:black};
  for(const [r,row] of values.entries()){
    tile.rows[r].height=heights[r];
    for(const [j] of row.entries()){
      const cell=tile.getCell(r,j);
      cell.fill='none';
      cell.anchor='center';
      cell.margins={top:0,left:0,right:0,bottom:0};
      cell.text.style=cellStyle(r,j);
      cell.borders={top:r===1?band:quiet,right:quiet,bottom:r===0?band:quiet,left:quiet};
    }
  }
}

function part(k){
  const s=P(k?rose:warm);
  t(s,'격차 설명',k?'우승 격차':'전반 격차',[48,9,580,79],44,black);
  const h=t(s,'시간 차',k?'4':'3',[0,42,439,449],454,black,'center');
  t(s,'단위','초',[420,196,154,175],96,black);
  t(s,'구간',k?'후반은 다온':'전반은 윤슬',[597,56,649,137],86);
  t(s,'비교',k?'7초를 벌어 전반의 3초를 뒤집었습니다':'중간 시각에서 출발 시각을 뺍니다',[604,195,628,83],30);
  timingTable(s,k,603,300,[114,167,169,164],[63,91,91]);
  t(s,'결론',k?'다온 우승, 두 선수에게 박수!':'윤슬이 3초 빨랐습니다',[598,578,667,96],42);
  ride(s,k,[55,378,498,332],[0,0,1536],k?'이 후반에 7초를 벌었다.':'이 전반에 3초 앞섰다.');
  // The jersey crosses the bottom of the numeral, with the rider in the foreground.
  h.sendToBack();
  call(s);
}

function bars(answer){
  const bg=black,c=ivory,s=P(bg);
  const cap=answer?'다온의 4초 차 우승':'누가 이겼을까요?';
  t(s,'제목',cap,[47,16,904,125],79,c);
  t(s,'판정 기준',answer?'각자의 출발을 맞추면':'결승은 윤슬이 6초 먼저',[51,142,763,69],37,c);
  t(s,'시계',answer?'달린 시간':'경기장 시계',[804,115,425,86],43,c,'right');
  // The race clock includes a concealed waiting interval. Both slides share 0–140.
  // Text overlays align with the ends. Reposition manually when editing the times.
  const open=(answer?[0,0]:start).toReversed();
  chart(s,'bar',{
      position:box(18,208,1244,391),hasLegend:false,titlePlacement:'none',
      categories:pair.map(p=>p.name).toReversed(),
      series:[
        {name:'출발 전 대기',values:open,valuesFormatCode:'0',fill:bg,line:quiet},
        {name:'달린 시간',values:trip.toReversed(),valuesFormatCode:'0',fill:ultra,line:quiet,
          points:[{idx:0,fill:ultra,line:quiet},{idx:1,fill:rasp,line:quiet}]}
      ],
      barOptions:{direction:'bar',grouping:'stacked',overlap:100,varyColors:false,gapWidth:11},
      chartFill:bg,plotAreaFill:bg,chartLine:quiet,plotAreaLine:quiet,xAxis:mute,yAxis:{...mute,min:0,max:140},
      dataLabels:{visible:false}
  });
  for(const i of [0,1]){
    const y=226+i*183, shift=i&&!answer?86:0;
    t(s,'선수'+i,pair[i].name,[74+shift,y,213,162],68,ivory);
    t(s,'앞'+i,answer?sec(end[i])+' - '+sec(start[i]):'출발 '+sec(start[i]),[281+shift,y+10,335,136],40,ivory,'center');
    t(s,'뒤'+i,answer?sec(trip[i]):'도착 '+sec(end[i]),[578+i*(answer?-34:51),y,538,162],answer?95:69,ivory,'right');
  }
  charts['ppt/slides/charts/chart'+ (answer?2:1) +'.xml']=source+' 윤슬은 130초, 다온은 126초를 달렸다. '+(answer?'둘 다 각자의 출발부터 잰다.':'다온은 출발 전 10초 동안 기다린다.');
  t(s,'관중',answer?'다온이 10초 늦게 출발해 6초 늦게 들어왔습니다':'출발부터 도착까지 덜 걸린 선수가 이깁니다',[49,593,1196,96],37,c);
  call(s);
}

function zero(i,post=0){
  const s=P(i?rose:warm);
  const x=post===1?258:418,w=1280-x;
  t(s,'대회',head,[54,20,757,78],31);
  t(s,'선수',pair[i].name+' 출발',[49,91,720,132],102);
  t(s,'시각',i?'윤슬보다 10초 늦게':'경기장 시계 0초에',[54,231,547,67],40);
  const f=1.465;
  const height=Math.floor(1024/f);
  ride(s,i,[x,8,w,height],[0,0,w*f],post===1?'의 뒷바퀴에 출발 시각 '+sec(start[i])+'가 보인다.':i?' 출발은 10초다. 뒷바퀴와 앞의 숫자 1이 나란하다.':' 출발은 0초다. 큰 뒷바퀴가 0초를 가리킨다.');
  if(post!==1 && i)t(s,'십의 자리','1',[x-120,297,180,350],387,black,'center');
  if(post===1)t(s,'바퀴 속 출발 시각',sec(start[i]),[x+100,375,159,140],51,i?rose:warm,'center');
  if(post===2)t(s,'가득 채운 영','0',[x+102,321,221,324],257,i?rose:warm,'center');
  notes(s,[],refs);
}

function finishLine(){
  const s=P('#FFDF5A');
  t(s,'작은 제목','바람제    가상 판정',[46,18,713,70],26);
  t(s,'핵심','다온이 140초에 들어왔다면?',[44,76,727,83],43);
  // 140 is the clock at the finish, 130 is the elapsed time for both riders.
  ride(s,1,[221,187,490,326],[0,0,1536],'이 결승을 지나는 가상 상황이다. 뒷바퀴 안의 영은 백사십 초의 마지막 자리다.');
  t(s,'백사','14',[36,311,203,180],137,black,'right');
  t(s,'영','0',[266,311,118,180],137,'#FFDF5A','center');
  t(s,'단위','초',[295,361,52,54],17,'#FFDF5A','center');
  t(s,'답','둘 다 130초로 동률입니다',[45,541,672,114],46);
  t(s,'비교','1초에 갈리는 승부',[680,23,552,102],41,black,'right');
  t(s,'전제','윤슬은 0초에 출발해 130초에 도착',[671,113,562,72],25,black,'right');
  const tie=trip[0]+start[1];
  const rows=[['다온 도착','다온 기록','승부'],...[-1,0,1].map(k=>[
      sec(tie+k), sec(tie+k-start[1]), k===0?'동률':k<0?'다온 1초 승':'윤슬 1초 승'
  ])];
  sprintTable(s,rows,box(724,222,507,304),[133,146,228],[76,76,76,76],2,r=>
      face(!r?22:29,r===2?'#1427B7':black,'right'));
  t(s,'시각','다온의 기록은 도착 시각에서',[690,542,542,62],28,black,'right');
  t(s,'출발','출발 시각 10초를 뺀 값입니다',[690,598,542,62],28,black,'right');
  notes(s,['가상 경기 뒤에 건네는 질문이다. 다온이 결승선을 지난 시각만 바꿔 본다. 본 경기의 결승 시각 136초와 완주 기록 126초는 그대로다.'],[...refs,'다온의 가정 시각은 139·140·141초, 각 기록은 129·130·131초다. 윤슬의 기록 130초와 비교했다.']);
}

if(edition==='race'){
  startAt(0);
  startAt(1);
  part(0);
  bars(false);
  bars(true);
  part(1);
  assert.equal(index,6);
  await save(6,{tables:[3,6],charts:[4,5],chartSources:charts});
}else if(edition==='starts'){
  for(const p of [0,1,2]){zero(0,p);zero(1,p)}
  await save(6);
}else{
  finishLine();
  await save(1,{tables:[1],coverRole:'none'});
}
