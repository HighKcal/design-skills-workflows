// Exercise every possible completion count, then optionally produce eight XLSX driver cases.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import {evaluate,boundary,pct} from '../examples/repair_logic.mjs';

const source=[['느티광장',216,179],['달빛시장',154,130],['솔밭공원',108,75]];
const rows=done=>source.map(([place,requests,received],i)=>({place,requests,received,done:done[i]}));
const outcomes=new Set();
const check=done=>{
  const data=rows(done);
  const r=evaluate(data);
  const legal=data.filter(x=>100*x.done>=90*x.received).sort((a,b)=>b.done-a.done);
  assert.deepEqual(r.ranked.map(d=>d.place),legal.map(d=>d.place));
  assert.equal(r.first?.place,legal[0]?.place);
  assert.equal(r.second?.place,legal[1]?.place);
  assert.equal(r.indoor[0]?.place,legal.find(d=>d.place!=='달빛시장')?.place);
  assert(r.title.includes(r.first?.place || '보류'));
  assert(!JSON.stringify([r.title,r.columns,r.action,r.comparison]).includes('undefined'));
  for(const d of r.cases) {
    const eligible=d.done*10>=d.received*9;
    assert.equal(d.qualifies,eligible);
    assert.equal(parseFloat(pct(d))>=90,eligible);
    const view=boundary(d);
    assert(view.title.startsWith(d.place));
    assert.equal(view.title.endsWith('채웠습니다'),eligible);
    assert(view.detail.includes(d.done+'건'));
  }
  outcomes.add(legal.map(d=>d.place).join(' '));
};
for(let i=0;i<source.length;i++){
  for(let n=0;n<=source[i][2];n++){
    for(const other of [[0,0,0],[161,117,72],[179,130,75]]) {
      other[i]=n;
      check(other);
    }
  }
}
for(const bad of [null,-1,180,0.1,'162',false,NaN,Infinity]) assert.throws(()=>evaluate(rows([bad,117,72])));
assert.throws(()=>evaluate(rows([161,117,72]).reverse()));
const drivers=[[161,117,72],[162,117,72],[161,116,72],[161,117,67],[162,116,72],[162,117,67],[179,0,0],[0,0,0]];
for(const v of drivers) check(v);
assert.equal(outcomes.size,8);
console.log('각 위치의 모든 완료 건수를 세 가지 주변 조건에서 검사했습니다. 적격 조합 8개 확인.');
if (process.argv.length>2) {
  const [original,dest]=process.argv.slice(2).map(s=>path.resolve(s));
  for(const p of [original,dest]) assert(p.startsWith(path.resolve('.work')+path.sep));
  assert.equal(await fs.realpath(original),original);
  assert.equal(await fs.realpath(path.dirname(dest)),path.dirname(dest));
  await fs.mkdir(dest);
  const { importRuntimeModule } = await import(pathToFileURL(
    path.join(process.env.SKILL_DIR,'container_tools','runtime_helpers.mjs')).href);
  const { SpreadsheetFile, FileBlob } = await importRuntimeModule('@oai/artifact-tool');
  const book=await SpreadsheetFile.importXlsx(await FileBlob.load(original));
  const sheet=book.worksheets.getItem('Chart Data');
  assert.deepEqual(sheet.getRange('E2:E4').values.flat(),drivers[0]);
  for(const [i,done] of drivers.entries()) {
    sheet.getRange('E2:E4').values=done.map(v=>[v]);
    book.recalculate();
    assert.deepEqual(sheet.getRange('B2:B4').values.flat(),done.map((n,i)=>n/source[i][2]));
    await (await SpreadsheetFile.exportXlsx(book)).save(path.join(dest,'rows'+i+'.xlsx'));
  }
}
