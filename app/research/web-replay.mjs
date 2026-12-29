/** Locally replay a completed web-play session. No access to free-form answers. */
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,realpath} from 'node:fs/promises';
import {basename,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {engines} from './mobile.mjs';
import {fileApp} from './file-app.mjs';
import {touch} from './touch.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const types=new Set(['touchstart','touchend','touchcancel','pointercancel','click']);

async function snapshot(page,settle=false) {
  const capture=()=>page.screenshot({scale:'css',caret:'initial'});
  if(settle)await delay(140);
  let png=await capture();
  if(settle)for(let i=0;i<5;i++){
    await delay(90);
    const next=await capture();
    if(next.equals(png))break;
    png=next;
  }
  return digest(png);
}

async function apply(page,step,pace) {
  const {op,values}=step, checks={};
  if(op!=='start'){
    if(pace==='gaps'&&step.gap)await delay(step.gap);
    const before=await snapshot(page);
    // "seen" refers to the last frame supplied to the reviewer. This may
    // differ from the screen captured by the host immediately before input.
    checks.before=before===step.before;
    checks.changed=step.seen!==step.before;
  }
  if(op==='wait')await delay(values[0]);
  if(op==='draw'||op==='tap'){
    const points=Array.from({length:values.length/2},(_,i)=>values.slice(i*2,i*2+2));
    const onPoint=op==='draw'?async i=>{
      if(i===points.length-1)checks.held=await snapshot(page)===step.held;
    }:undefined;
    const report=await touch(page,points,{onPoint});
    const actual=report.events.filter(e=>types.has(e.type)&&(e.trusted||e.type==='click'))
      .map(e=>[e.trusted?e.type:'click-untrusted',e.target]);
    checks.events=JSON.stringify(actual)===JSON.stringify(step.events);
    checks.contact=['touchstart','touchend'].every(type=>actual.some(e=>e[0]===type));
  }
  checks.after=await snapshot(page,op!=='wait')===step.after;
  return {op,...checks};
}

// Optional observations are taken *after* the screenshot and can add latency.
export async function replay(folder,{pace='fast',observe}={}){
  if(!['fast','gaps'].includes(pace))throw Error('Use fast or gaps');
  const plan=JSON.parse(execFileSync('python3',['-B','-m','research.web_replay',folder],
    {encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024}));
  if(!Object.hasOwn(engines,plan.engine))throw Error('Unknown engine');
  const browser=await engines[plan.engine].launch();
  try {
    if(browser.version()!==plan.version)throw Error('Browser version changed');
    const uses=[];
    for(const [i,steps] of plan.actions.entries()){
      const file=resolve('.local','.web-play',basename(folder),String(i+1),'index.html');
      if(await realpath(file)!==file||digest(await readFile(file))!==plan.digests[i])throw Error('HTML changed');
      const {page,context,issues}=await fileApp(browser,file,plan.size);
      const checks=[];
      try {
        for(const [n,step] of steps.entries()){
          const result=await apply(page,step,pace);
          checks.push(result);
          if(observe)await observe({page,variant:i+1,index:n,result:{...result}});
        }
      } finally {await context.close();}
      uses.push({checks,issueCount:issues.length});
    }
    const ok=!plan.issues&&uses.every(use=>!use.issueCount&&use.checks.every(row=>
      row.after&&row.before!==false&&row.held!==false&&row.events!==false&&row.contact!==false));
    return {engine:plan.engine,version:plan.version,size:plan.size,pace,originalIssueBatches:plan.issues,uses,ok};
  } finally {await browser.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [folder,pace,...more]=process.argv.slice(2);
  if(!folder||more.length)throw Error('Usage: web-replay.mjs .local/reader [fast|gaps]');
  const result=await replay(folder,{pace});
  console.log(JSON.stringify(result));
  if(!result.ok)process.exitCode=1;
}
