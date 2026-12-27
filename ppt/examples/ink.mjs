// A live reading demonstration in Korean. The projector shows editable words.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {box,createDeck,finish,quiet} from '../tools/engine.mjs';

const [directory,mode] = process.argv.slice(2);
assert(!mode || ['--spot','--grid','--proof','--short'].includes(mode));
const dest = path.resolve(directory);
assert(dest.startsWith(path.resolve('.work') + path.sep));
const proof=mode==='--proof', studyCopy=proof||['--grid','--spot'].includes(mode);
const serial=!mode || mode==='--spot';
const family='Noto Sans CJK KR', deck=createDeck(family);
const {text,style,layout,chart,notes}=deck;
const lemon='#FFE324',royal='#183BF2',blue='#4385FF',night='#0C0B12',cream='#FFFCEC';
const start=(name,color)=>layout(name,{})(color,{});
const paper='J. R. Stroop (1935). Studies of interference in serial verbal reactions, Experiment II, pp. 649–651, Table III. https://psychclassics.yorku.ca/Stroop/';
const stage='한글 두 색 시연은 새로 구성했다. 참여와 관찰 중 고를 수 있다. 시간을 재거나 개인의 능력을 평가하지 않는다.';
const word=(s,name,copy,bounds,pt,color=cream,align='left',bold=true,opts={})=>{
  if(['Title','Subtitle','Panel heading'].includes(name)) assert(!copy.trim().endsWith('.'));
  return text(s,name,copy,box(...bounds),style(pt,color,{
    bold,wrap:'none',alignment:align,verticalAlignment:'middle',...opts
  }));
};
const ink=w=>w==='파랑'?blue:lemon;
function poster(first,script){
  const bg=first?lemon:royal,fg=first?royal:lemon;
  const s=start(first?'입장':'퇴장',bg);
  // The vertical vowels in 지 and 마 deliberately join in the published lockup.
  word(s,'Title','읽지',[30,5,676,345],245,fg);
  word(s,'문장의 뒷부분','마세요',[54,proof?324:274,1192,385],245,fg,'right');
  const question=studyCopy?'무슨 색인가요?':'글자는 무슨 색인가요?';
  word(s,'과학의 밤',first?'과학의 밤':question,
    first||studyCopy?[726,38,488,87]:[653,38,570,87],first||studyCopy?38:34,fg,'right');
  notes(s,[script],[stage]);
}
function prompt(colour,script){
  const s=start(colour?'무슨 색':'무슨 말',night);
  word(s,'Title',colour?'무슨 색인가요?':'무슨 말인가요?',[40,33,1200,114],54,cream,'center');
  word(s,'낱말','파랑',[20,129,1240,520],399,lemon,'center');
  notes(s,[script],[stage,'화면에 보이는 낱말은 파랑, 그 글자의 실제 잉크는 노랑이다.']);
}
const reading=['파랑','파랑','노랑','노랑','파랑','노랑'];
const answer =['노랑','파랑','파랑','노랑','노랑','파랑'];
assert.equal(answer.filter((c,i)=>c===reading[i]).length,2);
function array(reveal,script){
  const s=start(reveal?'확인':'도전',night);
  const before=serial?'방금 본 여섯 낱말':studyCopy?'한 줄씩 잉크색만 말해 보세요':'한 줄씩 잉크색만 속으로 답하세요';
  word(s,'Title',reveal?(studyCopy?'잉크색과 글자를 맞추면':'색은 그대로, 바뀐 낱말은 네 개'):before,
    [33,17,1214,113],43,cream,'center');
  const words=reveal?answer:reading;
  for (const [i,c] of words.entries()){
    const row=Math.floor(i/3),col=i%3;
    word(s,(i+1)+'번째 낱말',c,[18+417*col,128+262*row,409,248],
      145,ink(answer[i]),'center');
  }
  notes(s,[script],[stage,'위부터 한 줄씩 잉크색을 확인한다. '+answer.slice(0,3).join(' · ')+' / '+answer.slice(3).join(' · ')+' 순서다.']);
}
function squares(script){
  const s=start('낱말이 없는 조건',night);
  word(s,'Title','글자를 빼면 색만 남아요',[33,17,1214,113],43,cream,'center');
  for (const [i,c] of answer.entries()) {
    // U+25A0 is a type specimen here. Read the ink of each printed square.
    word(s,(i+1)+'번째 색','■',[18+417*(i%3),128+262*Math.floor(i/3),409,248],145,ink(c),'center');
  }
  notes(s,[script],[stage,paper,
    '예시의 네모 여섯 개는 원 실험의 조건을 설명하려고 배치했다. 원 실험 용지의 전재가 아니다. 잉크색은 '+answer.join(', ')+' 순이다.']);
}
function study(script){
  const s=start('원문 비교',cream);
  const a=63.3,b=110.3;
  assert.equal(b-a,47);
  word(s,'Title','스트룹 효과',[49,26,640,85],38,night);
  word(s,'연구','1935년 실험 Ⅱ',[779,34,443,73],26,night,'right');
  word(s,'차이',(b-a)+'초 더',[34,104,647,213],126,royal);
  word(s,'설명',studyCopy?'낱말의 뜻이 잉크색과\n다르면 생기는 지연':
    '색 100개를 부를 때\n네모와 낱말의 차이',[694,129,539,173],35,night);
  chart(s,'bar',{
    position:box(34,317,960,283),hasLegend:false,titlePlacement:'none',
    categories:['뜻과 다른 잉크색','네모에 칠한 색'],
    series:[{name:'색 100개를 말하는 시간(초)',values:[b,a],valuesFormatCode:'0.0',fill:royal,line:quiet,
      points:[{idx:0,fill:royal,line:quiet},{idx:1,fill:night,line:quiet}]}],
    chartFill:cream,chartLine:quiet,plotAreaFill:cream,plotAreaLine:quiet,
    barOptions:{direction:'bar',grouping:'clustered',varyColors:false,gapWidth:32},
    xAxis:{visible:true,tickLabelPosition:'low',line:quiet,majorGridlines:null,minorGridlines:null,
      textStyle:{typeface:family,fontSize:'21pt',bold:true,fill:night}},
    yAxis:{min:0,max:115,visible:false,line:quiet,tickLabelPosition:'none',majorGridlines:null,minorGridlines:null},
    dataLabels:{visible:false},
  });
  word(s,'네모의 시간',a+'초',[985,350,242,84],38,night,'right');
  word(s,'낱말의 시간',b+'초',[985,480,242,84],38,royal,'right');
  word(s,'기준','학생 100명이 색 100개를 말한 평균 시간입니다. 고치지 않은 오류를 반영했습니다.',
    [53,608,1194,80],20,night,'left',false);
  notes(s,[script],[paper,
    '원 실험은 네모의 색과 그 색을 뜻하지 않는 낱말의 잉크색을 부르는 두 조건을 비교했다. 두 집단의 실시 순서는 반대였다. 평균은 오류 보정 후 63.3초와 110.3초다. 차이 47.0초는 100개에 대한 집단 평균이다. 오늘 객석에서 측정한 수치가 아니다. 오른쪽의 시간과 강조한 차이는 편집 가능한 본문이다. 차트와 함께 확인한다.']);
}
poster(true,'[0:00~0:17] [3초 조용히 제목을 보여 준다] “혹시 벌써 읽으셨나요? 같은 글자를 보고 두 질문에 답해 봅시다.”');
prompt(false,'[0:17~0:30] “무슨 말인가요? 가운데 낱말을 속으로 읽어 보세요.” [4초 기다린다]');
prompt(true,'[0:30~0:44] “무슨 색인가요? 글자에 칠한 색을 속으로 말해 보세요.” [4초 기다린다]');
{
  const s=start('한 낱말에 두 답',night);
  word(s,'Title','읽은 말',[32,92,592,126],43,cream,'center');
  word(s,'잉크의 이름','잉크색',[660,92,592,126],43,cream,'center');
  word(s,'낱말','파랑',[23,208,606,353],198,blue,'center');
  word(s,'색 이름','노랑',[650,208,606,353],198,lemon,'center');
  notes(s,['[0:44~1:08] “파랑이라고 쓴 노란 글씨였어요. 어느 말이 먼저 떠올랐나요?” [2초 쉰다] “이제 잉크색만 속으로 말해요. 구별하기 어려우면 글을 읽고 제가 부르는 색과 비교해요.”'],[stage]);
}
if(serial) {
  for(const [i,c] of reading.entries()){
    const s=start('한 낱말 '+(i+1),night);
    word(s,'Title',studyCopy?'잉크색만 말해 보세요':'잉크색만 속으로 답하세요',[40,30,1200,116],44,cream,'center');
    word(s,'낱말',c,[20,129,1240,520],399,ink(answer[i]),'center');
    const from=68+i*3;
    notes(s,['[1:'+String(from-60).padStart(2,'0')+'~1:'+String(from-57).padStart(2,'0')+'] [2초 혼자 답한 뒤 진행자가 읽는다] “'+answer[i]+'.”'],[stage]);
  }
}else{
  array(false,'[1:08~1:26] “왼쪽 위에서 시작해 한 줄씩 잉크색만 속으로 말해 보세요.” [9초 처음부터 끝까지 눈으로 읽게 한다]');
}
if(!mode) array(false,'[1:26~1:35] “방금 본 여섯 낱말을 모아 봤어요.” [3초 두 줄을 본다]');
array(true,(!mode?'[1:35~1:54] ':'[1:26~1:45] ')+'“노랑, 파랑, 파랑. 노랑, 노랑, 파랑.” [3초 각자 대조한다] “잉크색은 그대로 뒀어요. 여러분의 답도 같았나요?”');
if(!studyCopy) squares((!mode?'[1:54~2:06] ':'[1:45~1:57] ')+'“글자가 사라졌어요. 같은 여섯 색을 다시 불러 볼까요?” [4초 기다린다]');
study((!mode?'[2:06~2:39] ':studyCopy?'[1:45~2:23] ':'[1:57~2:30] ')+'“단어를 읽는 습관이 색을 말하는 일을 방해할 수 있어요.” [2초 위쪽 막대를 짚는다] “스트룹은 색칠한 네모와, 뜻과 색이 어긋난 낱말만 모은 경우를 비교했어요. 낱말 쪽에서 백 개에 평균 사십칠 초가 더 걸렸어요. 우리 기록은 아니에요.”');
poster(false,(!mode?'[2:39~3:00] ':studyCopy?'[2:23~2:45] ':'[2:30~2:51] ')+'“아까 제목도 색을 입고 있었어요. 이 글자는 무슨 색인가요?” [4초 기다린다] “처음엔 파랑, 지금은 노랑입니다. 그런데 문장은 또 읽히죠.”');
const count=deck.presentation.slides.items.length;
assert.equal(count,!mode?15:serial?13:studyCopy?8:9);
await finish(deck,dest,{explicitTotalSlideCount:count,layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[count-1],
  materializeLiteralChartWorkbooks:true,chartSources:{'ppt/slides/charts/chart1.xml':paper}});
const p=path.join(dest,'out/deck.pptx');
execFileSync('python3',['tools/render.py',p,path.join(dest,'actual')],{stdio:'inherit'});
execFileSync('python3',['tools/check_chart_data.py',p],{stdio:'inherit'});
