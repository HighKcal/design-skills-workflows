/** Observe only the controls, text and stitch geometry exposed by a delivery. */
export function controls(){
  const exists=s=>!!document.querySelector(s);
  const common={L:'#left',R:'#right',minus:'#undo',cancel:'#cancel'};
  if(exists('#mini .course'))return {...common,kind:'braid',plus:'#done',
    chart:'#openChart',close:'#chart .close',edit:'#openEdit',choice:'#choices button',apply:'#apply'};
  if(exists('#swatch .knit'))return {...common,kind:'swatch',plus:'#complete',
    chart:'#showChart',close:'#atlasBack',edit:'#adjust',choice:'#numbers button',apply:'#save'};
  if(exists('#strip .band'))return {kind:'bands',L:'.hands button:first-child',R:'.hands button:last-child',
    plus:'#advance',minus:'#undoOne',chart:'#working .expand',close:'#map .dismiss',edit:'#adjust',
    choice:'#choices button',apply:'#confirm',cancel:'#cancel'};
  if(exists('#near .tier'))return {...common,kind:'tiers',plus:'#next',
    chart:'#openMap',close:'#map .close',edit:'#edit',choice:'#choices button',apply:'#save'};
  throw Error('Not a recognised delivery');
}

export function displayed(ui){
  const q=sel=>document.querySelector(sel);
  const all=sel=>[...document.querySelectorAll(sel)];
  const text=sel=>q(sel)?.innerText?.trim()||'';
  const box=node=>{
    const {x,y,width,height}=node.getBoundingClientRect();
    return [x,y,width,height];
  };
  const horizontal=nodes=>nodes.map(box).sort((a,b)=>a[0]-b[0]);
  function divide(node){
    const [x,y,w,h]=box(node);
    return Array.from({length:8},(_,i)=>[x+w*i/8,y,w/8,h]);
  }
  const visible=sel=>Boolean(q(sel)?.getClientRects().length);
  const pressed=['L','R'].filter(key=>q(ui[key]).getAttribute('aria-pressed')==='true');
  const counter={bands:' .record b',tiers:' .total'}[ui.kind]??' small';
  const getCount=sel=>Number(text(sel+counter).match(/\d+/)?.[0]??NaN);
  const top={kind:ui.kind,pressed,done:[getCount(ui.L),getCount(ui.R)],overflow:document.documentElement.scrollWidth-innerWidth};
  if(ui.kind==='braid'){
    // The last yarn remains in the DOM after the instructions disappear.
    const active=visible('#reading');
    return {...top,
      next:active?Number(text('#round')):null,
      first:active?text('#reading .yarn'):'',
      end:visible('#finished')?text('#finished'):'',
      marked:Number(text('#mini .current .label')),
      groups:all('#mini .current .runs span').map(e=>Number(e.innerText)),
      rects:horizontal(all('#mini .current .braid svg')),
    };
  }
  if(ui.kind==='swatch'){
    return {...top,
      next:visible('#info .step')?Number(text('#info .step strong')):null,
      first:text('#info .first'),
      end:text('#info .finish'),
      marked:visible('#swatch .current .no')?Number(text('#swatch .current .no')):null,
      groups:all('#swatch .current .grouped b').map(e=>Number(e.innerText)),
      rects:visible('#swatch .current')?divide(q('#swatch .current .knit>svg')):[],
    };
  }
  if(ui.kind==='bands'){
    const active=visible('#working');
    const cells=active?all('#strip .here .stitch'):[];
    return {...top,
      next:active?Number(text('#num')):null,
      first:active?text('#start'):'',
      following:active?text('#following'):'',
      end:active?'':text('#finishTitle'),
      marked:active?Number(text('#strip .here .index')):null,
      letters:cells.sort((a,b)=>box(a)[0]-box(b)[0]).map(el=>el.innerText.trim()).join(''),
      rects:horizontal(cells),
    };
  }
  if(ui.kind==='tiers'){
    const active=visible('#guide');
    return {...top,
      next:active?Number(text('#row')):null,
      first:active?text('#first'):'',
      end:active?'':text('#celebrate'),
      marked:active?Number(text('#near .focus .index')):null,
      groups:active?all('#runs .group b').map(el=>parseInt(el.innerText,10)):[],
      rects:active?horizontal(all('#runs .stitches svg')):[],
      chart:active?horizontal(all('#near .focus .strip .box')):[],
    };
  }
  throw Error('Check readout');
}
