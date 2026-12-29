/** A separate diagnostic, outside the requested single-finger task.
 * Hold the record button. Change the work by keyboard before releasing.
 * No scripted focus, synthetic events, app variables or private APIs.
 */
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {engines} from '../mobile.mjs';
import {directory} from './paper-contact.mjs';
import {center,openTrial,settle,source,target} from './cuffs-play.mjs';
import {displayed} from './cuffs-ui.mjs';

function listen(ui){
  const log=[];
  const types=['pointerdown','pointerup','pointercancel','click','keydown','keyup'];
  const observe=e=>{
    const action=Object.keys(ui).find(k=>k!=='kind'&&e.target.closest?.(ui[k]));
    log.push({type:e.type,time:e.timeStamp,trusted:e.isTrusted,key:e.key,
      detail:e.detail,action,x:e.clientX,y:e.clientY});
  };
  for(const t of types)window.addEventListener(t,observe,{capture:true,passive:true});
  return ()=>{
    for(const t of types)window.removeEventListener(t,observe,true);
    return log;
  };
}

async function navigate(p,selector){
  const path=[];
  for(let i=0;i<=16;i++){
    const step=await p.evaluate(s=>({
      active:document.activeElement.matches(s),
      tag:document.activeElement.localName,
      id:document.activeElement.id
    }),selector);
    path.push(step);
    if(step.active)return path;
    if(i<16)await p.keyboard.press('Tab');
  }
  throw Error('Could not reach '+selector+' with Tab');
}

const programs={plain:[],stay:['L'],change:['R'],back:['R','L']};
const handOf=program=>programs[program].at(-1)??'L';

export async function held({browser,file,width,program,record}){
  assert.ok(Object.hasOwn(programs,program));
  const {p,ui,initial,close}=await openTrial({browser,file,width});
  try{
    const read=async()=>{
      const {done,pressed,next}=await p.evaluate(displayed,ui);
      return {done,pressed,next};
    };
    const point=await center(p,ui.plus);
    const above=()=>p.evaluate(target,point);
    const first=await read();
    assert.deepEqual(first,{done:[7,15],pressed:['L'],next:8});
    const log=record?await p.evaluateHandle(listen,ui):null;
    const path=[];
    await p.mouse.move(...point);
    const before=await above();
    await p.mouse.down();
    const down=await read();
    assert.deepEqual(down,first);
    for(const hand of programs[program]){
      const travel=await navigate(p,ui[hand]);
      await p.keyboard.press('Space');
      const state=await read();
      path.push({hand,travel,state});
      assert.deepEqual(state,{done:[7,15],pressed:[hand],next:hand==='L'?8:16});
    }
    const underneath=await above();
    const during=await read();
    assert.ok(underneath.id && underneath.id===before.id);
    await p.mouse.up();
    await settle(p);
    const up=await read();
    await p.touchscreen.tap(...point);
    await settle(p);
    const again=await read();
    const events=log?await log.evaluate(f=>f()):null;
    await log?.dispose();
    const hand=handOf(program);
    const index=hand==='L'?0:1;
    for(const state of [up,again]){
      assert.deepEqual(state.pressed,[hand]);
      assert.equal(state.done[1-index],during.done[1-index]);
      assert.equal(state.next,state.done[index]+1);
    }
    const release=up.done[index]-during.done[index];
    const fresh=again.done[index]-up.done[index];
    return {initial,point,before,underneath,down,path,during,up,again,release,fresh,events};
  }finally{await close();}
}

export async function compare(root,assets,env='all'){
  const settings=Object.keys(engines).flatMap(engine=>[360,412].map(width=>({engine,width})))
    .filter(({engine,width})=>env==='all'||env===engine+width);
  assert.ok(settings.length);
  const dir=await directory(root);
  for(const {engine,width} of settings){
    const browser=await engines[engine].launch();
    try{
      for(const [piece,file] of Object.entries(assets)){
        assert.ok(/^[a-zA-Z0-9-]+$/.test(piece));
        for(const program of Object.keys(programs)){
          const result={engine,width,version:browser.version(),piece,program};
          for(const record of [false,true]){
            result[record?'observed':'bare']=await held({browser,file,width,program,record});
          }
          const {bare,observed}=result;
          assert.deepEqual(bare.point,observed.point);
          const stem=[piece,engine,width,program].join('-');
          await writeFile(join(dir,stem+'.json'),JSON.stringify(result,null,1)+'\n',{flag:'wx'});
          console.log(JSON.stringify({stem,bare:[bare.release,bare.fresh],
            observed:[observed.release,observed.fresh],
            clicked:observed.events.filter(e=>e.type==='click').map(e=>e.action)}));
        }
      }
    }finally{await browser.close();}
  }
}

if(fileURLToPath(import.meta.url)===process.argv[1]){
  const pieces=['before01','before02','after01','after02'];
  await compare(process.argv[2],Object.fromEntries(pieces.map(id=>[id,source(id)])),process.argv[3]);
}
