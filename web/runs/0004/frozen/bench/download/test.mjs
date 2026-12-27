import { strict as assert } from 'node:assert';
import { checkDownload } from './check.mjs';
const W='Warm-up', S='Study', A='46.122.14', B='46.122.18', a='24780.jpg', b='24781.jpg';
const nw='Trace the café edge.', ns='Follow the oval!';
const cr='Image source: The Metropolitan Museum of Art • CC0';
const expect=(w=nw,s=ns)=>({warm:{number:A,note:w},study:{number:B,note:s}});
const block=(role,num,file,note)=>[role,'Object: '+num,'JPEG: '+file,'Tracing note: '+note].join('\n');
const pair=(w=nw,s=ns)=>block(W,A,a,w)+'\n\n'+block(S,B,b,s)+'\n\n'+cr;
const normal=pair(), columns=[W+' | '+S,A+' | '+B,a+' | '+b,nw+' | '+ns,cr].join('\n');
const counts={pass:0,fail:0,review:0};
let errors=0;
function check(want,id,input,expected=expect(),options) {
  const report=checkDownload(typeof input==='string'?Buffer.from(input):input,expected,options);
  counts[report.verdict]++;
  if (report.verdict!==want) {
    console.error(id,'expected',want,'saw',report.verdict,report.reasons);
    errors++;
  }
}
const swap=(s,x,y)=>s.replace(x,'@temp@').replace(y,x).replace('@temp@',y);
check('pass','normal',normal);
check('pass','one line', [W,A,a,nw,S,B,b,ns,cr].join(' | '));
check('pass','labels at end',[a,A,nw,W,b,B,ns,S,cr].join('\n'));
check('pass','middle labels, TSV', [a+'\t'+W+'\t'+A+'\t'+nw,b+'\t'+S+'\t'+B+'\t'+ns,cr].join('\n'));
check('pass','CSV',[cr,[W,A,a,'"'+nw+'"'].join(','),[S,B,b,'"'+ns+'"'].join(',')].join('\n'));
check('pass','columns',columns);
check('pass','notes next to header',[W+': '+nw,a,A,S+': '+ns,b,B,cr].join('\n'));
check('pass','dash labels',normal.replaceAll(': ',' — '));
check('pass','formatted labels',normal.replaceAll('Tracing note: ','**Your note**: '));
check('pass','quoted text',normal.replace(nw,'“'+nw+'”').replace(ns,'"'+ns+'"'));
check('pass','source before data',[cr,normal.slice(0,-cr.length)].join('\n'));
check('pass','titles repeated',normal.replaceAll('Object:', 'Sword Guard (Tsuba)\nObject:'));
check('pass','paths and units',normal.replaceAll('JPEG: ', 'JPEG: ./assets/').replaceAll('JPEG:', 'Photo:'));
check('review','prior phrase before note',normal.replace(nw,'Keep this first: '+nw));
check('review','added sentence after comma',normal.replace(ns,ns+', with arrows.'));
check('review','possible HTML fragment','<h1>Paper cuts</h1>\n'+normal);
check('review','possible bad Unicode','\ufffd'+normal);
check('review','bare UTF16',Buffer.from(normal,'utf16le'));
check('pass','relative paths',normal.replaceAll('JPEG: ','JPEG: assets/'));
check('pass','NFD BOM CRLF','\ufeff'+normal.normalize('NFD').replaceAll('\n','\r\n'));
check('pass','UTF16LE',Buffer.from('\ufeff'+normal,'utf16le'));
check('pass','UTF16BE',Buffer.from('\ufeff'+normal,'utf16le').swap16());
for (const label of ['WARM UP','warmup','Warm‑up','Warm–Up','Warm\u00a0Up','Warm\u2003up'])
  check('pass',label,normal.replace(W,label).replaceAll('\n','\r'));
check('pass','notes trimmed',normal,expect('  '+nw+'\n','\t'+ns));
for (const [w,s] of [['Same','Same'],['One!','One! Two!'],['A','B'],['[slot].*? (1)','a+b^$|{}\\'],
   ['First\nStudy\n'+B+'\n'+b+'\n'+cr,'Ellipses… 🦋'],['Trace '+B+' and '+S,'Compare '+a+' with '+W]]) {
  check('pass','notes '+w,pair(w,s),expect(w,s));
}
for (const [x,y] of [[W,S],[A,B],[a,b],[nw,ns]]) {
  check('fail','swapped '+x,swap(normal,x,y));
  check('fail','swapped columns '+x,swap(columns,x,y));
  check('fail','duplicated '+x,normal.replace(y,x));
}
for (const val of [W,S,A,B,a,b,nw,ns,'The Metropolitan Museum of Art','CC0'])
  check('fail','missing '+val,normal.replace(val,''));
check('fail','credit duplicated',normal+'\n'+cr);
check('fail','license duplicated','CC0\n'+normal);
check('fail','credit ONLY in note',pair('My note '+cr,ns).slice(0,-cr.length),expect('My note '+cr));
check('fail','filename ONLY in note',pair('See '+b+' here',ns).replace('JPEG: '+b,'JPEG: '+a),expect('See '+b+' here'));
check('fail','identical note present once',pair(nw,'different'),expect(nw,nw));
check('fail','one note nested in other',pair('One! Two!','wrong'),expect('One! Two!','One!'));
for (const x of ['124780.jpg','24780.JPG','24780.jpeg','X24780.jpg','24780.jpg.txt','old-24780.jpg'])
  check('fail','file '+x,normal.replace(a,x));
for (const x of ['146.122.14','46.122.145','46x122x14','46.122.14a','1.46.122.14'])
  check('fail','object '+x,normal.replace(A,x));
check('fail','whole exercises reversed',[block(S,B,b,ns),block(W,A,a,nw),cr].join('\n'));
check('fail','wrong note punctuation',normal.replace('oval!','oval?'));
check('fail','HTML','<!doctype html>\n'+normal);
check('fail','PDF','%PDF-1.7\n'+normal);
check('fail','empty','');
check('review','foreign encoding',Buffer.from(normal,'latin1'));
check('review','NUL',normal+'\0');
check('review','extra note label',normal+'\nTracing note: Not the current note.');
check('review','suspicious filename prefix',normal.replace(a,'archive@'+a));
check('review','suspicious filename suffix',normal.replace(a,a+'~'));
check('review','trailing stale content',normal+'\nOLD NOTE',expect(),{staleNotes:['OLD NOTE']});
check('pass','superseded note part of new note',normal,expect(),{staleNotes:['Trace the café']});
check('review','unexpected identifying values',normal+'\n36.120.187 24627.jpg');
check('review','ambiguous labels','Warm-up and Study\n'+normal);
check('review','ambiguous note equals field',pair(W,ns),expect(W,ns));
check('review','ambiguous note equals source',pair('CC0',ns),expect('CC0',ns));
check('review','extra note copy',normal+'\n'+nw);
check('review','changed spacing',normal.replace('the café','the   café'));
check('review','line wrapping',normal.replace('the café','the\ncafé'));
check('review','added words',normal.replace(nw,nw+' More.'));
check('review','prefix words',normal.replace(nw,'Ignore '+nw));
check('review','appended clause',normal.replace(nw,nw+', but skip this.'));
check('review','alias credit',normal.replace('The Metropolitan Museum of Art','The Met'));
check('review','unstructured grouping',[W,S,A,a,nw,B,b,ns,cr].join('\n'));
check('review','mixed role location',[W,A,a,nw,B,b,ns,S,cr].join('\n'));
assert.throws(()=>checkDownload(normal,expect()),TypeError);
assert.throws(()=>checkDownload(Buffer.from(normal),expect('   ',ns)),TypeError);
assert.throws(()=>checkDownload(Buffer.from(normal),{warm:expect().warm,study:expect().warm}),TypeError);
console.log({counts,errors});
assert.equal(errors,0);

// Independent golden catalogue transcription, including all four look-alike titles.
const objects=[
  ['46.122.14','24780.jpg'], ['91.1.755','25675.jpg'], ['36.120.187','24627.jpg'],
  ['91.1.804','25723.jpg'], ['91.1.752','25672.jpg'], ['46.122.18','24781.jpg']
];
for (const [x,fx] of objects) for (const [y,fy] of objects) {
  if (x===y) continue;
  const input=[block(W,x,fx,nw),block(S,y,fy,ns),cr].join('\n');
  const expected={warm:{number:x,note:nw},study:{number:y,note:ns}};
  check('pass','ordered catalogue pair',input,expected);
  for (const [l,r] of [[W,S],[x,y],[fx,fy],[nw,ns]]) {
    check('fail','identity swap '+l+' and '+r,swap(input,l,r),expected);
  }
  const revised={...expected,warm:{number:x,note:'Check the lower arc.'}};
  check('pass','revised',input.replace(nw,revised.warm.note),revised,{staleNotes:[nw]});
  check('fail','unchanged old download',input,revised,{staleNotes:[nw]});
}
assert.equal(errors,0);
console.log('All synthetic fixtures',counts);

// A separate order-only negative control. The bag of values never changes.
function* permutations(values) {
  if (!values.length) yield [];
  for (const [i,x] of values.entries()) {
    for (const rest of permutations(values.filter((_,j)=>i!==j))) yield [x,...rest];
  }
}
const byVerdict={pass:0,fail:0,review:0};
for (const fields of permutations([W,A,a,nw,S,B,b,ns])) {
  const result=checkDownload(Buffer.from([...fields,cr].join('\n')),expect());
  byVerdict[result.verdict]++;
  const grouped=fields.slice(0,4).every(x=>[W,A,a,nw].includes(x));
  if (result.verdict==='pass') assert.ok(grouped,JSON.stringify(fields));
  if (grouped && fields[0]===W && fields[4]===S) assert.equal(result.verdict,'pass');
}
assert.equal(Object.values(byVerdict).reduce((a,b)=>a+b),40320);
console.log('All permutations of 8 unique one-field lines',byVerdict);
