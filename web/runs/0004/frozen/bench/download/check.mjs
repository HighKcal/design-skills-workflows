// Use the supplied catalogue as data. Never execute a site's JavaScript.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const raw = readFileSync(new URL('../../brief/objects/assets/data.js', import.meta.url), 'utf8');
const catalogue = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
const files = new Map(catalogue.photos.map(x => [x.number, x.image.split('/').at(-1)]));
const normalize = s => s.replace(/\r\n?|[\u2028\u2029]/g, '\n').normalize('NFC');
const flatten = s => s.replace(/\s+/gu, ' ');
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = /[\p{L}\p{M}\p{N}_]/u;
const rules = {
  role: /(?<![\p{L}\p{N}_])(?:warm[\p{Pd}\s\u00ad\u2212]*up|study)(?![\p{L}\p{N}_])/giu,
  number: /(?<![\p{L}\p{N}_.-])\d+\.\d+\.\d+(?![\p{L}\p{N}_-]|\.[\p{L}\p{N}])/gu,
  file: /(?<![\p{L}\p{N}_.-])[\p{L}\p{N}_-]+\.jpe?g(?![\p{L}\p{N}_-]|\.[\p{L}\p{N}])/giu,
  source: /\b(?:the\s+)?metropolitan\s+museum\s+of\s+art\b/giu,
  license: /\bCC0\b/giu
};

function decode(bytes) {
  if (bytes instanceof ArrayBuffer) bytes = new Uint8Array(bytes);
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Pass the original downloaded bytes');
  const [a,b] = bytes;
  const encoding = a===255 && b===254 ? 'utf-16le' : a===254 && b===255 ? 'utf-16be' : 'utf-8';
  try { return {encoding, text:normalize(new TextDecoder(encoding, {fatal:true}).decode(bytes))}; }
  catch { return {encoding:'unknown', text:null}; }
}

// Ignore content inside the author's own note when looking for labels or credits.
// Longest first prevents one note from stealing a substring of the other.
function markNotes(text, rows, fail, review) {
  let masked = text;
  const notes = [];
  const distinct = [...new Set(rows.map(r=>r.note))].sort((a,b)=>b.length-a.length);
  for (const note of distinct) {
    const hits = [];
    for (const m of masked.matchAll(new RegExp(escape(note),'gu'))) {
      const start=m.index, end=start+note.length;
      if ((word.test(note[0]) && word.test(masked[start-1] || '')) ||
          (word.test(note.at(-1)) && word.test(masked[end] || ''))) continue;
      hits.push({kind:'note', value:note, start, end});
    }
    const count = rows.filter(r=>r.note===note).length;
    if (hits.length < count) {
      if (flatten(masked).split(flatten(note)).length-1 >= count) review.push('note spacing, wrapping or boundary differs');
      else fail.push('expected note missing');
    }
    if (hits.length > count) review.push('extra or ambiguous note occurrences');
    if (Object.values(rules).some(re => [...note.matchAll(re)].some(m=>m[0]===note))) {
      review.push('a note is indistinguishable from metadata');
    }
    if (hits.length!==count) continue;
    notes.push(...hits);
    for (const {start,end} of hits.reverse()) {
      masked = masked.slice(0,start) + masked.slice(start,end).replace(/[^\n]/g,'\u0001') + masked.slice(end);
    }
  }
  return {masked, notes};
}

// Each note must occupy an entire field. Other field markers can bound inline notes.
function checkEdges(text, markers, review) {
  markers.sort((a,b)=>a.start-b.start);
  for (const [i,f] of markers.entries()) {
    if (f.kind!=='note') continue;
    const before=text.slice(markers[i-1]?.end??0,f.start).split('\n').at(-1);
    const tail=text.slice(f.end,markers[i+1]?.start);
    const after=tail.split('\n')[0];
    const left=/^\s*(?:[:=|,;•–—-]|\/\s)?\s*(?:[^:=|;,\t]+(?:[:=]|\s[–—-]))?\s*["“‘']?\s*$/u;
    const right=/^\s*["”’']?\s*(?:[|,;•–—-]|\/\s)?\s*$/u;
    const nextColumn=markers[i+1] && !tail.includes('\n') &&
      /^\s*["”’']?\s*(?:[|,;•–—-]|\t|\/\s)\s*[^:=|;,\t]+[:=]\s*$/u.test(after);
    if (!left.test(before) || (!right.test(after) && !nextColumn)) {
      review.push('note may be part of longer text');
    }
  }
}

export function checkDownload(bytes, expected, {staleNotes=[]}={}) {
  const rows = ['warm','study'].map(role=>{
    const {number,note}=expected[role], file=files.get(number);
    if (!file || typeof note!=='string' || !note.trim()) throw new TypeError('Invalid expectation for '+role);
    return {role, number, file, note:normalize(note.trim())};
  });
  if (rows[0].number===rows[1].number) throw new TypeError('Expected objects must differ');
  const {encoding,text}=decode(bytes), fail=[], review=[];
  const evidence = {encoding, layout:null, markers:[]};
  const result = () => ({verdict:fail.length?'fail':review.length?'review':'pass',
    reasons:[...new Set([...fail,...review])], ...evidence});
  if (text===null) { review.push('unknown encoding or malformed bytes'); return result(); }
  if (/^\s*(?:%PDF-|PK\x03\x04|<(!DOCTYPE\s+html|html\b)|\{\\rtf)/i.test(text)) {
    fail.push('document payload is not plain text'); return result();
  }
  if (/[\x00-\x08\x0b\x0e-\x1f\x7f\ufffd]/u.test(text)) {
    review.push('control or replacement character, possibly another encoding'); return result();
  }
  const {masked,notes}=markNotes(text,rows,fail,review);
  if (fail.length || review.length) return result();
  for (const old of staleNotes) {
    const value=normalize(old.trim());
    if (value && flatten(masked).includes(flatten(value))) review.push('possible obsolete note outside current notes');
  }
  if (/<(html|body|h[1-6]|p|div|br|table|li)\b[^>]*>/i.test(masked)) review.push('possible markup outside notes');
  if ([...masked.matchAll(/^[^\n:=]{0,32}\bnotes?[ \t]*[:=]/gimu)].length>2) review.push('additional note labels');
  const fields=[...notes], credits=[];
  for (const [kind,re] of Object.entries(rules)) {
    const hits=[...masked.matchAll(re)].map(m=>({kind,start:m.index,end:m.index+m[0].length,
      value:kind==='role'?(/^w/i.test(m[0])?'warm':'study'):m[0]}));
    if (kind==='source' || kind==='license') {
      credits.push(...hits);
      evidence[kind]=hits.length;
      if (hits.length>1) fail.push('repeated '+kind);
      if (!hits.length) {
        if (kind==='source'?/\b(?:the\s+met|metmuseum|metropolitan)\b/i.test(masked):/\b(?:zero|cc\s+0)\b/i.test(masked))
          review.push('possible alternative '+kind);
        else fail.push('missing '+kind);
      }
      continue;
    }
    for (const row of rows) if (!hits.some(h=>h.value===row[kind])) {
      fail.push('missing '+row.role+' '+kind+' '+row[kind]);
    }
    if (kind==='file' && hits.some(h=>
        (h.start && !/[\s/\\:="'“‘([<|;,•–—]/u.test(masked[h.start-1])) ||
        (h.end<masked.length && !/[\s="'”’)\]>|;,•–—.]/u.test(masked[h.end])))) {
      review.push('unclear filename boundary');
    }
    if (hits.length>2) review.push('additional '+kind+' markers');
    fields.push(...hits);
  }
  if (!fail.length && !review.length) checkEdges(text,[...fields,...credits],review);
  fields.sort((a,b)=>a.start-b.start);
  for (const f of fields) f.line=text.slice(0,f.start).split('\n').length;
  evidence.markers=fields.map(({kind,value,line})=>({line,kind,belongsTo:rows.filter(r=>r[kind]===value).map(r=>r.role)}));
  if (fail.length || review.length) return result();
  const roles=fields.filter(f=>f.kind==='role');
  if (roles[0].value!=='warm') { fail.push('study precedes warm-up'); return result(); }
  const first=fields.slice(0,4), second=fields.slice(4);
  const pos=xs=>xs.findIndex(f=>f.kind==='role');
  const oneLine=xs=>xs.every(f=>f.line===xs[0].line);
  const sameKinds=xs=>new Set(xs.map(f=>f.kind)).size===4;
  function verify(group, row) {
    for (const f of group) if (f.value!==row[f.kind]) fail.push('wrong '+f.kind+' under '+row.role+' on line '+f.line);
  }
  if (pos(first)===pos(second) && sameKinds(first) && sameKinds(second) &&
      (pos(first)===0 || pos(first)===3 || (oneLine(first) && oneLine(second) && first[0].line!==second[0].line))) {
    evidence.layout='two groups';
    verify(first,rows[0]); verify(second,rows[1]);
  } else {
    const left=fields.filter((_,i)=>i%2===0), right=fields.filter((_,i)=>i%2===1);
    if (sameKinds(left) && new Set(left.map(f=>f.line)).size===4 &&
        left.every((f,i)=>f.line===right[i].line && f.kind===right[i].kind &&
          /[|,;\t]|\s{2,}/.test(text.slice(f.end,right[i].start)))) {
      evidence.layout='two columns';
      verify(left,rows[0]); verify(right,rows[1]);
    } else review.push('no clear two-group or two-column association');
  }
  return result();
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [file,expectation]=process.argv.slice(2);
  if (!file || !expectation) throw new Error('Usage: check.mjs downloaded-file expected.json');
  const expected=JSON.parse(readFileSync(expectation,'utf8'));
  const report=checkDownload(readFileSync(file),expected,expected);
  console.log(JSON.stringify(report,null,2));
  process.exitCode={pass:0,fail:1,review:2}[report.verdict];
}
