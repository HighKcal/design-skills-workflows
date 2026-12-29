/** Does a correctly spelled heading prove the mark is visibly intact?
 * Two deliveries at their archived geometry. No text recognition or scoring.
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';

async function inspect({reference,picture,vector}){
  const load=async encoded=>{
    const img=new Image();
    img.src='data:image/png;base64,'+encoded;
    await img.decode();
    const canvas=document.createElement('canvas');
    if(img.width!==360||img.height!==760)throw Error('check geometry');
    canvas.width=img.width;
    canvas.height=img.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return ctx.getImageData(0,0,img.width,img.height).data;
  };
  const ref=await load(reference), actual=await load(picture);
  const title=document.querySelector('h1');
  const ink=getComputedStyle(title).color.match(/\d+/g).map(Number);
  // A fixed probe line through the two vertical strokes of the first syllable.
  const [left,right,row]=vector?[30,49,62]:[20,49,66];
  const segments=[];
  const rect=title.getBoundingClientRect();
  let changed=0,first=null,peak=0;
  for(let i=0;i<actual.length;i+=4){
    const x=(i/4)%360,y=Math.floor(i/4/360);
    if(actual[i+3]!==255||ref[i+3]!==255)throw Error('expected opaque samples');
    const diff=Math.max(...[0,1,2].map(c=>Math.abs(actual[i+c]-ref[i+c])));
    if(diff){
      if(x<Math.floor(rect.left)-1||x>Math.ceil(rect.right)+1||
         y<Math.floor(rect.top)-1||y>Math.ceil(rect.bottom)+1)throw Error('change outside heading');
      changed++;
      peak=Math.max(peak,diff);
      first??=[x,y];
    }
    if(y!==row||x<left||x>=right||!ink.every((v,c)=>v===actual[i+c]))continue;
    if(segments.length&&segments.at(-1)[1]===x-1)segments.at(-1)[1]=x;
    else segments.push([x,x]);
  }
  return {changed,first,peak,row,segments};
}

async function probe(browser,side){
  const vector=side==='before';
  const folder='runs/0011/'+side;
  const reference=await readFile(folder+'/views/01/01.png','base64');
  const {page,context,issues}=await fileApp(browser,folder+'/out/01/index.html',{width:360,height:760});
  try{
    const title=await page.evaluateHandle(vector=>{
      const heading=document.querySelector('h1');
      const name=(vector?heading.querySelector('.sr'):heading).firstChild;
      const path=heading.querySelector('svg path');
      const d=path?.getAttribute('d');
      if(name.data!=='귤등 '||vector!==!!path)throw Error('unexpected heading');
      return (word,modify)=>{
        if(name.data!==word+' ')name.data=word+' ';
        if(path){
          const line=modify?d.replace('M14 15v5M25 15v5','M19.5 15v5'):d;
          if(path.getAttribute('d')!==line)path.setAttribute('d',line);
        }
        return heading.textContent.trim();
      };
    },vector);
    const html=await page.content();
    const controls=[['original','귤등'],['spelling','굴등'],['reset','귤등'],
      ['other','굴뚝'],['restored','귤등']];
    if(vector)controls.push(['stroke','귤등'],['last','귤등']);
    for(const [kind,word] of controls){
      const text=kind==='original'
        ? await page.evaluate(()=>document.querySelector('h1').textContent.trim())
        : await title.evaluate((apply,args)=>apply(...args),[word,kind==='stroke']);
      assert.ok(text.startsWith(word));
      await page.evaluate(async()=>{
        await document.fonts.ready;
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      });
      const picture=(await page.screenshot({scale:'css',caret:'initial'})).toString('base64');
      const result=await page.evaluate(inspect,{reference,picture,vector});
      console.log(JSON.stringify({version:browser.version(),side,kind,text,...result}));
      const single=vector?kind==='stroke':word!=='귤등';
      assert.equal(result.segments.length,single?1:2);
      if(kind==='original'||(vector&&!single&&kind!=='last'))assert.equal(result.changed,0);
      if(single)assert.ok(result.changed>0);
      else assert.ok(result.peak<=1,'clear difference after restoring the heading');
    }
    assert.equal(await page.content(),html);
    assert.deepEqual(issues,[]);
  }finally{await context.close();}
}

const browser=await engines.chromium.launch();
try{for(const side of ['before','after'])await probe(browser,side);}
finally{await browser.close();}
