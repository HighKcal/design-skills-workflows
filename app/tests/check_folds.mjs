/** Render controlled fixture images, using one known path rendered by Canvas and SVG. */
import { chromium, webkit } from "playwright";

const palettes = [
  [[244,228,198], [15,36,64]], [[15,36,64],[244,228,198]], [[10,85,10],[244,15,15]],
];

function render({n,r,cx,cy,phase,mode,renderer,fg,bg}) {
  const disc = 'M'+(cx-r)+' '+cy+' a'+r+' '+r+' 0 1 0 '+(2*r)+' 0 a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0 Z';
  let d = disc;
  function p(deg,x,y=0) {
    const a = Math.PI*deg/180;
    return (cx+r*(x*Math.cos(a)-y*Math.sin(a)))+' '+(cy+r*(x*Math.sin(a)+y*Math.cos(a)))+' ';
  }
  if (mode!=='clear') for (let i=0;i<6;i++) {
    const axis=phase+i*60;
    d+=' M'+p(axis,.445);
    for (const s of [1,-1]) {
      if (mode==='U') d+=' Q'+p(axis,.55,.18*s);
      else d+=' L'+p(axis,.55,.09*s)+'L';
      d+=p(axis,.55+.105*s);
    }
    d+='Z';
    for (const s of [-1,1]) {
      const rad=mode==='bridge' ? 1-2.5/r : 1;
      const rot=mode==='rotate';
      const a=axis+(rot ? 9.5+(s===1 ? 0 : 30) : s*9.5);
      const sign=rot || (mode==='one' && i===0) ? 1 : s;
      const rim=(t,depth)=>p(a+sign*t*5.5,rad-depth);
      d+=' M'+rim(-1,0);
      for(let k=-19;k<=20;k++) {
        const t=k/20;
        d+=' L'+rim(t,.1*(1-t*t)*(1+.6*t));
      }
      for(let k=20;k>=-20;k--) d+=' L'+rim(k/20,mode==='bridge'?0:-.02);
      d+='Z';
    }
  }
  const fill='rgb('+fg+')';
  document.body.style.background='rgb('+bg+')';
  if (renderer==='svg') {
    document.body.innerHTML='<svg width="'+n+'" height="'+n+'"><clipPath id="s"><path d="'+disc+'"/></clipPath>'+
      '<path clip-path="url(#s)" fill="'+fill+'" fill-rule="evenodd" d="'+d+'"/></svg>';
  } else {
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=n;
    document.body.replaceChildren(canvas);
    const g=canvas.getContext("2d");
    g.clip(new Path2D(disc));
    g.fillStyle=fill;
    g.fill(new Path2D(d),"evenodd");
  }
}

for (const engine of [chromium,webkit]) {
  const browser=await engine.launch({headless:true});
  try {
    for (const [width,height,r,phase] of [[360,760,144,-29.92],[430,850,168,.1]]) {
      const n=2*r+10, cx=n/2+.2, cy=n/2-.35;
      const context=await browser.newContext({viewport:{width,height},offline:true,deviceScaleFactor:1,isMobile:true,hasTouch:true});
      const page=await context.newPage();
      await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"></body>');
      for(const renderer of ['canvas','svg']) for(const [fg,bg] of palettes) {
        for(const mode of ['clear','V','U','one','rotate','bridge']) {
          const row={engine:engine.name(),version:browser.version(),width,height,r,n,cx,cy,phase,renderer,fg,bg,mode};
          await page.evaluate(render,row);
          const png=await page.screenshot({clip:{x:0,y:0,width:n,height:n}});
          console.log(JSON.stringify({...row,png:png.toString('base64')}));
        }
      }
      await context.close();
    }
  } finally {await browser.close()}
}
