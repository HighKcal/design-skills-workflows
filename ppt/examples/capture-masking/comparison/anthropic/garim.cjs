/**
 * Rebuild from a directory containing the supplied six PNG files.
 * Requires pptxgenjs and the supplied pptx skill's scripts/apply_theme.js.
 * SKILL_ROOT, COMMON, BASE and WORK come from the isolated runtime.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const pptxgen = require('pptxgenjs');
const { WORK, BASE, COMMON, SKILL_ROOT } = process.env;
const { applyTheme } = require(path.join(SKILL_ROOT, 'scripts/apply_theme.js'));
const asset = name => path.join(COMMON, 'assets', name + '.png');
const output = path.join(WORK, 'garim.pptx');

const THEME = {
  name: '가림캡처',
  headFontFace: 'Noto Sans CJK KR', bodyFontFace: 'Noto Sans CJK KR',
  colors:{
    dk1:'19162C', lt1:'FFFFFF', dk2:'3D3A53', lt2:'F0ECFE',
    accent1:'5426D4', accent2:'C3ABFF', accent3:'9A98AE',
    accent4:'DFDBF4', accent5:'57546A', accent6:'07051C',
    hlink:'451BC3', folHlink:'471AA7',
  }
};
const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = '가림캡처';
pres.subject = '이미지 속 개인정보를 가리고 결과를 확인하는 방법';
pres.author = '오픈소스기초설계 12팀';
pres.company = '오픈소스기초설계 12팀';
const C = pres.SchemeColor, P = THEME.colors;
const X = .66, right = 13.333333 - X;
const repo = 'https://github.com/HighKcal/capture-masking';
const source = repo + '/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/';
const release = {
  win:repo+'/releases/tag/windows-v0.1.2',
  deb:repo+'/releases/tag/ubuntu-v0.1.2',
  demo:repo+'/blob/main/assets/linux/examples/synthetic.png',
};
const info = [
  { cue: '회의 자료를 보내려는데 담당자 이름과 연락처가 함께 찍힌 상황을 떠올려 보세요. 오픈소스기초설계 12팀이 만든 가림캡처는 화면을 캡처하거나 PNG를 열면 개인정보 후보를 찾아 가려 주는 데스크톱 앱입니다.',
    links: [source+'README.md'] },
  { cue: '왼쪽과 오른쪽은 같은 공개 합성 이미지의 같은 부분입니다. 이름 칸의 홍길동, 전화번호, 이메일, 계정 ID와 본문 속 김하늘을 짚어 주세요. 김하늘은 가려져도 회의 자료를 준비했다는 내용은 읽을 수 있습니다. 오른쪽은 Windows 앱의 결과 미리보기입니다.',
    links: [source+'assets/linux/examples/synthetic.png',source+'docs/images/source-reproduction-windows.png',source+'README.md'] },
  { cue: '오른쪽은 Linux에서 공개 예제를 가린 결과 화면입니다. 기본값은 ON, 완전 자동입니다. 보이게 둘 정보가 있다면 개별 승인으로 바꾸고 해당 항목의 체크만 해제하세요. 복사한 뒤 Ubuntu에서는 다른 앱에 붙여넣기까지 가림캡처를 켜 둡니다. Windows에서 완전 자동으로 직접 캡처하면 정상 완료 시 결과가 한 번 자동 복사됩니다.',
    links: [source+'README.md',source+'docs/images/source-reproduction-linux.png'] },
  { cue: 'RapidOCR로 글자와 위치를 함께 읽어야 이름이나 연락처를 원본 좌표에 연결할 수 있습니다. 한국어 이름 인식 모델과 연락처 및 계정 규칙이 후보를 찾으면 앱은 선택한 영역의 픽셀을 바꿉니다. 원본과 인식 결과는 처리 중 PC의 임시 파일에 남을 수 있습니다. 설치나 최초 실행 때 필요한 구성요소를 받기 위해 인터넷이 필요할 수 있습니다.',
    links: [source+'docs/architecture.md',source+'README.md',source+'docs/installation.md'] },
  { cue: '2026년 11월 14일에 이전 버전 GUI07로 평가한 최종 이미지 결과입니다. 이미지 60장의 개인정보 149개 중 117개는 완전히 가렸고, 19개는 가리지 못했고, 4개는 일부 남았습니다. 따라서 글자가 보인 항목은 23개입니다. 출력이 차단된 이미지 3장에 든 9개는 전체 149개에만 포함했습니다. 0.1.2로는 같은 표본을 다시 평가하지 않았습니다. 공유 전에 결과를 직접 확인해 주세요.',
    links: [source+'docs/evaluation.md'] },
  { cue: '운영체제에 맞는 릴리스에서 실행판과 SHA256SUMS.txt를 받아 해시를 확인하세요. Windows에서는 ZIP을 새 폴더에 모두 풀고 가림캡처.exe를 실행합니다. Ubuntu에서는 DEB 파일을 받은 폴더에서 sudo apt install ./garim-capture_0.1.2-1_amd64.deb 명령으로 설치한 뒤 garim-capture를 실행합니다. 공개 PNG를 열고 0.1.2의 기본 설정에서 이름 두 개와 전화번호, 이메일, 계정 ID가 가려졌는지 확인해 보세요.',
    links: [release.win, release.deb, release.demo, source+'docs/installation.md', source+'docs/qa/runtime-layout.json'] },
];
const notes = info.map(({cue,links})=>cue+'\n\n'+links.join('\n'));
fs.writeFileSync(path.join(BASE,'notes.json'), JSON.stringify(notes,null,2)+'\n');

// The theme tokens on East Asian runs keep Hangul bound to the selected KR face.
const boxes = new Map();
const textProps = (name,x,y,w,h,size,bold,color,options={}) => ({
  x,y,w,h, margin:0, paraSpaceAfter:0, paraSpaceBefore:0,
  objectName:name, align:'left', valign:'middle', lang:'ko-KR', bullet:false,
  fontFace:'+mn-lt', fontSize:size, bold, color, ...options,
});
function field(name,x,y,w,h,size=16,bold=false,color=C.text2,overrides={}) {
  const type = name === '제목' ? 'title' : 'body';
  const opts = textProps(name, x,y,w,h,size,bold,color,{
    fontFace:type==='title'?'+mj-lt':'+mn-lt',name,type,...overrides,
  });
  return {placeholder:{text:name,options:opts}};
}
function makeLayout(title,objects,background={color:C.background1}){
  boxes.set(title,new Map(objects.filter(o=>o.placeholder).map(o=>[o.placeholder.options.name,o.placeholder.options])));
  pres.defineSlideMaster({title,margin:[.5,.6,.5,.6],objects,background});
}
function heading(x=X,w=12,dark=false){
  return [
    field('주제',x,.51,w,.3,14,true,dark?C.accent2:C.accent1),
    field('제목',x,.89,w,.70,36,true,dark?C.background1:C.text1)
  ];
}
function step(n,y,h){
  return [
    field('순서 '+n,X,y,.52,.42,21,true,C.accent1),
    field('단계 '+n,1.31,y,4.77,.42,21,true,C.text1),
    field('설명 '+n,1.31,y+.51,4.79,h,15.6,false,C.text2,{valign:'top',lineSpacingMultiple:1.06}),
  ];
}
function task(n,y,h){
  return [
    field('링크 '+n,6.46,y,6.2,.47,20,true,C.accent1),
    field('지침 '+n,6.46,y+.54,6.2,h,16,false,C.text1,{valign:'top',lineSpacingMultiple:1.1}),
  ];
}
const cover = '표지', pair='두 그림 비교', guide='앱 사용 순서', processLayout='분석 원리', study='가림 결과 차트', links='설치와 실습';
makeLayout(cover,[
  field('주제',X,.59,5.1,.36,15,true,C.accent1),
  field('제목',X-.045,2.22,5.51,1.48,84,true,C.text1),
  field('설명',X,3.81,5.35,.99,19,false,C.text2,{lineSpacingMultiple:1.12}),
  {text:{text:'오픈소스기초설계 12팀',options:{...textProps('프로젝트 팀',X,6.47,4.82,.39,15,true,C.text2),isTextBox:true}}},
],{path:asset('cover')});
const pictureWidth=5.8, originalWidth=730, originalHeight=536;
const imageHeight=pictureWidth*originalHeight/originalWidth;
const leftX=X, rightX=right-pictureWidth;
makeLayout(pair,[
  ...heading(),
  field('설명',X,1.69,12,.35,16),
  field('비교 전',leftX,2.24,5.8,.32,16,true,C.text1),
  field('비교 후',rightX,2.24,5.8,.32,16,true,C.accent1),
  field('첫 번째 이미지',leftX,2.72,pictureWidth,imageHeight,16,false,C.text2,{type:'image'}),
  field('두 번째 이미지',rightX,2.72,pictureWidth,imageHeight,16,false,C.text2,{type:'image'}),
],{color:C.background2});
const screenW = 6.22, screenH=screenW*853/1040;
makeLayout(guide,[
  ...heading(),
  ...step(1,1.99,.72), ...step(2,3.59,1.05), ...step(3,5.54,.78),
  field('앱 화면',right-screenW,1.86,screenW,screenH,16,false,C.text2,{type:'image'}),
]);
makeLayout(processLayout,[
  ...heading(X,5.94,true),
  field('전송 범위',X,1.98,5.72,.97,20,true,C.background2,{lineSpacingMultiple:1.05}),
  ...[3.53,4.73,5.93].flatMap((y,i)=>[
    field('과정 '+(i+1),X,y-.035,1.09,.37,16,true,C.accent2),
    field('처리 '+(i+1),1.96,y,4.49,.79,15.1,false,C.background1,{valign:'top',lineSpacingMultiple:1.08})
  ]),
],{path:asset('chip')});
makeLayout(study,[
  ...heading(),
  field('평가 범위',X,1.77,12,.4,16),
  field('평가 결과',.56,2.63,7.44,3.62,16,false,C.text2,{type:'chart'}),
  field('관찰',8.4,2.98,4.25,.43,20,true,C.text1),
  field('잔존 항목 수',8.35,3.55,4.2,1.23,68,true,C.accent1),
  field('합산 기준',8.4,4.88,4.27,.8,16,false,C.text2,{lineSpacingMultiple:1.1}),
  field('평가 버전',X,6.54,12,.35,14,false,C.accent5)
]);
makeLayout(links,[
  ...heading(6.46,6.21),
  ...task(1,2.17,.72), ...task(2,3.77,.78), ...task(3,5.37,1.04),
],{path:asset('download')});

let currentSection;
function page(layoutName, index, content, section) {
  if (section) {
    currentSection=section;
    pres.addSection({title:section});
  }
  const slide=pres.addSlide({masterName:layoutName,sectionTitle:currentSection});
  const schema=boxes.get(layoutName);
  for(const [key,str] of Object.entries(content)) {
    assert(schema.has(key), layoutName+' / '+key);
    slide.addText(str,{placeholder:key});
  }
  for(const [name,props] of schema) if(['body','title'].includes(props.type)) assert(content[name],name);
  slide.addNotes(notes[index-1]);
  return slide;
}
const run=(text,options={})=>({text,options});
const focus=(text,color=C.accent1)=>run(text,{bold:true,color});
const link=(text,url,tooltip)=>[run(text + ' ↗',{hyperlink:{url,tooltip},color:C.accent1,underline:{style:'sng'}})];

page(cover,1,{
  '주제':'[ Windows · Ubuntu ]',
  '제목':[focus('가림'),run('캡처',{color:C.text1})],
  '설명':'화면을 공유하기 전에 이미지 속\n개인정보를 찾아 가려 주는 데스크톱 앱',
},'가림캡처 소개');

const beforeAfter=page(pair,2,{
  '주제':'[ 공개 합성 예제 ]',
  '제목':[focus('다섯 곳'),run('을 가려도 문장은 읽을 수 있어요',{color:C.text1})],
  '설명':'이름 칸의 홍길동과 문장 속 김하늘, 전화번호, 이메일, 계정 ID를 가렸어요.',
  '비교 전':'가리기 전',
  '비교 후':'가린 뒤',
});
// Native picture crops retain the original files in the presentation. A common
// source rectangle is projected into the Windows preview without re-typesetting.
const src = {x:18,y:108,w:originalWidth,h:originalHeight};
function sourcePicture(name,slot,file,pixW,pixH,left,top,scale,altText,scaleY=scale) {
  const scaleToSlide=pictureWidth/(src.w*scale), verticalScale=imageHeight/(src.h*scaleY);
  beforeAfter.addImage({
    objectName:name, placeholder:slot, path:asset(file), altText,
    w:pixW*scaleToSlide,h:pixH*verticalScale,
    sizing:{type:'crop',x:(left+src.x*scale)*scaleToSlide,y:(top+src.y*scaleY)*verticalScale,w:pictureWidth,h:imageHeight}
  });
}
sourcePicture('합성 PNG 원본','첫 번째 이미지','synthetic',1280,720,0,0,1,'홍길동, 연락처, 이메일, 계정 ID와 본문에 있는 김하늘이 보이는 합성 예제');
sourcePicture('Windows 결과 미리보기','두 번째 이미지','source-reproduction-windows',1040,833,37,262,630/1280,'같은 위치에서 다섯 곳을 가린 결과. 회의 자료를 준비했다는 문장은 남아 있습니다.',358/720);

const use=page(guide,3,{
  '주제':'[ Linux 실행 화면 ]',
  '제목':'가릴 항목을 직접 고를 수도 있어요',
  '순서 1':'01','단계 1':'이미지 가져오기',
  '설명 1':'화면에서 원하는 영역을 캡처하거나\n저장해 둔 PNG 파일을 여세요.',
  '순서 2':'02','단계 2':'가릴 항목 고르기',
  '설명 2':'기본값인 ‘완전 자동’은 찾은 항목을 모두 가려요.\n‘개별 승인’에서는 처음에 모든 항목이 선택돼요.\n남길 항목의 체크를 해제하세요.',
  '순서 3':'03','단계 3':'미리보기 확인 후 복사하기',
  '설명 3':'‘이 이미지 복사’를 눌러 다른 앱에 붙여 넣으세요.\nUbuntu에서는 PNG로도 저장할 수 있어요.',
},'사용 방법과 작동 원리');
use.addImage({
  placeholder:'앱 화면',path:asset('source-reproduction-linux'),w:screenW,h:screenH,
  objectName:'Linux에서 가린 화면',altText:'공개 PNG의 후보 5개를 가린 Linux 실행 화면. 아래에 PNG 저장과 이 이미지 복사 버튼이 보입니다.',
  shadow:{type:'outer',color:P.dk1,opacity:.13,angle:90,offset:1.6,blur:8},
});

page(processLayout,4,{
  '주제':'[ 작동 원리 ]',
  '제목':'내 PC에서 처리해요',
  '전송 범위':'원본 이미지와 인식한 글자를\n외부 분석 서비스에 보내지 않아요.',
  '과정 1':'글자 인식','처리 1':'RapidOCR로 이미지 속 글자와\n각 글자의 위치를 읽어요.',
  '과정 2':'후보 탐지','처리 2':'이름은 한국어 이름 인식 모델로,\n전화번호·이메일·계정 ID는 규칙으로 찾아요.',
  '과정 3':'가림 처리','처리 3':'선택한 영역의 이미지 픽셀을 바꿔\n개인정보를 가려요.',
});

const counts=[117,19,4,9], exposed=counts[1]+counts[2];
assert.equal(counts.reduce((a,b)=>a+b,0),149);
const evaluation=page(study,5,{
  '주제':'[ 최종 이미지 평가 ]',
  '제목':'공유 전에 남은 글자를 확인하세요',
  '평가 범위':'이전 버전 GUI07로 이미지 60장에 담긴 개인정보 149개를 평가했어요.',
  '관찰':'글자가 남은 항목',
  '잔존 항목 수':[focus(String(exposed)),run('개',{color:C.accent1,fontSize:38,bold:true})],
  '합산 기준':'전혀 가리지 못한 19개와\n일부만 가린 4개를 합친 수예요.',
  '평가 버전':'2026년 11월 14일에 평가한 결과예요. 0.1.2에서는 같은 평가를 다시 하지 않았어요.',
},'공유 전 확인과 설치');
evaluation.addChart(pres.ChartType.bar,[
  {name:'개인정보 항목 수',labels:['완전 가림','미가림','일부 잔존','출력 차단'],values:counts}
],{
  placeholder:'평가 결과',objectName:'GUI07 최종 이미지 평가 결과',altText:'완전 가림 117개, 미가림 19개, 일부 잔존 4개, 출력 차단 9개',
  barDir:'bar',barGrouping:'clustered',barGapWidthPct:128,
  catAxisOrientation:'maxMin',catAxisLabelFontFace:'+mn-lt',catAxisLabelFontSize:16,catAxisLabelColor:C.text1,catAxisLabelPos:'low',
  catAxisLineShow:false,catAxisMajorTickMark:'none',catAxisMinorTickMark:'none',
  valAxisMinVal:0,valAxisMaxVal:146,valAxisLineShow:false,valAxisLabelPos:'none',valAxisLabelColor:C.text2,valAxisLabelFontFace:'+mn-lt',
  valAxisMajorTickMark:'none',valAxisMinorTickMark:'none',catGridLine:{style:'none'},valGridLine:{style:'none'},
  chartColors:[P.dk1,P.accent1,P.accent1,P.accent3],
  showLegend:false,showTitle:false,showValue:true,showLabel:false,showCatName:false,showBorder:false,
  dataLabelFormatCode:'"  "0"개"',dataLabelPosition:'outEnd',dataLabelColor:C.text1,
  dataLabelFontBold:true,dataLabelFontSize:16,dataLabelFontFace:'+mn-lt',
});
page(links,6,{
  '주제':'[ 가림캡처 0.1.2 ]',
  '제목':'공개 예제로 시작해 보세요',
  '링크 1':link('Windows 10 이상 x64용 ZIP',release.win,'Windows 0.1.2 실행판 받기'),
  '지침 1':[run('ZIP 압축을 모두 풀고 ',{color:C.text1}),focus('가림캡처.exe',C.text1),run('를 실행하세요.',{color:C.text1})],
  '링크 2':link('Ubuntu amd64용 DEB',release.deb,'Ubuntu 0.1.2-1 패키지 받기'),
  '지침 2':[run('DEB를 APT로 설치한 뒤 ',{color:C.text1}),focus('garim-capture',C.text1),run('를 실행하세요.',{color:C.text1})],
  '링크 3':link('공개 예제 PNG',release.demo,'공개 합성 예제 이미지 열기'),
  '지침 3':'기본 설정인 ‘완전 자동’으로 예제를 열고\n다섯 곳이 가려졌는지 확인하세요.',
});
(async()=>{
  await pres.writeFile({fileName:output});
  await applyTheme(output,THEME);
  console.log(output);
})().catch(error=>{ console.error(error); process.exit(1); });
