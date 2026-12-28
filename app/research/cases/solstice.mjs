import assert from 'node:assert/strict';
import {each,directory} from './paper-contact.mjs';

function desk(which,{width:w,height:h}) {
  switch(which) {
    case 'before01': {
      // The scissors and arrow on the left straight edge point towards the tip.
      const y=h-.069*h-.035*h-90+6;
      const radius=y-(h*.032+Math.min(w*.693,h*.332)*.122+73);
      return {frame:{tip:[w/2,y],radius,angle:-105,turn:1},
        pad:5,straight:true,open:'#change',fold:'#change',undo:'#undo',
        finish:[w/2,Math.round(.339*h)],
        mark:(view,n)=>view.text.includes(n===1?'한 번 오렸어요':n+'번 오렸어요')};
    }
    case 'after01': {
      const frame=async page=>{
        const box=await page.locator('#folded').boundingBox();
        const scale=box.width/804;
        assert.ok(Math.abs(box.height-1545*scale)<.05);
        return {tip:[box.x+box.width/2,box.y+1540*scale],radius:1536*scale,angle:-105,turn:1};
      };
      return {frame,pad:5,straight:true,open:'#unfold',fold:'#refold',undo:'#undo',finish:'#show',
        mark:(view,n)=>view.text.includes(n+'번 오렸어요')};
    }
    case 'before02': {
      const u=Math.min(w/360,h/760);
      return {frame:{tip:[w/2-133*u,h/2+159*u],radius:400*u,angle:-75,turn:1},
        pad:0,open:'#unfold',fold:'#fold',undo:'#undo',finish:'#quiet',
        mark:view=>view.text.includes('더 오리거나')};
    }
    case 'after02': {
      const frame=async page=>{
        const {x,y,width,height}=await page.locator('#workspace').boundingBox();
        const radius=Math.min(height*.813,width*1.18);
        return {tip:[x+width/2,y+height*.47+radius*.5],radius,angle:-105,turn:1};
      };
      return {frame,pad:5,straight:true,open:'#forward',fold:'#back',undo:'#back',finish:'#forward',
        mark:view=>view.text.includes('접힌 쪽과 둥근 끝도')};
    }
    default: throw new Error('Unknown piece');
  }
}

export function play(which,scenario,options={}) {
  return async function execute(ui) {
    const {page,tap,pen}=ui;
    const a=desk(which,ui);
    const frame=async()=>typeof a.frame==='function'?a.frame(page):a.frame;
    const open=async name=>tap(name,a.open,a.showMs??1150);
    const fold=async name=>tap(name,a.fold,a.foldMs??960);
    const cut=async(name,kind,n,opts={})=>{
      const reverse=['V','near','U'].includes(kind)?!!a.straight:!!a.curve;
      const settings={pad:a.pad,reverse,ms:1080,...options.stroke,...opts};
      const view=await pen(name,await frame(),kind,settings);
      if(n!=null && a.mark) assert.ok(a.mark(view,n),name+' → '+view.text.replaceAll('\n',' '));
      return view;
    };
    if (scenario==='blank') {
      await open('blank');
      return;
    }
    if (['edge','arc'].includes(scenario)) {
      await cut('cut',scenario==='edge'?'V':'rim',null);
      await open('first');
      return;
    }
    if (['U','near','V'].includes(scenario)) {
      await cut('cut',scenario,1);
      await open('first');
      return;
    }
    await cut('cut','V',1);
    if (scenario==='cancel') {
      await cut('interrupt','rim',null,{cancel:true,pause:540});
      await cut('retry','rim',null,{pause:540});
      await open('two');
      return;
    }
    if (scenario==='invalid') {
      const {tip:[x,y],angle,turn,radius}=await frame();
      const t=(angle+15*turn)*Math.PI/180;
      const path=[.57,.60,.65,.68,.73].map(r=>[Math.round(x+radius*r*Math.cos(t)),
        Math.round(y+radius*r*Math.sin(t))]);
      await ui.act('miss',path,1050);
      await tap('undone',a.undo,800);
      await open('one');
      return;
    }
    await open('first');
    await fold('fold');
    await cut('rim','rim',2);
    await open('two');
    await fold('undoing');
    if (scenario==='predict') {
      await tap('predicted',options.point,1000);
      return;
    }
    assert.equal(scenario,'main');
    await tap('undone',a.undo,810);
    await open('one');
    await fold('again');
    await cut('far','far',2);
    await open('latest');
    if (a.finish) await tap('keepsake',a.finish,a.finishMs??1250);
    else await ui.shot('keepsake');
  };
}

const [root,mode='core',piece='all',...coords]=process.argv.slice(2);
const pieces=['before01','before02','after01','after02'];
const targets=piece==='all'?pieces:[piece];
assert.ok(pieces.includes(piece)||piece==='all');
assert.ok(['core','extra','predict'].includes(mode));
assert.match(root,/^\.local\/[\w-]+(?:\/[\w-]+)*$/);
if (mode==='predict') {
  assert.ok(piece!=='all' && coords.length>0 && coords.length%2===0);
  assert.ok(coords.every((n,i)=>/^\d+$/.test(n)&&Number(n)<(i%2?760:360)));
} else {
  assert.equal(coords.length,0);
}
await directory(root);
for (const key of targets) {
  const source='runs/0010/'+key.slice(0,-2)+'/out/'+key.slice(-2)+'/index.html';
  const replay=(flow,suffix='',options={},filter={})=>each({
    source,root:root+'/'+key+'-'+flow+suffix,execute:play(key,flow,options),...filter
  });
  if(mode==='core') {
    for(const flow of ['main','near','U']) await replay(flow);
  } else if(mode==='extra') {
    for(const flow of ['invalid','cancel']) await replay(flow);
    if(key==='after02') await replay('blank');
    for(const flow of ['edge','arc']) {
      const first=desk(key,{width:360,height:760}).pad;
      for(const pad of [0,5,-2,17]) if(pad!==first) await replay(flow,'-'+pad,{stroke:{pad}});
    }
  } else {
    const done=new Set();
    for(let i=0;i<coords.length;i+=2) {
      const point=coords.slice(i,i+2).map(Number);
      const id=point.join('-');
      if(done.has(id)) continue;
      done.add(id);
      await replay('predict','-'+id,{point},{names:['chromium'],widths:[360]});
    }
  }
}
