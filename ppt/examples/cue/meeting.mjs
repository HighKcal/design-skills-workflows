import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {box,photographicDeck} from '../photographs.mjs';
const [dest,order='turn']=process.argv.slice(2);
assert(['turn','near'].includes(order));
const root=path.resolve(path.dirname(dest));
const seen=JSON.parse(await fs.readFile(path.join(root,'measure.json'),'utf8'));
const {layout,text,photo,style,notes,save}=await photographicDeck('Gowun Batang',dest);
const pink='#FFA2CE',paper='#FFE8EF',black='#11010C',wine='#A70B4B',letter='#FFF4EB';
const cut=async (file,w,h)=>({blob:await fs.readFile(file),w,h,contentType:'image/png'});
const lead=await cut(new URL('./lift.png',import.meta.url),1672,941);
const proof={};
for(const key of ['first','ready','typo']){
 proof[key]=await cut(path.join(root,key,'actual/views/0001.png'),1280,2276);
}
const note='가상 무용단 North Window Dance의 포스터로 시험했다. OpenAI ImageGen으로 만든 공연 이미지.';
const records='audition.py로 해당 TTF의 문자 목록을 확인했다. evidence.py로 132 pt 제목과 Ubuntu, LibreOfficeDev 26.8에서 출력한 PDF의 글꼴을 대조했다.';
const first=seen.first.family,missing=seen.first.missing[0].letter;
const spare=seen.first.printed[3].split('-')[0].replace('NotoSans','Noto Sans');
const t=(s,n,v,x,y,w,h,p,c=letter,alignment='left')=>text(s,n,v,box(x,y,w,h),style(p,c,{alignment,wrap:'none',verticalAlignment:'middle'}));
const mid=(s,n,v,x,y,w,h,p,c=letter)=>t(s,n,v,x-w/2,y-h/2,w,h,p,c,'center');
const shot=(id,bg=black)=>layout(id,{})(bg,{});
function poster(s,name,key,x,y,h){
 const desc=key==='first'?'Instrument Serif로 지정했으나 Ộ 한 글자가 대체된 첫 시안.':'제목 전체를 고운바탕으로 조판한 교정본.';
 photo(s,proof[key],name,desc,box(x,y,h*1280/2276,h),[0,0,1280]);
}
function line(s,name,key,x,y,w){
 const desc=seen[key].title+'의 제목 출력. '+(key==='first'?'해당 출력에서 Ộ는 '+spare+'.':key==='ready'?'승인한 제목.':'점이 빠진 시험용 원고.');
 photo(s,proof[key],name,desc,box(x,y,w,w*448/1280),[0,122,1280]);
}
function open(){
 const s=shot('활자 리허설');
 photo(s,lead,'첫 등장','장밋빛 주름이 무용수의 옆모습을 감싼다.',box(0,0,1280,720),[0,0,1672]);
 t(s,'제목','활자',51,32,549,220,132);
 t(s,'제목 아랫줄','리허설',47,217,620,218,132);
 t(s,'제안','공연 포스터 세 편의 글꼴 점검안',57,550,680,79,26,pink);
 notes(s,['포스터를 조판하기 전에 제목과 글꼴 파일을 먼저 맞춰 보면 어떨까요? 다음 세 편에 이 검사를 써 볼지 정하려고 합니다. 오늘은 가상의 무용단 포스터로 보여 드릴게요.'],[note]);
}
function question(){
 const s=shot('첫 출력',paper);
 poster(s,'출력 첫 장','first',1280-720*1280/2276,0,720);
 t(s,'질문 첫 줄','이 제목에는 글꼴이',55,154,790,132,56,black);
 t(s,'질문 둘째 줄','몇 가지 보이나요?',55,266,798,132,56,black);
 t(s,'지시','지정한 글꼴은 '+first+' 하나입니다.',59,541,785,92,25,wine);
 notes(s,['공연 제목은 하노이입니다. 오른쪽 위의 다섯 글자에 글꼴을 하나만 지정했어요. 몇 가지로 보이세요?','제목을 살필 때까지 4초 기다린다.'],[note,records]);
}
function fault(){
 const s=shot('첫 제목 확대');
 line(s,'첫 제목','first',0,125,1280);
 mid(s,'제목',missing+' 한 글자만 다른 글꼴로 나왔습니다',640,68,1208,105,38,pink);
 mid(s,'지정한 글꼴',first,466,620,570,83,29);
 mid(s,'대체 글꼴',spare,866,620,264,83,29,pink);
 notes(s,['끝에서 두 번째 글자를 보세요. 양옆의 글자보다 획이 굵어 보이죠. 이 포스터의 PDF를 열어 글꼴 이름을 확인했더니 저 한 글자만 노토 산스로 나왔습니다.'],[note,records,'first/out/deck.pptx, first/actual/deck.pdf. 나머지 네 글자는 Instrument Serif. 다른 기기에서 대체될 글꼴은 달라질 수 있다.']);
}
function inspect(){
 const s=shot('조판 전 검사',pink);
 mid(s,'찾지 못한 글자',missing,319,321,596,598,350,black);
 mid(s,'검사 결과','찾지 못한 글자',318,645,540,84,28,black);
 t(s,'검사한 글꼴',first+'에',616,85,630,114,49,black);
 t(s,'판독',missing+'가 없습니다',618,187,616,121,53,black);
 t(s,'원고','제목 '+seen.first.title+'의 다섯 글자를',624,419,614,80,27,black);
 t(s,'대조','조판 전에 글꼴 파일의 문자 목록과',624,481,635,80,27,black);
 t(s,'대조 계속','대조했습니다.',624,543,606,80,27,black);
 notes(s,['승인된 제목과 실제로 쓸 글꼴 파일을 검사기에 넣었습니다. 제목에 있는 문자를 하나씩 파일의 목록에서 찾습니다. 이 파일에서 찾지 못한 문자는 바로 이 글자 하나였습니다.'],[records,'InstrumentSerif-Regular.ttf, U+1ED8. 글꼴의 문자 목록만을 대조한다. 글자의 모양과 조합 결과까지 예측하지 않는다.']);
}
function clean(){
 const s=shot('교정한 제목');
 mid(s,'제목','포스터 전체를 고운바탕으로 바꿨습니다',640,68,1190,106,39,pink);
 line(s,'교정한 제목','ready',0,125,1280);
 mid(s,'확인','다섯 글자가 모두 고운바탕으로 나왔습니다.',640,616,1180,97,28);
 notes(s,['이번 시안은 포스터 전체를 고운바탕으로 바꿨습니다. 제목 크기는 그대로입니다. 파일에 다섯 글자가 모두 있었고, 교정본에서도 모두 같은 글꼴입니다.','제목을 3초 그대로 보여 준다.'],[note,records,'ready. 고운바탕은 Gowun Batang Regular.']);
}
function second(){
 const s=shot('다시 입력한 원고');
 mid(s,'질문','이대로 인쇄해도 될까요?',640,68,1195,106,39,pink);
 if(order==='near'){
  line(s,'먼저 본 원고','ready',0,211,640);
  line(s,'다시 쓴 원고','typo',640,211,640);
  mid(s,'첫 줄','승인 원고',320,502,498,86,27);
  mid(s,'두 번째 줄','다시 입력한 제목',960,502,554,86,27);
 }else{
  line(s,'다시 쓴 원고','typo',0,125,1280);
 }
 mid(s,'결과','다시 입력한 다섯 글자도 모두 고운바탕에 있습니다.',640,620,1193,101,27);
 notes(s,['같은 글꼴로 제목을 다시 입력했습니다. 이번에도 검사기가 못 찾은 글자는 없었습니다. 이대로 인쇄해도 될까요?','관객이 차이를 말할 수 있도록 6초 기다린다.'],[note,records,'typo는 잘못 입력한 별도 시험 원고다. 실제 공연 홍보에 쓰지 않는다.']);
}
function dot(){
 const s=shot('아래 점',paper);
 mid(s,'승인한 한 글자','Ộ',308,267,527,514,285,wine);
 mid(s,'잘못 입력한 글자','Ô',972,267,525,514,285,black);
 mid(s,'왼쪽 설명','승인 원고   '+seen.ready.title,307,521,589,75,26,wine);
 mid(s,'오른쪽 설명','다시 쓴 제목   '+seen.typo.title,969,521,589,75,26,black);
 mid(s,'판단','글꼴 검사만으로는 이 오타를 못 찾습니다.',640,637,1203,103,36,black);
 notes(s,['다시 친 제목에서 아래 점이 빠졌습니다. 고운바탕에는 두 글자가 다 있으니 검사 결과는 같습니다. 어느 쪽이 승인된 표기인지는 원고와 맞춰야 합니다.'],[records,'U+1ED8과 U+00D4. 무용단에서 승인한 글자는 Ộ이다.']);
}
function close(){
 const s=shot('시범 적용');
 poster(s,'승인한 포스터','ready',1280-720*1280/2276,0,720);
 t(s,'결정','세 편에 먼저 써 봅시다',52,33,808,130,45);
 t(s,'교정 전','조판 담당',57,180,773,63,23,pink);
 t(s,'입력','승인된 제목과 글꼴 파일을 검사한 뒤',57,234,792,68,27);
 t(s,'출력','교정 PDF의 실제 글꼴을 확인합니다.',57,292,793,69,27);
 t(s,'출력 뒤','편집자',57,397,761,62,23,pink);
 t(s,'원고 대조','승인 원고와 최종 PDF를 한 자씩 대조합니다.',57,449,807,69,26);
 t(s,'이후','검사가 놓친 글꼴 대체와 추가 작업 시간을 기록합니다.',57,604,815,81,21);
 notes(s,['오늘은 세 편의 시범 적용만 승인해 주세요. 조판 담당이 제목에 쓸 글꼴을 검사하고 교정 PDF에서 확인합니다. 글꼴을 바꿀 때는 지면을 다시 승인받습니다. 편집자는 표기를 최종 대조합니다.','세 편이 끝나면 미리 찾아낸 글자, 교정 때 처음 발견한 대체 글꼴, 더 든 시간을 보고 계속 쓸지 정하겠습니다.'],[note,'시범 조건은 가상 의뢰에 대한 제안이다. 실제 절감 시간이나 비용을 측정하지 않았다.']);
}
open();question();fault();inspect();clean();second();dot();close();
await save(8);
