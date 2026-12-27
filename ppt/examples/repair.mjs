// A decision brief that can be rebuilt and audited from the original fictional record.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createDeck, finish, box, quiet} from '../tools/engine.mjs';
import {boundary, evaluate, pct} from './repair_logic.mjs';

const { importRuntimeModule } = await import(pathToFileURL(
  path.join(process.env.SKILL_DIR,'container_tools','runtime_helpers.mjs')).href);
const { SpreadsheetFile, FileBlob } = await importRuntimeModule('@oai/artifact-tool');
const open=async p=>SpreadsheetFile.importXlsx(await FileBlob.load(p));
const [mode,recount,...extra]=process.argv.slice(3);
assert(!extra.length && (!mode || (mode==='--recount' && recount)), 'OUTPUT [--recount WORKBOOK.xlsx]');

const dir = path.resolve(process.argv[2]);
assert(dir.startsWith(path.resolve('.work') + path.sep));
assert.equal(await fs.realpath(path.dirname(dir)), path.dirname(dir));
const input = await fs.readFile('runs/0001/frozen/brief/request.md','utf8');
const figures = [...input.matchAll(/^\| (\S+) \| (\d+) \| (\d+) \| (\d+) \|$/gm)]
  .map(([,place,requests,received,done])=>({place,requests:+requests,received:+received,done:+done}));
assert.deepEqual(figures.map(r=>r.place),['느티광장','달빛시장','솔밭공원']);
assert(input.includes('90% 이상') && input.includes('4월 25일까지') && input.includes('5월에도 한 곳에서 4회'));
assert.deepEqual(figures.map(r=>r.done),[161,117,72]);
const previous=evaluate(figures);
if(recount) {
  const bookPath=path.resolve(recount);
  assert(bookPath.startsWith(path.resolve('.work')+path.sep) && bookPath.endsWith('.xlsx'));
  assert.equal(await fs.realpath(bookPath),bookPath);
  const revisions=await open(bookPath);
  const sheet=revisions.worksheets.getItem('Chart Data');
  assert.deepEqual(sheet.getRange('A1:E1').values[0],
    ['4월 방문지','현장 완료율 (%)','신청(건)','현장 접수(건)','당일 완료(건)']);
  assert(!sheet.getRange('A2:E4').formulas.some(row=>row.some((f,i)=>i!==1 && f)));
  const data=sheet.getRange('A2:E4').values;
  assert.deepEqual(data.map(([name,,requests,received])=>[name,requests,received]),
    figures.map(d=>[d.place,d.requests,d.received]));
  assert(!sheet.getRange('A5:E5').values.flat().some(x=>x!=null && x!==''));
  figures.forEach((d,i)=>{d.done=data[i][4];});
}
const {cases,first,second,title,lead,columns,delta,comparison,action}=evaluate(figures);
const changed=cases.filter((d,i)=>d.done!==previous.cases[i].done);
const focus=changed.find(d=>previous.cases.find(item=>item.place===d.place).qualifies!==d.qualifies)
  ??changed[0]??cases[0];
const sourceLabel=recount?'4월 가상 재집계':'4월 현장 집계';
const context=recount?'교육용 가상 재집계':'교육용 가상 사례';
const face = 'Noto Serif CJK KR';
const deck = createDeck(face);
const {style,layout,notes,chart,text}=deck;
const ink='#182B2A', red='#A83419', green='#005E50', muted='#445B59';
const paper='#FFFDF8', rule='#BBC9C3', pale='#F0F5EF';
const bold={bold:true}, center={alignment:'center'};
const citation='수선 협동조합 「'+sourceLabel+'」와 「5월 운영 규칙」  ·  교육용 가상 사례';
const sources = ['수선 협동조합 「'+sourceLabel+'」. 장소별 각 4회 운영. 신청한 물건과 실제 접수한 물건, 그날 현장에서 수선을 마친 물건을 나눠 세었습니다.',
  '수선 협동조합 「5월 운영 규칙」. 완료율 90% 이상인 곳 중 현장에서 마친 수선이 가장 많은 곳을 우선합니다. 달빛시장의 실내 사용 승인 기한은 4월 25일입니다. 교육용 가상 사례입니다.'];
if(recount) sources[0]+=' 재집계 사본 Chart Data의 E2:E4를 반영했습니다. '+
  changed.map(d=>d.place+' 완료 '+previous.cases.find(p=>p.place===d.place).done+'건에서 '+d.done+'건으로 변경.').join(' ');
const cover = layout('운영회의 안건', {
  Title: [box(70,188,1150,305),style(86,ink,{...bold,lineSpacing:0.97})],
  Subtitle:[box(77,57,1100,71),style(22,muted)],
  Footnote:[box(77,598,1098,70),style(18,muted),'footer'],
});
const page = layout('검토 자료', {
  Title:[box(68,38,1150,82), style(36,ink,bold)],
  Subtitle:[box(71,137,1140,61),style(18,muted)],
  Footnote:[box(72,650,1140,43),style(12.5,muted),'footer'],
});
const body=(title,subtitle)=>page(paper,{Title:title,Subtitle:subtitle,Footnote:citation});
function label(p,name,s,rect,size,color=ink,extra={}){
  return text(p,name,s,box(...rect),style(size,color,extra));
}
{
  const p=cover(paper,{Title:'5월 이동 수선소\n방문지 제안',Subtitle:'수선 협동조합 운영회의',Footnote:context});
  p.placeholders.items.find(s=>s.name==='Title').text.get('방문지 제안').color=green;
  notes(p,[],[sources[1]]);
}
{
  const p=body(title,lead);
  const block=(x,place,detail,amount,reason,color)=>{
    label(p,'Panel heading',place+' 당일 완료',[x,212,510,56],22,color,bold);
    label(p,place+' 완료 건수',amount+'건',[x-4,269,474,120],68,color,bold);
    label(p,place+' 근거',detail,[x,396,507,51],18,ink);
    label(p,place+' 조건',reason,[x,461,537,88],19,ink,bold);
  };
  columns.forEach(({d,detail,condition},i)=>block(i?679:72,d.place,detail,d.done,condition,
    d===first?green:d.qualifies?ink:red));
  label(p,'집계 시점 확인','집계표에는 운영 날짜가 없습니다. 4월 25일까지 네 번의 실적을 모두 확인할 수 있는지 먼저 점검하세요.',[72,576,1145,56],16.5,muted);
  notes(p,[],[...sources, (second ? '두 후보의 4월 당일 수선 차이. '+first.done+' − '+second.done+' = '+delta+'건. '
    :'후보끼리 비교할 수 없습니다. ')+'5월 실적을 예측한 수치가 아닙니다.',
    '제공된 집계에는 개별 운영일이 없습니다. 위 비교는 네 차례 실적에 따른 제안입니다. 기한 당시 확인할 수 있던 값인지는 별도 확인이 필요합니다.']);
}
{
  const p=body(comparison,
    '4월에 세 곳에서 각각 네 번 운영했습니다. 한 사람이 여러 물건을 맡겨도 물건마다 한 건으로 셌습니다');
  // A category axis without reversal reads bottom to top. Order the table to match that view.
  const order=[...cases].reverse();
  const matrix=[['방문지','신청(건)','현장 접수(건)','당일 완료(건)','90% 기준'],
    ...order.map(d=>[d.place,d.requests,d.received,d.done,d.qualifies?'충족':'미달'].map(String))];
  const heights=[66,90,90,90];
  const table=p.tables.add({...box(72,216,748,336),rows:4,columns:5,columnWidths:[149,117,173,175,134],values:matrix});
  table.styleOptions={headerRow:true,firstColumn:false,bandedRows:false,bandedColumns:false};
  const line=(fill,width=1)=>({style:'solid',fill,width});
  for(const [i,row] of matrix.entries()){
    table.rows[i].height=heights[i];
    for(let j=0;j<5;j++){
      const cell=table.getCell(i,j), chosen=i>0 && order[i-1]===first;
      cell.fill=chosen?pale:paper;
      cell.anchor='center';
      cell.borders={left:quiet,right:quiet,top:i===0?line(ink,2):quiet,bottom:line(i===0||i===3?ink:rule,i===0||i===3?1.5:1)};
      cell.margins={left:10,right:10,top:0,bottom:0};
      cell.text.style=style(i===0?16:j===0||j===4?18:22,chosen?green:i>0&&!order[i-1].qualifies&&j===4?red:ink,{
        alignment:j===4?'center':j?'right':'left',bold:i===0||chosen||j===4,verticalAlignment:'middle',
      });
    }
  }
  label(p,'Panel heading','현장 완료율',[844,234,365,41],17,ink,{...center,...bold});
  const series=cases.map(d=>Number(d.rate.toPrecision(15)));
  const outside=series.some(rate=>rate<0.45);
  chart(p,'bar',{
    position:box(830,276,382,283),hasLegend:false,titlePlacement:'none',
    categories:cases.map(d=>d.place),
    series:[{name:'현장 완료율 (%)',values:series,valuesFormatCode:'0.00%',fill:green,line:quiet,
      points:cases.map((d,idx)=>({idx,fill:d===first?green:d.qualifies?ink:'#606865',line:quiet}))}],
    chartFill:paper,chartLine:quiet,plotAreaFill:paper,plotAreaLine:quiet,
    barOptions:{direction:'bar',grouping:'clustered',varyColors:false,gapWidth:58},
    xAxis:{visible:false,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
    yAxis:{min:0,max:outside?1.65:1,numberFormatCode:'0%',line:quiet,visible:false,tickLabelPosition:'none',
      majorGridlines:null,minorGridlines:null},
    dataLabels:{visible:true,showValue:true,position:outside?'outEnd':'inEnd',showLegendKey:false,showCategoryName:false,
      showSeriesName:false,showPercent:false,showBubbleSize:false,showLeaderLines:false,
      numberFormatCode:'0.00%',numberFormatSourceLinked:false,textStyle:{typeface:face,fontSize:outside?'16pt':'18pt',fill:outside?ink:'#FFFFFF',bold:true}},
  });
  label(p,'집계 단위와 계산식','당일 완료 건수를 현장 접수 건수로 나눴습니다. 신청만 하고 가져오지 않은 물건은 제외했습니다.',[72,577,1140,58],17,ink);
  notes(p,[],[sources[0], '건수는 물건 기준입니다. 반올림하기 전의 비율로 적격 여부를 판정했습니다.',
    ...order.map(d=>d.place+'  '+d.done+' ÷ '+d.received+' '+(d.done*10000%d.received?'≈ ':'= ')+pct(d)),
    '교육용 가상 자료입니다. 차트의 데이터 편집에서 D열 접수, E열 완료를 고치면 B열 완료율을 다시 계산합니다. 가로 막대는 시트 첫 행부터 아래에서 위로 표시됩니다. 방문지 이름을 대조하고 표와 본문도 별도로 고치세요.']);
}
{
  const detail=boundary(focus);
  const p=body(detail.title,detail.subtitle);
  label(p,'Panel heading',focus.place+'의 4월 현장 완료율',[72,231,614,65],21,muted,bold);
  label(p,'완료율',pct(focus),[65,301,600,153],79,focus.qualifies?green:red,bold);
  label(p,'나눈 값',focus.done+'건 완료  ÷  '+focus.received+'건 접수',[72,474,564,68],23,ink,bold);
  label(p,'Panel heading',detail.heading,[690,230,522,64],22,ink,bold);
  label(p,'최소 완료 수 근거',detail.detail,[690,317,522,157],19,ink);
  label(p,'확정할 장소',action,[72,552,1140,76],18,green,bold);
  notes(p,[],[...sources, ...cases.map(d=>d.place+'은 접수 '+d.received+'건 중 최소 '+d.minimum+
    '건을 마쳐야 합니다. 실제로는 '+d.done+'건으로 '+(d.qualifies?'충족합니다.':'미달입니다.'))]);
}
await fs.mkdir(dir);
await finish(deck,path.join(dir,'base'),{
  explicitTotalSlideCount:4,layoutArgs:['--cover-role','cover'],
  requiredNativeTableOwnerSlides:[3],requiredNativeChartOwnerSlides:[3],
  materializeLiteralChartWorkbooks:true, chartSources:{
    'ppt/slides/charts/chart1.xml':'수선 협동조합 '+sourceLabel+'(교육용 가상 사례). 당일 완료 건수 ÷ 현장 접수 건수.',
  },
});

// Keep the existing chart's category and value links. Put the raw counts just outside them.
const spreadsheetTools=process.env.SPREADSHEETS_SKILL_DIR || path.join(process.env.HOME,
  '.codex/plugins/cache/openai-primary-runtime/spreadsheets/26.1130.10127/skills/spreadsheets');
const check=(script,...args)=>execFileSync(process.env.RUNTIME_PYTHON,
  [path.join(spreadsheetTools,'container_tools',script),...args],{stdio:'inherit'});
const py=(source,...args)=>execFileSync('python3',['-c',source,...args],{stdio:'inherit'});
const original=path.join(dir,'base','out','deck.pptx');
const extract=path.join(dir,'original.xlsx');
py(String.raw`
from zipfile import ZipFile
import sys
with ZipFile(sys.argv[1]) as z, open(sys.argv[2], 'xb') as fp:
    part, = [p for p in z.namelist() if p.endswith('.xlsx')]
    fp.write(z.read(part))
`,original,extract);
const book=await open(extract);
const sheet=book.worksheets.getItemAt(0);
assert.equal(sheet.name,'Chart Data');
const at=range=>sheet.getRange(range);
assert.deepEqual(at('A2:B4').values,cases.map(d=>[d.place,Number(d.rate.toPrecision(15))]));
const board=at('A1:E7');
sheet.showGridLines=false;
at('A1').values=[['4월 방문지']];
at('C1:E4').values=[['신청(건)','현장 접수(건)','당일 완료(건)'],
  ...cases.map(d=>[d.requests,d.received,d.done])];
at('B2:B4').formulas=cases.map((d,i)=>['=IF(COUNT(D'+(i+2)+':E'+(i+2)+')<2,"n.a.",IFERROR(E'+(i+2)+'/D'+(i+2)+',"n.a."))']);
assert(at('A6').values[0][0].startsWith('Source:'));
at('A6:B6').unmerge();
for(const n of [6,7]) at('A'+n+':E'+n).merge();
at('A7').values=[['접수와 완료 건수를 고치면 완료율이 바뀝니다. 슬라이드의 표와 문구는 따로 수정하세요.']];
board.format.font={name:face,size:10,color:ink};
board.format.rowHeight=25;
board.format.verticalAlignment='center';
for(const [col,width] of Object.entries({A:16,B:21,C:14,D:17,E:17}))
  at(col+'1').format.columnWidth=width;
at('A1:E1').format.fill=ink;
at('A1:E1').format.font={name:face,size:10,bold:true,color:'#FFFFFF'};
at('A1:E1').format.rowHeight=28;
at('A1:A4').format.horizontalAlignment='center';
at('B1:E1').format.horizontalAlignment='center';
at('B2:E4').format.horizontalAlignment='right';
at('C2:E4').format.font={name:face,size:10,color:'#0000FF'};
at('C2:E4').setNumberFormat('#,##0');
at('B2:B4').format.font={name:face,size:10,bold:true,color:'#000000'};
at('B2:B4').format.fill=pale;
at('B2:B4').setNumberFormat('0.00%');
at('A5:E5').format.rowHeight=9;
at('A6:E7').format.font={name:face,size:10,color:muted};
at('A6:E7').format.wrapText=true;
at('A6:E7').format.horizontalAlignment='left';
at('A6:E7').format.rowHeight=36;
book.recalculate();
const output=path.join(dir,'edited.xlsx');
await (await SpreadsheetFile.exportXlsx(book)).save(output);
check('set_default_font.py',output,'--font',face,'--middle','--print-one-wide',sheet.name);
check('check_formulas.py',output,'--scope','Chart Data!A1:E7');
check('check_worksheet_order.py',output);
const saved=await open(output);
saved.recalculate();
const v=range=>saved.worksheets.getItem('Chart Data').getRange(range);
assert.deepEqual(v('A1:E7').values,board.values);
assert.deepEqual(v('B2:B4').formulas,at('B2:B4').formulas);
for(const [i,d] of cases.entries()){
  assert(Math.abs(v('B'+(i+2)).values[0][0]-d.rate)<1e-14);
}
const sheetPng=await saved.render({sheetName:sheet.name,range:'A1:E7',format:'png',scale:1.5});
await fs.writeFile(path.join(dir,'chart-data.png'),new Uint8Array(await sheetPng.arrayBuffer()),{flag:'wx'});
console.log((await saved.inspect({kind:'table',range:"'Chart Data'!A1:E7",include:'values,formulas',
  tableMaxRows:7,tableMaxCols:5,maxChars:1500})).ndjson);
console.log((await saved.inspect({kind:'match',
  searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',
  options:{useRegex:true,maxResults:50},summary:'Formula errors'})).ndjson);
for(const [recv,done,expected] of [[179,162,162/179],[0,0,'n.a.'],[null,0,'n.a.'],[179,0,0],
  [179,null,'n.a.'],[179,cases[0].done,cases[0].rate]]){
  v('D2:E2').values=[[recv,done]];
  saved.recalculate();
  console.log(recv,done,v('B2:B4').values);
  const got=v('B2').values[0][0];
  assert(typeof expected==='number' ? typeof got==='number' && Math.abs(got-expected)<1e-14 : got===expected);
  assert.deepEqual(v('B3:B4').values,at('B3:B4').values);
  if(done===162 && !recount) {
    const test=path.join(dir,'driver.xlsx');
    await (await SpreadsheetFile.exportXlsx(saved)).save(test);
    check('set_default_font.py',test,'--font',face,'--middle','--print-one-wide',sheet.name);
    check('check_formulas.py',test,'--scope','Chart Data!A1:E7');
    check('check_worksheet_order.py',test);
  }
}
assert.deepEqual(v('A1:E7').values,board.values);
py(String.raw`
import sys
from zipfile import ZipFile
from pathlib import Path
from xml.etree import ElementTree as ET
from decimal import Decimal
# The intermediate, literal Excel snapshot accepts at most 15 significant digits.
# Refresh the chart from the full, recalculated values before finalizing the edit.
with ZipFile(sys.argv[2]) as x:
    sheet=ET.fromstring(x.read('xl/worksheets/sheet1.xml'))
    values=[sheet.findtext(f".//{{*}}c[@r='B{n}']/{{*}}v") for n in (2,3,4)]
with ZipFile(sys.argv[1]) as z, ZipFile(sys.argv[3],'x') as out:
    target, = [p for p in z.namelist() if p.endswith('.xlsx')]
    chart, = [p for p in z.namelist() if p.endswith('/chart1.xml')]
    for entry in z.infolist():
        data=Path(sys.argv[2]).read_bytes() if entry.filename==target else z.read(entry.filename)
        if entry.filename==chart:
            ref, = ET.fromstring(data).findall('.//{*}ser/{*}val/{*}numRef')
            assert ref.findtext('{*}f')=="'Chart Data'!$B$2:$B$4"
            pts=ref.findall('{*}numCache/{*}pt')
            assert [t.get('idx') for t in pts]==['0','1','2']
            for pt, value in zip(pts,values):
                old=pt.findtext('{*}v')
                assert abs(Decimal(old)-Decimal(value))<Decimal('1e-15')
                if old!=value:
                    source=f'<c:v>{old}</c:v>'.encode()
                    assert data.count(source)==1
                    data=data.replace(source,f'<c:v>{value}</c:v>'.encode())
        if entry.filename=='docProps/app.xml':
            root=ET.fromstring(data)
            for key in ('Slides','Notes'):
                root.find('{*}'+key).text='4'
            data=ET.tostring(root,encoding='utf-8',xml_declaration=True)
        if entry.filename=='docProps/core.xml':
            ET.register_namespace('dcterms','http://purl.org/dc/terms/')
            root=ET.fromstring(data)
            root.find('{*}title').text='5월 이동 수선소 방문지 제안 · '+sys.argv[4]
            data=ET.tostring(root,encoding='utf-8',xml_declaration=True)
        out.writestr(entry,data)
`,original,output,path.join(dir,'candidate.pptx'),context);
execFileSync(process.execPath,['tools/refinalize.mjs',dir,original,face,'12192000,6858000','4','3','3','--review'],{stdio:'inherit'});
