/** Same two cuts, reversed chronology. The second undo target is different. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {each,directory} from './paper-contact.mjs';

const [reference,root]=process.argv.slice(2);
assert.match(reference,/^\.local\/[\w-]+(?:\/[\w-]+)*$/);
await directory(root);
for(const key of ['before01','before02','after01','after02']){
  const source='runs/0010/'+key.slice(0,-2)+'/out/'+key.slice(-2)+'/index.html';
  assert.equal(await realpath(source),resolve(source));
  const digest=createHash('sha256').update(await readFile(source)).digest('hex');
  await each({source,root:root+'/'+key+'-reverse',execute:async({page,width,act,tap})=>{
    const browser=page.context().browser();
    const name=browser.browserType().name();
    const path=reference+'/'+key+'-main/'+name+width+'/record.json';
    assert.equal(await realpath(path),resolve(path));
    const rec=JSON.parse(await readFile(path,'utf8'));
    assert.equal(rec.sha256,digest);
    assert.equal(rec.version,browser.version());
    assert.equal(rec.engine,name);
    assert.equal(rec.width,width);
    const get=id=>rec.actions.find(a=>a.name===id);
    const draw=id=>{
      const {frame,kind,pad,reverse,request}=get(id);
      return act(id,request,1080,{frame,kind,pad,reverse});
    };
    const hit=(id,wait)=>tap(id,get(id).request[0],wait);
    await draw('rim');
    await hit('first',1150);
    await hit('fold',960);
    await draw('cut');
    await hit('two',1150);
    await hit('undoing',960);
    await hit('undone',810);
    await hit('one',1150);
  }});
}
