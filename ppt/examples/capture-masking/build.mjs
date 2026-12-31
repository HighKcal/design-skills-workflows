// Run in ppt/ with tools/runtime.sh. The published PPTX is also the image archive.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {photographicDeck, box} from '../photographs.mjs';
import {quiet} from '../../tools/engine.mjs';

const [dest, assetDir] = process.argv.slice(2);
const original = 'examples/capture-masking/가림캡처-소개.pptx';
const family = 'Noto Sans CJK KR';
const hashes = {
  cover: '4f6dd6e4c9bdae306f3c4b388f02deb09bcbafee848c202ba67f7a3a4d25258c',
  synthetic: '9bdbf7533720cf1fd583b6abc6c3a06ef17afd84e558ac07d533ead2015e7dcd',
  'source-reproduction-windows': '52799192f07067dc3d24397f44a6ec1224d12431e2cecd3d6ddf59e5dab5a0e8',
  'source-reproduction-linux': '58b9d389e35ec938687d2d5e3a56c21381b5436c9fcd5bd2f6ee035575c3efa6',
  chip: '84a31b66b1e914a967f267b88471703f0839dc3ad05a3ee675b5c03c05bb039d',
  download: '1b1e917fb4d4733596ff668ca858081426a4f92fc2d1bb5e65e677d04a34c2c2'
};
const sources = new Map();
function register(blob) {
  const digest = createHash('sha256').update(blob).digest('hex');
  const [w, h] = [16, 20].map(i => blob.readUInt32BE(i));
  sources.set(digest, {blob, w, h, contentType:'image/png'});
}
if (assetDir) {
  const base = path.resolve(assetDir);
  assert(base.startsWith(path.resolve('.work') + path.sep));
  for (const key of Object.keys(hashes)) {
    const filename = path.join(base, key + '.png');
    assert.equal(await fs.realpath(filename), filename);
    register(await fs.readFile(filename));
  }
} else {
  assert.equal(await fs.realpath(original), path.resolve(original));
  const entries = execFileSync('unzip', ['-Z1',original], {encoding:'utf8'}).split('\n');
  for (const entry of entries.filter(s => /^ppt\/media\/[\w-]+\.png$/i.test(s))) {
    register(execFileSync('unzip', ['-p',original,entry], {maxBuffer:8*1024*1024}));
  }
}
const img = key => sources.get(hashes[key]);
for (const key of Object.keys(hashes)) assert(img(key), 'Missing original image for ' + key);
const {layout, style, text, photo, notes, chart, save} = await photographicDeck(family, dest);
const black = '#17132E', grey = '#41405B', purple = '#5527CA', white = '#FFFFFF';
const repo = 'https://github.com/HighKcal/capture-masking';
const ref = repo + '/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/';
const readme = '가림캡처 12팀, 프로젝트 소개와 사용 방법. ' + ref + 'README.md';
const sample = 'assets/linux/examples/synthetic.png';
const win = repo + '/releases/tag/windows-v0.1.2';
const ubuntu = repo + '/releases/tag/ubuntu-v0.1.2';
const evidence = '가림캡처 12팀, 이미지 최종 결과 평가, 2026년 11월 14일 GUI07. ' + ref + 'docs/evaluation.md';
const execution = '0.1.2 기본 실행 검증. ' + ref + 'docs/qa/runtime-layout.json';
const credit = 'Copyright (c) 2026 capture-masking contributors. MIT License. ' + ref + 'LICENSE';
const strong = {bold:true};
const type = (pt, color, opt={}) => style(pt, color, {wrap:'none', ...opt});
const slot = (r, pt, color, opt={}, role) => [box(...r), type(pt, color, opt), role];
const put = (s, name, value, r, pt=18, color=grey, opt={}) =>
  text(s, name, value, box(...r), type(pt, color, opt));
function pageArt(s, key, desc) {
  // Artwork touches all four edges. Its empty side is reserved for editable text.
  const a = img(key);
  photo(s, a, key, desc, box(0,0,1280,720), [0, (a.h-a.w*9/16)/2, a.w]);
}
const wide = layout('예시와 검증 결과', {
  Title:slot([68,42,1150,80],36,black,strong),
  Subtitle:slot([70,129,1145,57],19,grey)
});
{
  const cover = layout('가림캡처 소개', {
    Title:slot([68,208,503,160],84,black,strong),
    Subtitle:slot([76,386,480,125],24,grey,{lineSpacing:1.10}),
    Team:slot([77,616,476,47],16,purple,strong,'body')
  });
  const s = cover('#EFE7FF', {
    Title:'가림캡처', Subtitle:'화면을 공유하기 전에\n개인정보를 찾아 가려 주는 앱',
    Team:'오픈소스기초설계 12팀'
  });
  pageArt(s, 'cover', '보라색 커서가 연락처 카드 위에 검은 가림 표시를 놓는 일러스트.');
  notes(s, [
    '회의 자료를 준비했다는 문장만 보여 주고 싶다면, 한 화면에 함께 찍힌 이름과 연락처를 어떻게 처리할까요?',
    '다음 장에서 연락처 칸 아래까지 살펴보게 합니다.'
  ], [readme, '표지의 연락처 카드와 커서는 이 발표를 위해 ImageGen으로 만든 삽화입니다.']);
}
{
  const s = wide(white, {
    Title:'문장 속 이름까지 다섯 곳을 가렸습니다',
    Subtitle:'공개 예제에서 김하늘이라는 이름을 가려도 회의 자료를 준비했다는 내용은 남습니다'
  });
  put(s,'Panel heading 1','가림 전',[71,212,475,51],22,black,strong);
  put(s,'Panel heading 2','가림 후',[676,212,485,51],22,black,strong);
  // The source preview displays 630 x 358 pixels from the 1280 x 720 fixture.
  // Align the five relevant lines at equal apparent size. Keep the original bytes.
  const left = img('synthetic'), right = img('source-reproduction-windows');
  const frame = [535,389], region = [48,124,610];
  photo(s, left, '합성 예제 원문', '홍길동의 연락처와 이메일, 계정 ID 아래에 “김하늘은 회의 자료를 준비했습니다.”라는 문장이 있는 합성 이미지의 일부.',
    box(61,269,...frame), region);
  photo(s, right, 'Windows 미리보기 발췌', '가림캡처가 다섯 곳을 가렸고 마지막 줄에는 이름 뒤의 조사와 회의 자료를 준비했다는 내용이 남아 있다.',
    box(666,269,...frame), [37 + region[0]*630/1280,262 + region[1]*358/720,region[2]*630/1280]);
  notes(s, [
    '두 그림의 마지막 줄에 잠시 시선을 두세요. 연락처 목록의 홍길동 외에 본문에도 김하늘이라는 이름이 있습니다.',
    '오른쪽은 Windows 앱 미리보기의 같은 부분입니다. 다섯 곳을 가린 결과는 이 합성 이미지 한 장에 해당합니다.'
  ], ['테스트용 합성 PNG. ' + ref + sample,
      'Windows 앱 실행 화면. ' + ref + 'docs/images/source-reproduction-windows.png',execution,credit]);
}
{
  const show = layout('사용 방법', {
    Title:slot([786,54,453,78],32,black,strong),
    Subtitle:slot([788,151,451,95],18,grey,{lineSpacing:1.09})
  });
  const s = show('#F0EDFB', {
    Title:'가릴 항목 고르기',
    Subtitle:'화면에서 원하는 영역을 캡처하거나\nPNG 이미지를 엽니다'
  });
  const app = img('source-reproduction-linux');
  photo(s, app, 'Ubuntu 실행 화면', 'Ubuntu에서 예제 PNG를 처리한 전체 창. 오른쪽에는 가린 항목 수가 있고 아래에는 PNG 저장과 이 이미지 복사 버튼이 있다.',
    box(42,49,696,696*app.h/app.w), [0,0,app.w]);
  put(s,'Ubuntu의 추가 기능','Ubuntu에서는 가린 이미지를 PNG로 저장할 수도 있습니다.',
    [43,641,710,48],16,grey);
  const action = (n, y, label, detail) => {
    put(s,'Panel heading '+n,label,[788,y,442,44],20,black,strong);
    put(s,'설명 '+n,detail,[788,y+47,461,89],17.5,grey,{lineSpacing:1.07});
  };
  action(1,259,'완전 자동','기본 설정에서는 앱이 찾은 항목을\n모두 가립니다.');
  action(2,397,'개별 승인','목록에서 그대로 보여 줄 항목의\n체크를 해제합니다.');
  action(3,535,'결과 복사','미리보기를 확인한 뒤 복사 버튼을 눌러\n다른 앱에 붙여넣습니다.');
  notes(s, [
    '예제는 기본값인 완전 자동으로 열었습니다. 개별 승인에서는 처음에 모든 후보가 선택되어 있습니다.',
    'Windows에서는 자동 가림을 켜고 완전 자동으로 화면을 직접 캡처한 경우에만 정상 처리 후 한 번 자동 복사합니다. PNG를 열었다면 복사 버튼을 누릅니다.',
    'Ubuntu에서는 PNG 파일로 저장할 수도 있습니다. 클립보드를 이용할 때는 다른 앱에 붙여넣을 때까지 가림캡처를 켜 두세요.'
  ], [readme,'Linux 앱 실행 화면. ' + ref + 'docs/images/source-reproduction-linux.png',credit]);
}
{
  const tech = layout('로컬 이미지 분석', {
    Title:slot([66,60,613,90],33,white,strong),
    Subtitle:slot([69,152,565,91],19,'#DAD9EE',{lineSpacing:1.08})
  });
  const s = tech('#020116', {
    Title:'이미지 분석은 내 PC에서',
    Subtitle:'가림캡처는 이미지와 인식한 글자를\n외부 분석 서비스에 보내지 않습니다'
  });
  pageArt(s, 'chip', '한글 ‘가’를 인식하는 과정을 보라색 컴퓨터 칩으로 표현한 일러스트.');
  const explain = (n,y,label,detail) => {
    put(s,'Panel heading '+n,label,[70,y,540,49],20,'#C6AAFF',strong);
    put(s,'처리 설명 '+n,detail,[70,y+49,555,92],18,white,{lineSpacing:1.06});
  };
  explain(1,272,'글자 인식','RapidOCR로 글자와 위치를 읽습니다.');
  explain(2,382,'개인정보 탐지','한국어 모델로 이름을 찾고, 형식 규칙으로\n전화번호와 이메일, 계정 ID를 찾습니다.');
  explain(3,531,'선택 영역 가리기','선택한 영역의 픽셀을 바꿉니다.\n미리보기에서 본 그대로 복사할 수 있습니다.');
  notes(s, [
    '팀은 공개 모델의 인식 결과를 원본 이미지 좌표와 연결하고, 선택한 부분을 실제 출력 이미지에 반영하도록 구현했습니다.',
    '처리 중 PC에 임시 파일이 생길 수 있습니다. 설치나 첫 실행 때 구성 요소를 내려받는 데 인터넷 연결이 필요할 수 있습니다.'
  ], [readme,'입력, 인식, 좌표, 선택 및 출력 단계와 개인정보 처리 범위. ' + ref + 'docs/architecture.md',
      '한글 칩은 로컬 처리를 설명하기 위해 ImageGen으로 만든 삽화입니다.']);
}

const results = [
  ['완전 가림',117], ['전체 노출',19], ['출력 차단',9], ['일부 노출',4]
];
const total = results.reduce((sum,[,n])=>sum+n,0);
const visible = results[1][1] + results[3][1];
assert.equal(total,149);
assert.equal(visible,23);
{
  const s = wide(white, {
    Title:'공유하기 전에 남은 글자를 확인하세요',
    Subtitle:'개발팀은 이전 버전(GUI07)으로 이미지 60장에 담긴 개인정보 '+total+'개의 가림 결과를 평가했습니다'
  });
  // PowerPoint's first category goes at the bottom in a horizontal bar chart.
  const series = results.slice().reverse();
  const plain = {line:quiet,majorGridlines:null,minorGridlines:null};
  const bars = chart(s,'bar',{
    position:box(60,219,692,363), titlePlacement:'none', hasLegend:false,
    categories:series.map(a=>a[0]),
    series:[{name:'개인정보 항목 수(개)',values:series.map(a=>a[1]),valuesFormatCode:'0',fill:purple,line:quiet}],
    barOptions:{direction:'bar',grouping:'clustered',gapWidth:95,varyColors:false},
    chartFill:white,plotAreaFill:white,chartLine:quiet,plotAreaLine:quiet,
    xAxis:{...plain,visible:true,tickLabelPosition:'low',textStyle:{typeface:family,fontSize:'18pt',fill:black}},
    yAxis:{...plain,min:0,max:138,visible:false,tickLabelPosition:'none'},
    dataLabels:{visible:true,showValue:true,position:'outEnd',showLegendKey:false,
      showCategoryName:false,showSeriesName:false,showPercent:false,showBubbleSize:false,
      showLeaderLines:false,numberFormatCode:'0',numberFormatSourceLinked:false,
      textStyle:{typeface:family,fontSize:'19pt',fill:black,bold:true}}
  });
  // Only the exposed categories contribute to the figure at right.
  series.forEach(([name],i) => {
    const point = bars.series.items[0].points.add(i);
    point.fill = name.endsWith('노출') ? purple : '#ADA4CD';
    point.line = quiet;
  });
  put(s,'Panel heading','글자가 남은 항목',[808,210,414,55],22,black,strong);
  put(s,'글자가 보인 항목 수',visible+'개',[802,254,379,136],68,purple,strong);
  put(s,'이미지 판정 설명','19개는 전부 보였고 4개는\n글자의 일부가 남았습니다.',[810,400,418,80],18,grey,{lineSpacing:1.08});
  put(s,'공유 전 확인','미리보기를 확대해 이름과 연락처가\n모두 가려졌는지 확인하세요.',[810,498,418,94],18,grey,{lineSpacing:1.08});
  put(s,'Footnote','가림캡처 12팀의 2026년 11월 14일 평가입니다. 개발팀은 0.1.2에서 이 평가를 다시 진행하지 않았습니다.',
    [70,652,1138,38],11,grey,{italic:true});
  notes(s, [
    '막대는 가려야 할 개인정보 항목 수를 나타냅니다. 한 이미지에 여러 항목이 있을 수 있습니다.',
    '검은 표시가 보여도 글자 끝이나 다른 줄에 개인정보가 남을 수 있습니다. 전송 전에 미리보기를 확대해 확인하세요.',
    '이전 버전의 평가와 0.1.2에서 공개 예제 한 장으로 실행을 확인한 기록은 따로 봐야 합니다.'
  ], [evidence,'가리지 못한 항목 19개와 일부가 남은 4개를 합하면 23개입니다. 출력 차단 9개도 전체 149개에 포함했습니다.',execution]);
}
{
  const rollout = layout('실행판과 예제', {
    Title:slot([638,67,590,83],34,black,strong),
    Subtitle:slot([641,154,605,71],18,grey)
  });
  const s = rollout('#ECE6FF', {
    Title:'가림캡처 시작하기', Subtitle:'GitHub에서 운영체제에 맞는 실행판을 받으세요'
  });
  pageArt(s,'download','검은색으로 일부를 가린 문서와 내려받기 화살표가 있는 일러스트.');
  function link(name,label,url,y,w) {
    const run = put(s,name,label,[642,y,w,47],20,purple,{...strong,underline:'sng'});
    run.hyperlink = {uri:url,isExternal:true};
  }
  link('Windows 릴리스','Windows용 ZIP 받기',win,239,406);
  put(s,'Windows 사용법','Windows 10 이상(x64)에서 배포용 ZIP의\n압축을 풀고 가림캡처.exe를 실행하세요.',[642,290,571,88],17.5,grey,{lineSpacing:1.06});
  link('Ubuntu 릴리스','Ubuntu용 DEB 받기',ubuntu,385,309);
  put(s,'Ubuntu 사용법','amd64용 패키지를 APT로 설치한 뒤\ngarim-capture를 실행하세요.',[642,436,571,88],17.5,grey,{lineSpacing:1.06});
  link('공개 합성 PNG','예제 PNG 열기',repo+'/blob/main/'+sample,530,232);
  put(s,'예제 확인','앱에서 예제를 열어 보세요. 0.1.2 버전의\n기본 설정에서는 다섯 곳을 가립니다.',[642,581,571,93],17.5,grey,{lineSpacing:1.06});
  notes(s, [
    '운영체제별 링크에서 실행판과 SHA256SUMS.txt를 받아 설치 안내에 따라 파일 해시를 확인하세요. 자동으로 생성된 소스 압축 파일에는 모델이 빠져 있습니다.',
    '공개 예제를 내려받아 PNG 이미지 열기로 불러옵니다. 입력은 8비트 RGB 또는 완전히 불투명한 RGBA PNG를 지원합니다.',
    '목록의 이름과 문장 속 이름 두 곳이 가려졌는지부터 확인해 보세요.'
  ], ['설치 안내. '+ref+'docs/installation.md', 'Windows 0.1.2. '+win,
      'Ubuntu 0.1.2-1. '+ubuntu, '공개 합성 예제. '+ref+sample,
      '내려받기 그림은 이 발표를 위해 ImageGen으로 만든 삽화입니다.']);
}
await save(6, {charts:[5], chartSources:{'ppt/slides/charts/chart1.xml':evidence}});
