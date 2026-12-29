/** Additional checks. Only use controls offered by the submitted apps. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {engines,inspectLayout,stressText} from '../mobile.mjs';
import {directory} from './paper-contact.mjs';
import {source,openTrial,settle,center,target,press,proof,check} from './cuffs-play.mjs';
import {stitches,situation} from './cuffs.mjs';
import {displayed} from './cuffs-ui.mjs';
import {paintedRow} from './yarn.mjs';

const save=(dir,name,data)=>writeFile(join(dir,name),data,{flag:'wx'});
const screenshot=p=>p.screenshot({scale:'css',caret:'initial'});
function chart(ui){
  const [rows,cell,label]={
    braid:['#full .course','.braid svg','.label'],
    swatch:['#atlasRows .line','.cell','.chartY'],
    tiers:['#all .tier','.box','.index'],
    bands:['#allRows .band','.loop','.index'],
  }[ui.kind];
  const lines=[...document.querySelectorAll(rows)];
  return lines.map(line=>{
    const cells=[...line.querySelectorAll(cell)];
    const rects=cells.map(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return [x,y,width,height];
    }).sort((a,b)=>a[0]-b[0]);
    return {number:Number(line.querySelector(label).innerText),
      current:line.matches('.current,.now,.here,.focus'),rects,spoken:line.getAttribute('aria-label')};
  }).sort((a,b)=>a.rects[0][1]-b.rects[0][1]);
}

function focus(){
  return {active:document.activeElement?.id,ring:document.querySelector(':focus-visible')?.id,
    top:scrollY,height:document.documentElement.scrollHeight};
}

async function panels({p,ui,dir},out){
  for(const [hand,now] of [['L',8],['R',16]]){
    if(hand==='R')out.push(await press(p,ui.R));
    await settle(p);
    const previous=await proof(p,ui,dir,hand+'-entry');
    const before=await p.evaluate(focus);
    check(situation(),hand,previous.read,previous.ink);
    const open=await press(p,ui.chart);
    await settle(p);
    const rows=await p.evaluate(chart,ui),png=await screenshot(p);
    await save(dir,hand+'.png',png);
    const stage={hand,open,rows,before};
    out.push(stage);
    assert.deepEqual(rows.map(r=>r.number),Array.from({length:24},(_,i)=>24-i));
    assert.deepEqual(rows.filter(r=>r.current).map(r=>r.number),[now]);
    for(const row of rows){
      const {rects,number}=row;
      row.ink=await p.evaluate(paintedRow,{image:png.toString('base64'),rects});
      assert.equal(row.ink.face,stitches(hand,number).face,'chart '+hand+number);
    }
    stage.close=await press(p,ui.close);
    const current=await proof(p,ui,dir,hand+'-returned');
    stage.returned=await p.evaluate(focus);
    stage.same=previous.digest===current.digest;
    check(situation(),hand,current.read,current.ink);
  }
}

async function edit({p,ui,dir},count,apply,out,name,closer=ui.cancel){
  const open=await press(p,ui.edit);
  await settle(p);
  const button=p.locator(ui.choice).filter({hasText:new RegExp('^'+count+'$')});
  const choose=await press(p,button);
  await settle(p);
  const stage={count,open,choose,apply};
  out.push(stage);
  if(name)await save(dir,name+'.png',await screenshot(p));
  stage.finish=await press(p,apply?ui.apply:closer);
  await settle(p);
  return stage;
}

async function edits(t,out){
  const {p,ui,dir}=t;
  for(const [count,apply] of [[2,false],[2,true],[23,false],[0,true]]){
    const stage=await edit(t,count,apply,out,'edit-'+count+'-'+apply);
    const read=await proof(p,ui,dir);
    stage.result=read;
    const L=count===2&&!apply?7:count===0?0:2;
    check(situation(L), 'L',read.read,read.ink);
  }
  const minus=p.locator(ui.minus);
  if(await minus.isVisible()){
    const contact=await press(p,ui.minus);
    const row=await proof(p,ui,dir);
    out.push({contact,row});
    check(situation(0),'L',row.read,row.ink);
  }
  const contact=await press(p,ui.plus);
  const result=await proof(p,ui,dir);
  out.push({contact,result});
  check(situation(1),'L',result.read,result.ink);
}

async function tail(t,out,hand='L'){
  const {p,ui,dir}=t;
  const right=hand==='R';
  const now=count=>right?situation(7,count):situation(count);
  const prefix=right?'right-':'';
  if(right){
    out.push({hand:await press(p,ui.R)});
    await settle(p);
  }
  await edit(t,23,true,out);
  const before=await proof(p,ui,dir,prefix+'last');
  check(now(23),hand,before.read,before.ink);
  const complete=await press(p,ui.plus);
  const first=await proof(p,ui,dir,prefix+'one');
  check(now(24),hand,first.read,first.ink);
  const at=complete.at;
  const extra=await press(p,at);
  const result=await proof(p,ui,dir,prefix+'same');
  out.push({complete,first,extra,result});
  const again=await press(p,at);
  const second=await proof(p,ui,dir,prefix+'twice');
  out.push({again,second});
}

async function quick(t,out){
  const {p,ui,dir}=t;
  await edit(t,23,true,out);
  const at=await center(p,ui.plus);
  const slot=await p.evaluate(target,at);
  // No injected pause between these two public touch commands.
  const report=await p.evaluateHandle(()=>{
    const a=[];
    const capture=e=>{
      const b=e.target.closest('button'),pt=e.changedTouches?.[0]??e;
      a.push({type:e.type,time:e.timeStamp,trusted:e.isTrusted,id:b?.id,
        text:b?.innerText,x:pt.clientX,y:pt.clientY});
    };
    const events=['touchstart','touchend','click'];
    for(const type of events)window.addEventListener(type,capture,{passive:true,capture:true});
    return ()=>{
      for(const type of events)window.removeEventListener(type,capture,true);
      return a;
    };
  });
  try{
    await p.touchscreen.tap(...at);
    await p.touchscreen.tap(...at);
    await p.waitForTimeout(320);
    const events=await report.evaluate(f=>f());
    const result=await proof(p,ui,dir,'rapid');
    out.push({at,slot,events,result});
  }finally{await report.dispose();}
}

async function layout({p,ui,dir},out){
  for(const large of [false,true]){
    if(large)await stressText(p);
    await settle(p);
    const read=await p.evaluate(displayed,ui);
    out.push({large,layout:await inspectLayout(p),read});
    await save(dir,large?'text.png':'entry.png',await screenshot(p));
  }
}

async function afterDialog({p,ui,dir},stage,point,image){
  stage.next=await press(p,point);
  await settle(p);
  stage.dialog=await p.evaluate(()=>document.querySelector('dialog[open]')?.id??null);
  const {rects,chart,...read}=await p.evaluate(displayed,ui);
  stage.read=read;
  await save(dir,image,await screenshot(p));
}

// The top and bottom exits can uncover different commands.
async function dismiss(t,out){
  const {p,ui,dir}=t;
  for(const exit of ['top','bottom']){
    await p.reload();
    await settle(p);
    const closer=exit==='top'?'dialog[open] button[aria-label*="닫기"]':ui.cancel;
    const stage=await edit(t,24,false,out,undefined,closer);
    stage.exit=exit;
    stage.closed=await proof(p,ui,dir,exit+'-closed');
    check(situation(),'L',stage.closed.read,stage.closed.ink);
    await afterDialog(t,stage,stage.finish.at,exit+'-next.png');
  }
}

async function resume(t,out){
  const {p,ui,dir}=t;
  for(const apply of [false,true]){
    for(const to of ['same','plus','minus']){
      await p.reload();
      await settle(p);
      const stage=await edit(t,12,apply,out);
      stage.to=to;
      const suffix=(apply?'apply':'cancel')+'-'+to;
      stage.closed=await proof(p,ui,dir,'return-'+suffix);
      check(situation(apply?12:7),'L',stage.closed.read,stage.closed.ink);
      await afterDialog(t,stage,to==='same'?stage.finish.at:ui[to],'tap-'+suffix+'.png');
    }
  }
}

const reverseTail=(t,out)=>tail(t,out,'R');
const modes={panels,edits,tail,quick,layout,resume,reverseTail,dismiss};
const [root,which,env='all',...wanted]=process.argv.slice(2);
const pieces=which==='all'?['before01','before02','after01','after02']:[which];
pieces.forEach(source);
const names=wanted.length?wanted:Object.keys(modes);
assert.ok(names.every(n=>Object.hasOwn(modes,n)));
const settings=Object.keys(engines).flatMap(engine=>[360,412].map(width=>({engine,width})))
  .filter(({engine,width})=>env==='all'||env===engine+width);
assert.ok(settings.length);
await directory(root);
for(const {engine,width} of settings){
  const browser=await engines[engine].launch();
  try{
    for(const piece of pieces){
      const dir=await directory(join(root,piece+'-'+engine+width));
      for(const mode of names){
        const file=source(piece);
        const trial=await openTrial({browser,file,width});
        const out=[];
        try{
          await modes[mode]({...trial,dir},out);
          console.log(JSON.stringify({piece,engine,width,mode,steps:out.length}));
        }catch(e){
          console.error(piece,engine,width,mode,e);
          process.exitCode=1;
        }finally{
          await trial.close();
          await save(dir,mode+'.json',JSON.stringify(out,null,1)+'\n');
        }
      }
    }
  }finally{await browser.close();}
}
