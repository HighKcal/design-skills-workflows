// One local foreground host. Only reviewed, standalone HTML apps and cooperative readers.
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { closeSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync,
         realpathSync, writeFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { fileApp } from './file-app.mjs';
import { touch } from './touch.mjs';

const app = resolve(fileURLToPath(new URL('..',import.meta.url)));
const root = join(app,'.local'), queue = join(root,'.web-play');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
class ReviewError extends Error {}
function need(ok, message='검토 위치 또는 명령 형식을 확인하세요.') {
  if (!ok) throw new ReviewError(message);
}
function plain(path) {
  need(realpathSync(path) === path);
  return path;
}
function read(file) {
  need(lstatSync(plain(file)).isFile());
  return readFileSync(file);
}
function keep(file, bytes) {
  writeFileSync(file, bytes, {flag:'wx', mode:0o400});
}
function area(folder) {
  const shown = resolve(folder), name = basename(shown);
  need(dirname(shown) === plain(root) && /^[-_a-z0-9]{1,32}$/.test(name));
  const hidden = join(queue, name);
  const socket = relative(process.cwd(), join(hidden, 'ctl')); // Linux AF_UNIX path limit
  need(Buffer.byteLength(socket) < 104);
  return {shown, hidden, socket};
}
function parse({op, args, why}, {width, height}) {
  need(Array.isArray(args) && args.every(n => typeof n === 'string' && /^\d+$/.test(n)));
  need(typeof why === 'string' && (op === 'start' ? !why : why.trim()),
       '입력 전 예상이나 최종 관찰을 적으세요.');
  const values = args.map(Number);
  if (op === 'start' || op === 'finish') need(!values.length);
  else if (op === 'wait') need(values.length === 1 && values[0] <= 60000, '대기 시간 확인');
  else {
    need(op === 'tap' && values.length === 2 ||
         op === 'draw' && values.length >= 4 && values.length <= 1024 && values.length % 2 === 0,
         'tap x y 또는 draw x y x2 y2 …');
    need(values.every((n,i) => n < (i % 2 ? height : width)), '화면 안의 정수 좌표를 쓰세요.');
  }
  return {op, values, why:why.trim()};
}

function reviewer(browser, {shown, hidden}, meta) {
  const log = openSync(join(hidden, 'record.ndjson'), 'wx', 0o600);
  let variant = 1, next = 0, current, last, pending, failed = false;
  const abort = new AbortController();
  const pause = ms => delay(ms, undefined, {signal:abort.signal});
  const published = new Map();
  const record = (type, data) => writeFileSync(log, JSON.stringify({at:Date.now(),variant,type,...data})+'\n');
  record('assignment', meta);
  function publish(name, bytes) {
    keep(join(plain(shown), name), bytes);
    published.set(name, hash(bytes));
  }
  function verify() {
    need(readdirSync(plain(shown)).length === published.size &&
         [...published].every(([name,digest]) => hash(read(join(shown,name))) === digest),
         '공개 화면 또는 관찰이 바뀌었습니다. 진행자가 확인하세요.');
  }
  function issues() {
    if (current?.issues.length) record('issues', {messages:current.issues.splice(0)});
  }
  async function close() {
    if (current) {
      await current.context.close();
      issues();
      current = undefined;
    }
  }
  async function step(message) {
    const {op, values, why} = parse(message, meta.size);
    need(!failed && variant <= 2, '검토가 종료되었습니다.');
    need((op === 'start') === !current, '각 안의 처음에만 start로 시작하세요.');
    verify();
    issues();
    record('intent', {op, values, why, previous:last});
    if (op === 'finish') {
      await close();
      publish(variant+'.md', why+'\n');
      record('finish', {digest:published.get(variant+'.md')});
      next = 0;
      last = undefined;
      return ++variant === 2 ? '다음 안을 start로 시작하세요.' : '두 관찰을 마쳤습니다.';
    }
    if (op === 'start') {
      const html = join(plain(hidden), String(variant), 'index.html');
      if (hash(read(html)) !== meta.digests[variant-1]) throw new Error('HTML changed');
      current = await fileApp(browser, html, meta.size);
    }
    const {page} = current, lines = [];
    const snapshot = async () => {
      const png = await page.screenshot({type:'png', scale:'css', caret:'initial'});
      if (png.readUInt32BE(16) !== meta.size.width || png.readUInt32BE(20) !== meta.size.height)
        throw new Error('Unexpected screenshot size');
      return png;
    };
    async function frame(stage, label, settle=false, origin) {
      // A bounded pixel match samples motion without fast-forwarding or cancelling animations.
      if (settle) await pause(140);
      let image = await snapshot(), quiet;
      if (settle) for (let i=0; i<5; ++i) {
        await pause(90);
        const after = await snapshot();
        quiet = image.equals(after);
        image = after;
        if (quiet) break;
      }
      const digest = hash(image);
      if (stage === 'before' && digest === last.digest) {
        record('before', last);
        return;
      }
      const name = variant+'-'+String(next++).padStart(2,'0')+'.png';
      publish(name, image);
      last = {name,digest};
      const delta = origin && await page.evaluate(([x,y]) => [scrollX-x,scrollY-y], origin);
      record('frame', {...last, stage, quiet, delta});
      lines.push(name+'  '+label+(quiet === false ? ' (계속 변화 중)' : ''));
      if (delta) lines.push('문서 이동량 (x,y) = ('+delta.join(', ')+') CSS px. 안쪽 영역은 화면에서 확인하세요.');
    }
    if (op !== 'start') await frame('before', '입력 전 대기 중 변화');
    if (op === 'wait') await pause(values[0]);
    let origin;
    if (op === 'tap' || op === 'draw') {
      const points = Array.from({length:values.length/2}, (_,i) => values.slice(i*2,i*2+2));
      const onPoint = op === 'draw' ? async i => {
        if (i === points.length-1) await frame('held','손을 떼기 전');
      } : undefined;
      const sent = Date.now();
      const report = await touch(page, points, {onPoint});
      record('touch', {sent,report});
      if (op === 'draw') origin = report.start;
    }
    await frame('after', op === 'start' ? '첫 화면' : op === 'wait' ? '대기 후' : '손을 뗀 뒤', op !== 'wait', origin);
    issues();
    return lines.join('\n');
  }
  async function result(message) {
    try { return {text:await step(message)}; }
    catch (error) {
      if (error instanceof ReviewError) return {error:error.message};
      failed = true;
      issues();
      record('failure', {message:String(error)});
      await close().catch(()=>{});
      return {error:'실행을 멈췄습니다. 진행자가 기록을 확인하세요.'};
    }
  }
  return {
    get done() { return failed || variant > 2; },
    async run(message) {
      if (pending) return {error:'앞선 요청이 끝난 뒤 다시 선택하세요.'};
      pending = result(message);
      try { return await pending; }
      finally { pending = undefined; }
    },
    async dispose() {
      abort.abort();
      if (pending) await current?.context.close().catch(()=>{});
      await pending;
      await close();
      closeSync(log);
    }
  };
}

async function prepare(pair, left, right, engine='chromium', ...dimensions) {
  const {chromium,webkit} = await import('playwright');
  const [width=390,height=844] = dimensions.map(Number);
  const engines = {chromium,webkit}, size = {width,height};
  need([0,2].includes(dimensions.length) && Object.hasOwn(engines,engine) &&
       Object.values(size).every(n => Number.isInteger(n) && n>=100 && n<=2048));
  const areas = [area(left),area(right)];
  need(areas[0].shown !== areas[1].shown);
  const path = resolve(pair);
  need(dirname(path) === root && path === plain(path));
  const programs = {};
  for (const tag of 'AB') {
    const out = plain(join(path,tag,'out'));
    need(readdirSync(out).join(',') === 'index.html', '검토한 단일 HTML만 입력하세요.');
    programs[tag] = read(join(out,'index.html'));
  }
  mkdirSync(queue, {recursive:true,mode:0o700});
  plain(queue);
  for (const {shown,hidden} of areas) for (const dir of [shown,hidden])
    need(!lstatSync(dir,{throwIfNoEntry:false}), '새 검토 폴더 두 개가 필요합니다.');
  const browsers = [];
  const group = randomUUID(), order = randomInt(2) ? 'AB' : 'BA', people = [], servers = [];
  let stopping = false;
  async function stop() {
    if (stopping) return;
    stopping = true;
    for (const server of servers) server.close();
    await Promise.allSettled(people.map(p => p.dispose()));
    await Promise.allSettled(browsers.map(b => b.close()));
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    for (const [index,area] of areas.entries()) {
      const browser = await engines[engine].launch({handleSIGINT:false,handleSIGTERM:false});
      if (stopping) return browser.close();
      browsers.push(browser);
      browser.once('disconnected',stop);
      const {shown,hidden,socket} = area;
      mkdirSync(hidden,{mode:0o700});
      mkdirSync(shown,{mode:0o700});
      const labels = index ? [...order].reverse().join('') : order;
      const digests = [...labels].map((tag,i) => {
        const dir = join(hidden,String(i+1));
        mkdirSync(dir,{mode:0o700});
        keep(join(dir,'index.html'),programs[tag]);
        return hash(programs[tag]);
      });
      const person = reviewer(browser,area,{group,order:labels,size,engine,version:browser.version(),digests,sealed:true});
      people.push(person);
      const server = createServer({allowHalfOpen:true}, client => {
        let body = '';
        client.setEncoding('utf8').setTimeout(3000,()=>client.destroy());
        client.on('error',()=>client.destroy());
        client.on('data', chunk => { body += chunk; if (body.length > 65536) client.destroy(); });
        client.on('end', async () => {
          client.setTimeout(0);
          if (stopping) return client.destroy();
          let message;
          try { message = JSON.parse(body); need(message && typeof message === 'object'); }
          catch { client.end(JSON.stringify({error:'명령 확인'})); return; }
          const reply = await person.run(message);
          client.end(JSON.stringify(reply));
          if (people.length === 2 && people.every(p => p.done)) await stop();
        });
      });
      servers.push(server);
      await once(server.listen(socket),'listening');
    }
    console.log('준비 완료');
  } catch(error) { await stop(); throw error; }
}

async function request(op, folder, ...args) {
  need(['start','tap','draw','wait','finish'].includes(op) && folder);
  const {socket,hidden} = area(folder);
  plain(hidden);
  need(lstatSync(plain(resolve(socket))).isSocket());
  const idx = args.indexOf('--why');
  need(idx < 0 || idx === args.length-2);
  const reason = idx >= 0 ? args.splice(idx)[1] : '';
  const why = reason === '-' ? readFileSync(0,'utf8') : reason;
  need(why.length < 12000,'관찰은 12,000자 미만으로 적으세요.');
  const client = connect(socket).setEncoding('utf8');
  client.end(JSON.stringify({op,args,why}));
  let body = '';
  for await (const chunk of client) body += chunk;
  const reply = JSON.parse(body);
  if (reply.error) throw new ReviewError(reply.error);
  console.log(reply.text);
}
const [op,...rest] = process.argv.slice(2);
try {
  need(process.cwd() === app);
  if (op === 'prepare') await prepare(...rest);
  else await request(op,...rest);
} catch (error) {
  console.error(error instanceof ReviewError ? error.message : '진행자가 호스트와 검토 폴더를 확인하세요.');
  process.exitCode = 1;
}
