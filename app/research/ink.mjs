/**
 * Check single-colour labels over varying artwork in a static DPR-1 test page.
 * The caller selects non-overlapping leaf text boxes and optional currentColor SVGs.
 * A low sample flags the position for inspection. This is not a WCAG verdict.
 */
import assert from 'node:assert/strict';

export function contrast(first, second) {
  function luminance(rgb) {
    const [r,g,b] = rgb.map(n => n / 255).map(
      v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return .2126*r + .7152*g + .0722*b;
  }
  const [light, dark] = [first, second].map(luminance).sort((a,b) => b-a);
  return (light+.05)/(dark+.05);
}

async function labels(page,selector) {
  return page.evaluate(async query => {
    await document.fonts.ready;
    if (devicePixelRatio !== 1 || scrollY || scrollX || visualViewport.scale !== 1)
      throw Error('Use DPR 1, unzoomed at the top of the document');
    return Array.from(document.querySelectorAll(query), el => {
      const s=getComputedStyle(el), {x,y,width,height}=el.getBoundingClientRect();
      const svg = el instanceof SVGSVGElement;
      const css = svg ? s.color : s.webkitTextFillColor || s.color;
      if (!/^rgb\(\d+, \d+, \d+\)$/.test(css) || (!svg && el.childElementCount))
        throw Error('Use opaque sRGB text leaves or single-colour currentColor SVGs');
      return {
        rgb:css.match(/\d+/g).map(Number), rect:[x,y,width,height],
        svg, size:parseFloat(s.fontSize), weight:parseInt(s.fontWeight,10),
      };
    });
  },selector);
}

async function sample(page, pngs, nodes) {
  return page.evaluate(async ({images,nodes}) => {
    const frames = await Promise.all(images.map(async data => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + data;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width=img.width; canvas.height=img.height;
      const context=canvas.getContext('2d');
      context.drawImage(img,0,0);
      return context.getImageData(0,0,canvas.width,canvas.height);
    }));
    const [base,back,black,white,again]=frames;
    if (!frames.every(f => f.width===base.width && f.height===base.height))
      throw Error('The document resized between captures');
    return nodes.map(({rect:[x,y,w,h],rgb}) => {
      const groups=new Map();
      const x0=Math.max(0,Math.floor(x)), x1=Math.min(base.width,Math.ceil(x+w));
      const y0=Math.max(0,Math.floor(y)), y1=Math.min(base.height,Math.ceil(y+h));
      for (let j=y0; j<y1; j++) for (let i=x0; i<x1; i++) {
        const p=(base.width*j+i)*4;
        if ([0,1,2].some(c=>base.data[p+c]!==again.data[p+c]))
          throw Error('Label area changed at '+[i,j,rgb,base.data[p],again.data[p]]);
        const cover = Math.min(...[0,1,2].map(c => white.data[p+c]-black.data[p+c]));
        if (cover <= 0) continue;
        // Large residuals suggest animated layers, blends, or a second colour in the region.
        for (let c=0;c<3;c++) {
          const expected=black.data[p+c]+rgb[c]*(white.data[p+c]-black.data[p+c])/255;
          if (cover===255 && Math.abs(base.data[p+c]-expected)>1)
            throw Error('Unexpected paint at '+[i,j,rgb,c,cover,base.data[p+c],expected]);
        }
        const bg=Array.from(back.data.subarray(p,p+3));
        const band = cover>=245 ? 'solid' : 'edge';
        const key=band+bg.join(',');
        if(!groups.has(key)) groups.set(key,{band,bg,point:[i,j],count:0});
        groups.get(key).count++;
      }
      return Array.from(groups.values());
    });
  },{images:pngs.map(bytes=>bytes.toString('base64')), nodes});
}

export async function ink(page, {text,svg}) {
  const selector=[text,svg].filter(Boolean).join(',');
  assert.ok(selector,'Select at least one label');
  const nodes=await labels(page,selector);
  assert.ok(nodes.length,'No labels matched');
  const shot = style=>page.screenshot({fullPage:true,style});
  const base=await shot();
  const mask = color =>
    (text ? text+'{-webkit-text-fill-color:'+color+'!important}' : '') +
    (svg ? svg+'{color:'+color+'!important}' : '');
  const frames=[base];
  for (const color of ['transparent','#000','#fff']) frames.push(await shot(mask(color)));
  assert.deepEqual(await labels(page,selector),nodes,'Label geometry or colour changed');
  frames.push(await shot());
  const paints=await sample(page,frames,nodes);
  return nodes.map((node,i)=>{
    const reference=(node.size>=24 || (node.size>=14*4/3 && node.weight>=700)) ? 3 : 4.5;
    const parts={};
    for (const band of ['solid','edge']) {
      const group=paints[i].filter(g => g.band===band);
      if (!group.length) {
        parts[band]=null;
        continue;
      }
      const measured=group.map(g=>({...g,ratio:contrast(node.rgb,g.bg)}));
      const {ratio,bg,point}=measured.reduce((a,b)=>a.ratio<=b.ratio ? a : b);
      parts[band]={ratio,bg,point,count:group.reduce((n,g)=>n+g.count,0)};
    }
    return {...node, reference:node.svg ? null : reference, ...parts};
  });
}
