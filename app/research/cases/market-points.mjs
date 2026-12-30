/** One independent WebKit run per prediction, without forwarding either answer to the app. */
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {engines} from '../mobile.mjs';
import {directory} from './paper-contact.mjs';
import {scene} from './market.mjs';

const [folder, sheet] = process.argv.slice(2);
const jobs = JSON.parse(await readFile(sheet, 'utf8'));
assert.ok(Array.isArray(jobs) && jobs.length);
const root = await directory(folder);
const browser = await engines.webkit.launch();
try {
  for (const {id, work, xy} of jobs) {
    assert.match(id,/^[A-Za-z0-9-]+$/);
    assert.match(work,/^[ABD]0[12]$/);
    assert.ok(xy.length===2 && xy.every((n,i)=>Number.isInteger(n) && n>=0 && n<[360,740][i]));
    const dst=join(root,id);
    await mkdir(dst);
    const side = work[0]==='D' ? 'diagnostic' : 'pair/'+work[0];
    const path = part=>'runs/0013/'+side+'/'+part+'/'+work.slice(1)+'/';
    const result = await scene(browser,path('out')+'index.html',360,'onward',dst,xy);
    const same = async name => (await readFile(path('views')+name+'.png'))
      .equals(await readFile(join(dst,name+'.png')));
    const before = await same('02');
    const after = result.done && await same('03');
    console.log(id,work,xy.join(','),before,!!result.done,!!after,result.followup);
    await writeFile(join(dst,'record.json'),JSON.stringify({work,xy,before,after,result},null,2)+'\n',
      {flag:'wx'});
    if (!before || !result.done || !after) process.exitCode=1;
  }
} finally {await browser.close();}
