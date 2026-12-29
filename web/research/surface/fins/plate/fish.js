// 금빛 소매. A cut line is shared by its two neighbouring pieces.
const Goldfish = (() => {
  const points = {
    a:[91,302], b:[231,219], c:[311,221], d:[394,256], e:[486,320], f:[510,375],
    g:[460,423], h:[392,466], j:[224,475], l:[88,331], m:[148,411], o:[278,318],
    p:[226,407], q:[265,396], r:[294,491], s:[305,381], t:[163,341], u:[327,287],
    v:[402,329], w:[345,368], x:[391,388],
    i:[365,241], db:[426,126], dc:[536,90], dd:[476,212],
    n:[370,579], z:[448,549], k:[222,598],
    ua:[598,251], ub:[740,180], uc:[720,332], ud:[642,402], y:[557,426],
    la:[666,519], lb:[677,703], lc:[551,637], ld:[494,544],
    tu:[587,324], tv:[604,373], lu:[535,523], lv:[602,523], low:[494,400]
  }
  const graph = new Map(), panes = [], ember = {}
  function edge(a,b,...c) {
    graph.set([a,b].join('/'), {a,b,c,path:'M'+points[a]+' C'+c+' '+points[b], count:0})
  }
  function cut(id, color, warm, angle, grain, names) {
    const loop = names.split(' ')
    let path = 'M'+points[loop[0]]
    loop.forEach((a,i) => {
      const b = loop[(i+1)%loop.length]
      const part = graph.get(a+'/'+b) || graph.get(b+'/'+a)
      if (!part) throw Error(id+' is missing '+a+'/'+b)
      part.count++
      if (part.count>2) throw Error('Too many edges '+part.path)
      const [x,y,X,Y] = part.c
      path += ' C'+(part.a===a ? part.c : [X,Y,x,y])+' '+points[b]
    })
    ember[id]="#"+warm
    panes.push({ id, color:'#'+color, angle, grain, path:path+' Z' })
  }

  // Face, gill cover and the ridge of the spine.
  edge('a','b',130,269,158,226)
  edge('b','c',262,212,289,215)
  edge('c','i',329,226,346,233)
  edge('i','d',378,248,390,255)
  edge('d','e',436,281,453,310)
  edge('e','f',489,338,511,351)
  edge('f','low',507,385,503,394)
  edge('low','g',485,411,473,417)
  edge('g','h',435,441,416,454)
  edge('j','m',193,461,166,438)
  edge('m','l',130,391,125,362)
  edge('l','a',79,323,90,313)
  edge('b','o',272,239,285,282)
  edge('o','p',271,356,253,388)
  edge('p','m',199,424,168,422)
  edge('o','t',225,318,198,340)
  edge('t','l',120,330,108,344)
  edge('t','m',156,358,150,393)
  cut('crown','137476','ed6322',-26,1,'a b o t l')
  cut('jaw','efb45d','ffd388',62,0,'l t m')
  cut('cheek','52b891','fcac23',-20,1,'t o p m')

  edge('c','u',330,238,336,263)
  edge('d','v',414,288,411,313)
  edge('o','u',299,313,314,303)
  edge('u','v',356,288,387,303)
  edge('v','f',450,338,489,357)
  edge('u','w',351,308,357,342)
  edge('v','x',406,352,401,372)
  edge('x','low',429,377,461,385)
  edge('w','x',366,368,380,377)
  edge('p','q',240,406,252,403)
  edge('q','s',278,387,290,383)
  edge('s','w',323,379,337,375)
  edge('x','h',396,414,396,442)
  edge('w','h',365,396,378,429)
  edge('q','r',265,432,274,466)
  edge('j','r',246,486,270,492)
  cut('nape','14354d','ad1e24',58,1,'b c u o')
  cut('back','166471','d24612',29,2,'c i d v u')
  cut('ridge','22a287','fc901e',30,0,'d e f v')
  cut('gill','84cdb6','ffba1c',-12,2,'o u w s q p')
  cut('scale','d99319','e6660c',31,1,'u v x w')
  cut('side','167b7c','a82414',33,0,'v f low x')
  cut('flank','439785','f89a0d',-13,2,'x low g h')
  cut('breast','fbeba6','ffe7a9',63,1,'w x h')
  cut('belly','f6e5b3','ffe6a6',30,0,'m p q r j')

  // Curves of the fins continue through the round outer rail.
  edge('c','db',336,177,369,139)
  edge('db','dc',467,113,477,137)
  edge('dc','dd',525,143,479,175)
  edge('dd','e',472,251,513,286)
  edge('db','i',391,160,368,199)
  edge('dc','d',473,153,410,175)
  cut('crest','60bbb7','f08a10',-56,0,'c db i')
  cut('dorsal','1d4f61','a72618',-51,1,'i db dc d')
  cut('tip','f9ce5e','ffad3a',-63,0,'d dc dd e')
  edge('j','k',236,529,219,558)
  edge('k','r',245,559,284,549)
  edge('r','n',312,528,343,552)
  edge('n','z',390,570,404,570)
  edge('h','z',408,506,427,539)
  edge('s','z',337,467,351,524)
  edge('s','n',299,460,324,534)
  cut('pelvic','eb8722','d13212',-57,0,'j r k')
  cut('sleeve','1e6678','e3451c',55,1,'q s n r')
  cut('fan','73c8b0','fdbf31',58,0,'s z n')
  cut('cuff','13556a','db3211',54,1,'s w h z')

  // The last few cuts close on the same radius as the brass hoop.
  function arc(a,start,b,end) {
    const alpha=start*Math.PI/180, beta=end*Math.PI/180
    const k = 4/3*Math.tan((beta-alpha)/4)*296
    const x=410+296*Math.cos(alpha), y=413+296*Math.sin(alpha)
    const u=410+296*Math.cos(beta), v=413+296*Math.sin(beta)
    points[a]=[x,y]
    points[b]=[u,v]
    edge(a,b,x-k*Math.sin(alpha),y+k*Math.cos(alpha),u+k*Math.sin(beta),v-k*Math.cos(beta))
  }
  arc('wa',146,'wb',108)
  arc('wb',108,'wc',89)
  arc('wc',89,'wd',73)
  arc('wd',73,'we',55.11)
  Object.assign(points,{wf:[289,636],wg:[455,608]})

  // Veil tail.
  edge('e','ua',518,313,535,267)
  edge('ua','ub',654,236,688,269)
  edge('ub','uc',760,252,757,287)
  edge('uc','ud',675,389,674,374)
  edge('ud','y',621,421,580,409)
  edge('y','la',580,451,628,464)
  edge('la','lb',707,583,679,630)
  edge('lb','we',638,668,616.75,673.26)
  edge('we','lc',570.02,651.46,560.55,645.55)
  edge('lc','ld',516,612,504,580)
  edge('ld','g',481,486,515,457)
  edge('f','tu',535,357,553,340)
  edge('tu','ub',658,290,711,274)
  edge('f','tv',543,371,574,385)
  edge('tv','uc',652,354,670,371)
  edge('f','y',538,413,555,419)
  edge('low','lv',545,427,575,476)
  edge('lv','lb',636,585,659,623)
  edge('low','lu',515,440,510,488)
  edge('lu','lb',585,580,628,626)
  cut('streamer','25988f','e34a12',-28,1,'e ua ub tu f')
  cut('ribbon','9bdabd','febf44',-25,0,'f tu ub uc tv')
  cut('hem','116358','ba2a1b',-10,1,'f tv uc ud y')
  cut('wave','178d93','f86317',48,1,'f y la lb lv low')
  cut('silk','f5b53a','ff8e09',48,0,'low lv lb lu')
  cut('tassel','095f63','c51d12',58,1,'low lu lb we lc ld g')

  edge('wa','wf',206,623,225,647)
  edge('wf','wg',350,626,387,608)
  edge('wg','lc',506,608,527,625)
  edge('wf','lc',379,673,437,658)
  edge('wc','lc',461,692,481,677)
  cut('pool','d48026','108578',-35,0,'wa wb wc lc wf')
  cut('crestwater','fbe193','83d1b3',-11,1,'wf lc wg')
  cut('deep','b94820','115766',-29,2,'wc wd we lc')

  for (const part of graph.values()) {
    if(!part.count) throw Error('Unused '+part.path)
  }
  return {
    span:800, tilt:0.092, offset:-22,
    panes, ember, seams:[...graph.values()], points,
    pins:['wa'],
    rail:{x:410,y:413,r:296},
    eye:{x:167,y:294,r:20}
  }
})()
