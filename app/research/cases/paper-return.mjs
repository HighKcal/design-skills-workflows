/** Independent diagnosis. Two taps can mean different things at the same coordinates. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';
import {directory} from './paper-contact.mjs';

const [reference, root, selected='all', ...gaps]=process.argv.slice(2);
const keys=['before01','before02','after01','after02'];
assert.ok(selected==='all'||keys.includes(selected));
assert.match(reference,/^\.local\/[\w-]+(?:\/[\w-]+)*$/);
assert.ok(gaps.every(g=>/^\d+$/.test(g)&&Number(g)<=5000));
await directory(root);

async function trial(browser, source, rec, dir, how, pause, point) {
  const coordinates=name=>rec.actions.find(a=>a.name===name).request;
  await mkdir(dir);
  const {page,context,issues}=await fileApp(browser,source,rec);
  try {
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const drawn=await touch(page, coordinates('cut'));
    assert.ok(drawn.events.some(e=>e.type==='pointerup'&&e.trusted));
    const open=coordinates('first')[0], fold=coordinates('fold')[0];
    const undo=coordinates('undone')[0];
    const probe=await page.evaluateHandle(()=>{
      const events=[];
      const record=e=>{
        const target=e.target.closest('button')||e.target;
        events.push({type:e.type,time:performance.now(),x:e.clientX,y:e.clientY,id:target.id,
          text:target.innerText?.trim(),trusted:e.isTrusted});
      };
      for (const name of ['pointerdown','pointerup','pointercancel','click'])
        window.addEventListener(name,record,true);
      return ()=>events;
    });
    const at=pos=>page.evaluate(([x,y])=>{
      const button=document.elementFromPoint(x,y)?.closest('button');
      return button?{id:button.id,text:button.innerText.trim(),disabled:button.disabled}:null;
    },pos);
    const grab=async name=>page.screenshot({path:dir+'/'+name+'.png',scale:'css'});
    await page.touchscreen.tap(...open);
    await page.waitForTimeout(955);
    await grab('opened');
    await page.touchscreen.tap(...fold);
    if(pause) await page.waitForTimeout(pause);
    await page.touchscreen.tap(...point);
    await page.waitForTimeout(900);
    await grab('result');
    const events=await probe.evaluate(read=>read());
    await probe.dispose();
    const clicks=events.filter(e=>e.type==='click');
    const delta=clicks.length===3?clicks[2].time-clicks[1].time:null;
    const response={how,pause,point,fold,undo,delta,events,issues,
      openAt:await at(open),undoAt:await at(undo),text:await page.locator('body').innerText()};
    await writeFile(dir+'/taps.json',JSON.stringify(response,null,1)+'\n',{flag:'wx'});
    console.log(dir,delta===null?'missing':delta.toFixed(1),
      clicks.map(e=>e.id).join('/'),response.undoAt?.disabled);
    assert.deepEqual(issues,[]);
  } finally {
    await context.close();
  }
}

for(const engine of ['chromium','webkit']){
  const browser=await engines[engine].launch();
  try {
    for(const key of keys){
      if(selected!=='all'&&key!==selected) continue;
      const source='runs/0010/'+key.slice(0,-2)+'/out/'+key.slice(-2)+'/index.html';
      assert.equal(await realpath(source),resolve(source));
      const digest=createHash('sha256').update(await readFile(source)).digest('hex');
      for(const width of [360,430]){
        const env=engine+width;
        const path=reference+'/'+key+'-main/'+env+'/record.json';
        assert.equal(await realpath(path),resolve(path));
        const rec=JSON.parse(await readFile(path,'utf8'));
        assert.equal(rec.sha256,digest);
        assert.equal(rec.version,browser.version());
        assert.equal(rec.engine,engine);
        assert.equal(rec.width,width);
        const fold=rec.actions.find(a=>a.name==='fold').request[0];
        const undo=rec.actions.find(a=>a.name==='undone').request[0];
        const shared=fold.every((n,i)=>n===undo[i]);
        const tasks=shared?[['both',fold]]:[['same',fold],['undo',undo]];
        for(const [how,point] of tasks){
          for(const pause of new Set(gaps.length?gaps.map(Number):[120,300,780])){
            await trial(browser,source,rec,root+'/'+[key,env,how,pause].join('-'),how,pause,point);
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
