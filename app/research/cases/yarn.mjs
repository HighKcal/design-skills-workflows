/** Read a fixed, DPR-1 image of stitch cells independently of the labels. */
export async function paintedRow({image,rects}){
  if(!Array.isArray(rects)||rects.length!==8)throw Error('Check stitch count');
  if(devicePixelRatio!==1||visualViewport.scale!==1||visualViewport.offsetTop||visualViewport.offsetLeft)
    throw Error('Check pixel density and zoom');
  const img=new Image();
  img.src='data:image/png;base64,'+image;
  await img.decode();
  const canvas=document.createElement('canvas');
  canvas.width=img.width;
  canvas.height=img.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const {width,height,data:pixels}=ctx.getImageData(0,0,img.width,img.height);
  const tone=[],support=[];
  // Local to this case: eight separated cells sharing a horizontal line
  // through their middle halves. Ignore only subpixel rounding at seams.
  let right=-Infinity,top=-Infinity,bottom=Infinity;
  for(const [x,y,w,h] of rects){
    top=Math.max(top,y+h*.25);
    bottom=Math.min(bottom,y+h*.75);
    if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||x+w>width||y+h>height||
       w<5||h<5||x<right-.02||top>=bottom){
      throw Error('Check cell geometry');
    }
    right=x+w;
    // Ignore boundaries and very pale background. Require a dominant hue.
    let total=0,cool=0,warm=0;
    for(let j=Math.ceil(y+.18*h); j<y+.82*h; ++j){
      for(let i=Math.ceil(x+.18*w); i<x+.82*w; ++i){
        const base=4*(j*width+i);
        if(pixels[base+3]===255){
          const diff=pixels[base]-pixels[base+2];
          if(diff>=24)warm++;
          if(diff<=-16)cool++;
        }
        total++;
      }
    }
    const fraction=Math.max(warm,cool)/total;
    support.push(fraction);
    tone.push(fraction<.35||Math.min(warm,cool)>.15*total?'?':warm>cool?'귤':'쪽');
  }
  return {face:tone.join(''),support:Math.min(...support)};
}
