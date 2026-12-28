import assert from 'node:assert/strict';
import {readFile,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {engines,mobile} from '../mobile.mjs';
export {engines};
const here = fileURLToPath(new URL('.',import.meta.url)).slice(0,-1);
assert.equal(here,process.cwd()+'/research/cutfold');
const base = process.cwd()+'/.local/cutfold/89c48b94598f3464e23453e27192bae1fdf66e84';
assert.equal(base,await realpath(base));
const source = {};
const names = ['index.html','styles.css','vertex.js','polygon.js','mousetrap.js','panel.js','cutfold.js','intersection.js','fold.js','affine.js'];
const sums = JSON.parse(await readFile(here+'/sources.json','utf8'));
for (const name of [...names,'LICENSE']) {
  const relative = name==='LICENSE' ? name : 'js/'+name;
  const file = base+'/'+relative;
  assert.equal(file,await realpath(file));
  const bytes = await readFile(file);
  const sum = createHash('sha256').update(bytes).digest('hex');
  assert.equal(sum,sums[relative],name+' changed');
  if (name!=='LICENSE') source[name] = bytes.toString('utf8');
}
// No save/load methods or XHR helper. Native requestAnimationFrame in both test engines.
source['cutfold.js'] = source['cutfold.js'].split('\n').slice(0,931).join('\n');
const body = source['index.html']
  .replace(/<!--[^]*?-->/g,'')
  .replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; connect-src 'none'">`)
  .replace(/<link [^>]*><\/link>/,() => '<style>'+source['styles.css']+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
    if (name==='xmlhttp.js') return '';
    assert.ok(source[name]);
    return '<script>\n'+source[name]+'\n</script>';
  });
assert.ok(!/xmlhttp|postcallback|invoke_request|\bsrc=|\bhref=/i.test(body));
export async function ready(page) {
  await page.waitForFunction(()=>window.cutfold?.scale_timer===0);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
}
export async function fixture(browser,width=900,height=820,isMobile=false) {
  const result=await mobile(browser,body,{width,height,isMobile,offline:true});
  const {page}=result;
  page.setDefaultTimeout(6500);
  await ready(page);
  const metrics = await page.evaluate(()=>{
    const canvas=cutfold.canvas;
    const viewport=visualViewport;
    window.events=[];
    for (const type of ['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel','mousedown','mousemove','mouseup','click','dblclick','scroll']) {
      window.addEventListener(type,e=>{
        const p=e.changedTouches?.[0]??e;
        window.events.push([type,e.isTrusted,e.target.id??'',p.clientX,p.clientY]);
      },{capture:true,passive:true});
    }
    const buttons = Object.fromEntries([...document.querySelectorAll('input')].map(e=>{
      const {x,y,width,height}=e.getBoundingClientRect();
      return [e.id,[x,y,width,height]];
    }));
    return {inner:[innerWidth,innerHeight], viewport:[viewport.width,viewport.height,viewport.scale],
      canvas:[canvas.offsetLeft,canvas.offsetTop,canvas.width,canvas.height],
      center:[canvas.offsetLeft+Math.floor(canvas.width/2),canvas.offsetTop+Math.floor(canvas.height/2)],buttons};
  });
  return {...result,metrics};
}
export async function peek(page) {
  return page.evaluate(()=>{
    const c=cutfold, a=c.canvas, g=c.getGraphics();
    const wc=Math.floor(a.width/2), hc=Math.floor(a.height/2);
    const points=p=>{
      if (!p?.points) return [];
      let v=p.points, ring=[];
      do { ring.push([v.x,v.y]); v=v.next; } while (v && v!==p.points && ring.length<1000);
      return ring;
    };
    const polygons=c.polys.map(p=>({z:p.z,face:p.faceup,points:points(p)}));
    const area=polygons.reduce((total,{points:v})=>{
      const signed=v.reduce((s,[x,y],i)=>{
        const [x1,y1]=v[(i+1)%v.length];
        return s+x*y1-y*x1;
      },0);
      return total+Math.abs(signed)/2;
    },0);
    const px = [-177,-77,-27,27,77,177].map(x=>Array.from(g.getImageData(wc+x,hc+7,1,1).data));
    return {mode:c.panel.mode, level:c.fold_level, undo:!document.getElementById('undo-button').disabled,
      help:c.panel.help_text, pcut:points(c.pcut), transform:[c.xoff,c.yoff,c.scale], polygons,area,px};
  });
}
export async function action(page,id,kind='click') {
  assert.ok(['cut','fold','undo','unfold','discard','reset','clear','help'].includes(id));
  await page.locator('#'+id+'-button')[kind]();
  await ready(page);
}
