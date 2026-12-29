/** Exercise frozen, standalone deliveries in a new file context per path. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';
import {directory} from './paper-contact.mjs';
import {walk,full,visit} from './cuffs.mjs';
import {controls,displayed} from './cuffs-ui.mjs';
import {paintedRow} from './yarn.mjs';

const sizes={360:760,412:840};
const pieces=['before01','before02','after01','after02'];
const digest=data=>createHash('sha256').update(data).digest('hex');
const save=(dir,name,data)=>writeFile(join(dir,name),data,{flag:'wx'});

export function source(piece){
  assert.ok(pieces.includes(piece));
  return 'runs/0011/'+piece.slice(0,-2)+'/out/'+piece.slice(-2)+'/index.html';
}

export async function settle(p){
  await p.waitForFunction(()=>!document.querySelector('button:active')&&
    document.getAnimations().every(a=>a.playState!=='running'&& !a.pending));
  await p.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
}

export async function center(p,sel){
  const node=typeof sel==='string'?p.locator(sel):sel;
  const box=await node.boundingBox();
  assert.ok(box?.width>0 && box?.height>0,'invisible '+sel);
  const at=[Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)];
  const {width,height}=p.viewportSize();
  assert.ok(at[0]>=0&&at[0]<width&&at[1]>=0&&at[1]<height,'off screen '+sel+at);
  return at;
}

export function target([x,y]){
  const el=document.elementFromPoint(x,y);
  const button=el?.closest('button,[role=button],[role=tab]');
  if(!button)return {tag:el?.localName};
  const {left,right,top,bottom}=button.getBoundingClientRect();
  return {tag:el.localName,id:button.id,text:button.innerText,disabled:button.disabled,
    clearance:Math.min(x-left,right-x,y-top,bottom-y)};
}

export async function press(p,sel){
  const at=Array.isArray(sel)?sel:await center(p,sel);
  const over=await p.evaluate(target,at);
  const {events,start,end}=await touch(p,[at]);
  const contact=events.filter(e=>e.trusted&&['touchstart','touchend','touchcancel'].includes(e.type));
  assert.deepEqual(contact.map(e=>e.type),['touchstart','touchend']);
  for(const event of contact)assert.deepEqual([event.x,event.y],at);
  assert.deepEqual(start,end);
  return {at,over,start,end,contact,clicks:events.filter(e=>e.type==='click')};
}

export async function sample(p,ui,png){
  const {rects,chart,...read}=await p.evaluate(displayed,ui);
  const paint=cells=>p.evaluate(paintedRow,{image:png.toString('base64'),rects:cells});
  const ink=rects.length?await paint(rects):null;
  if(chart?.length)ink.near=await paint(chart);
  return {digest:digest(png),read,ink};
}

// Delivery-specific evidence. These four wordings are fixtures, not a
// design rubric. Keep the highlighted final row separate from a next row.
export function check(now,hand,read,ink){
  const compact=s=>s.replace(/\s/g,'');
  const {kind}=read;
  assert.ok(['braid','swatch','bands','tiers'].includes(kind));
  assert.equal(read.overflow,0);
  assert.deepEqual(read.pressed,[hand]);
  assert.deepEqual(read.done,[now.L.done,now.R.done]);
  const row=now[hand].next;
  if(!row){
    const name=hand==='L'?'왼손':'오른손';
    const [other,at]=hand==='L'?['오른손',now.R]:['왼손',now.L];
    const expected={
      braid:now.complete?'두짝완성!양손모두24단씩떴어요.':
        name+'완성!'+other+'은'+at.next?.number+'단부터떠요.',
      swatch:now.complete?'두짝모두배색24단완료귤등한쌍완성!':
        name+'배색24단완료한짝을다떴어요!',
    }[kind]??(now.complete?'귤등한쌍완성!':name+'배색완성!');
    assert.equal(read.next,null);
    assert.equal(read.first,'');
    assert.equal(read.marked,kind==='braid'?24:null);
    assert.equal(compact(read.end),expected);
    return;
  }
  assert.equal(read.next,row.number);
  assert.equal(read.marked,row.number);
  assert.equal(read.end,'');
  const groups=row.face.match(/(.)\1*/gu).map(g=>g.length);
  if(kind==='bands'){
    assert.equal(read.letters,row.face);
    const next=row.start[groups.at(-1)];
    assert.equal(compact(read.following),'이어서'+next+'빛'+groups.at(-2)+'코');
  }else assert.deepEqual(read.groups,groups);
  const unit=kind==='tiers'?'':groups.at(-1)+'코';
  const first=row.start[0]+'빛'+unit+(kind==='braid'?'':'부터');
  assert.equal(compact(read.first),first);
  if(kind==='tiers')assert.equal(ink?.near?.face,row.face,'highlighted chart');
  assert.equal(ink?.face,row.face,'actual displayed fabric');
}

function view(engine,width,path,index){
  if(engine==='chromium'&&width===360){
    if(path==='full'&&index===73)return '05';
    if(path==='visit')return {0:'01',1:'02',2:'03',6:'04'}[index];
  }
  if(engine==='webkit'&&width===412&&path==='visit'&&index===6)return '06';
}

export async function proof(p,ui,dir,name){
  await settle(p);
  const capture=()=>p.screenshot({scale:'css',caret:'initial'});
  const png=await capture();
  const result=await sample(p,ui,png);
  if(name){
    await save(dir,name+'.png',png);
    await settle(p);
    const repeated=await capture();
    result.sameFrame=digest(repeated)===result.digest;
    if(!result.sameFrame)await save(dir,name+'-again.png',repeated);
  }
  return result;
}

export async function openTrial({browser,file,width}){
  const initial=digest(await readFile(file));
  const {context,page:p,issues}=await fileApp(browser,file,{width,height:sizes[width]});
  try{
    await settle(p);
    const ui=await p.evaluate(controls);
    return {p,ui,initial,async close(){
      await context.close();
      assert.deepEqual(issues,[]);
      assert.equal(initial,digest(await readFile(file)));
    }};
  }catch(e){await context.close();throw e;}
}

export async function trace({browser,file,width,dir,path,point}){
  const engine=browser.browserType().name();
  if(path==='predict'){
    assert.equal(engine,'webkit');
    assert.equal(width,412);
    assert.ok(Array.isArray(point)&&point.length===2&&point.every(Number.isSafeInteger));
  }
  const {p,ui,initial,close}=await openTrial({browser,file,width});
  const record={engine,version:browser.version(),width,height:sizes[width],path,initial,actions:[]};
  const ops={visit,full,repeat:['L+','L+','L+','L+'],predict:visit.slice(0,6)};
  assert.ok(Object.hasOwn(ops,path));
  try{
    let hand='L',first;
    for(const [index,now] of walk(ops[path]).entries()){
      const {command}=now;
      const step={index,command};
      record.actions.push(step);
      if(command){
        hand=command[0];
        const key=command[1]==='+'?'plus':command[1]==='-'?'minus':hand;
        step.press=await press(p,first??ui[key]);
        if(path==='repeat'&&index===1)first=step.press.at;
      }
      const fallback=path==='predict'&&index===6?'before':
        path==='full'&&index===73?'both':path==='full'&&index===75?'again':null;
      const name=view(engine,width,path,index)??fallback;
      Object.assign(step,await proof(p,ui,dir,name));
      if(name)step.image=name;
      try{check(now,hand,step.read,step.ink);}
      catch(e){
        if(path!=='repeat'||index<2)throw e;
        step.divergence=e.message;
        break;
      }
    }
    if(path==='predict'){
      const tap=await press(p,point);
      record.prediction={press:tap,...await proof(p,ui,dir,'after')};
      const {read,ink}=record.prediction;
      check(walk(visit)[7],'L',read,ink);
    }
    if(path==='repeat')record.extra=record.actions.filter(a=>a.index>1&&!a.divergence).length;
    if(path==='visit'){
      await p.reload();
      record.reopen=await proof(p,ui,dir);
      check(walk([])[0],'L',record.reopen.read,record.reopen.ink);
    }
    return record;
  }catch(e){record.error=e.message;throw e;}
  finally{
    try{await close();}
    finally{await save(dir,path+'.json',JSON.stringify(record,null,1)+'\n');}
  }
}

async function main([root,part='all',which='all',env='all',...points]){
  assert.ok(['all','visit','full','repeat','predict'].includes(part));
  const names=which==='all'?pieces:[which];
  names.forEach(source);
  const settings=Object.keys(engines).flatMap(engine=>[360,412].map(width=>({engine,width})));
  const chosen=settings.filter(({engine,width})=>env==='all'||env===engine+width);
  assert.ok(chosen.length);
  const prediction=part==='predict';
  if(prediction){
    assert.ok(names.length===1&&env==='webkit412'&&points.length===2&&points.every(s=>/^\d+$/.test(s)));
  }else assert.equal(points.length,0);
  await directory(root);
  for(const {engine,width} of chosen){
    const browser=await engines[engine].launch();
    try{
      for(const piece of names){
        const dir=await directory(join(root,piece+'-'+engine+width));
        for(const path of part==='all'?['visit','repeat','full']:[part]){
          try{
            const r=await trace({browser,file:source(piece),width,dir,path,point:points.map(Number)});
            if(prediction){
              const image='runs/0011/'+piece.slice(0,-2)+'/views/'+piece.slice(-2)+'/06.png';
              assert.equal(r.actions.at(-1).digest,digest(await readFile(image)),
                'Different starting frame. Inspect before.png before interpreting the coordinates.');
            }
            console.log(JSON.stringify({piece,engine,width,path,steps:r.actions.length,extra:r.extra,
              unstable:r.actions.filter(a=>a.sameFrame===false).map(a=>a.image),
              clickOrigins:r.actions.flatMap(a=>a.press?.clicks.map(e=>Number(e.trusted))??[]),
              prediction:r.prediction?.read}));
          }catch(e){
            console.error(piece,engine,width,path,e);
            process.exitCode=1;
          }
        }
      }
    }finally{await browser.close();}
  }
}
if(fileURLToPath(import.meta.url)===process.argv[1])await main(process.argv.slice(2));
