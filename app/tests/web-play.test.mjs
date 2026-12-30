import {replay} from '../research/web-replay.mjs';
import assert from 'node:assert/strict';
import {execFile, spawn, spawnSync} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {promisify} from 'node:util';

const root = '.local', script = 'research/web-play.mjs';
const privateDir = folder => join(root,'.web-play',basename(folder));

function review(args, input='', fails=false) {
  const p = spawnSync('python3',['-B','-m','research.web_record',...args],{input,encoding:'utf8'});
  if (fails) {
    assert.equal(p.status,1);
    assert.match(p.stderr,/진행자가 확인/);
    assert.equal(p.stdout,'');
  } else {
    assert.equal(p.status,0,p.stderr);
    return p.stdout;
  }
}

async function pendingWait(folder) {
  // The unchanged 'before' frame can be recorded between two reads of the file.
  for (let i=0; i<150; i++) {
    if (history(folder).some(r=>r.type==='intent' && r.op==='wait')) return;
    await delay(10);
  }
  assert.fail('대기 명령이 기록되지 않았습니다.');
}

function packet(t) {
  const pair = mkdtempSync(join(root,'pair-'));
  t.after(()=>rmSync(pair,{recursive:true}));
  for (const [tag,art] of Object.entries({A:'canvas',B:'svg'})) {
    const out = join(pair,tag,'out');
    mkdirSync(out,{recursive:true});
    writeFileSync(join(out,'index.html'),readFileSync('tests/fixtures/line-'+art+'.html'));
  }
  return pair;
}
const history = folder => readFileSync(join(privateDir(folder),'record.ndjson'),'utf8')
  .trim().split('\n').map(line => JSON.parse(line));
const read = (folder,name) => readFileSync(join(folder,name));
const call = async (...args) => (await promisify(execFile)(process.execPath,[script,...args.map(String)],
  {timeout:10000})).stdout.trim();
const reject = async (pattern, ...args) => assert.rejects(call(...args),
  error => !error.stdout && pattern.test(error.stderr) && !/index\.html|stack|play\.mjs|\.queue|비공개/.test(error.stderr));
async function launch(t,engine,source=packet(t),...size) {
  const id = randomUUID().slice(0,22), folders = [join(root,id+'a'),join(root,id+'b')];
  const proc = spawn(process.execPath,[script,'prepare',source,...folders,engine,...size.map(String)]);
  const ended = once(proc,'exit');
  t.after(async () => {
    if (proc.exitCode === null && !proc.signalCode) proc.kill();
    await ended;
    for (const f of folders) for (const path of [f,privateDir(f)]) rmSync(path,{recursive:true,force:true});
  });
  const ready = await Promise.race([once(proc.stdout,'data'), ended]);
  assert.match(String(ready[0]),/준비 완료/);
  return {folders,ended,proc};
}

test('입력 오류 및 파일 변경을 거절하고 실패한 세션을 격리한다', {timeout:20000}, async t => {
  const pair = packet(t);
  await reject(/위치/, 'prepare',pair,pair,pair);
  const {folders:[a,b]} = await launch(t,'chromium',pair);
  writeFileSync(join(pair,'A/out','second.html'),'다른 파일');
  await reject(/단일 HTML/, 'prepare',pair,a,b);
  rmSync(join(pair,'A/out','second.html'));
  await reject(/새 검토/, 'prepare',pair,a,b);
  await reject(/start/, 'tap',a,2,2,'--why','먼저');
  await call('start',a);
  await reject(/start/, 'start',a);
  await reject(/예상/, 'tap',a,123,123,'--why','  ');
  await reject(/예상/, 'tap',a,123,123);
  await reject(/정수/, 'tap',a,390,844,'--why','밖');
  await reject(/형식/, 'tap',a,2.5,100,'--why','소수');
  await reject(/draw/, 'draw',a,1,2,3,'--why','끝점 누락');
  await reject(/대기/, 'wait',a,60001,'--why','너무 김');
  assert.equal(history(a).filter(r=>r.type==='intent').length,1);
  const image = join(a,'1-00.png');
  renameSync(image,image+'.backup');
  writeFileSync(image,'변경');
  await reject(/바뀌/, 'finish',a,'--why','수정');
  renameSync(image+'.backup',image);
  const html = join(privateDir(b),'1/index.html');
  renameSync(html,html+'.backup');
  writeFileSync(html,'비공개');
  await reject(/실행/, 'start',b);
  assert.equal(history(b).at(-1).type,'failure');
  assert.equal(await call('wait',a,10,'--why','정상'),'1-01.png  대기 후');
  await call('finish',a,'--why','관찰');
  assert.deepEqual(readdirSync(a).sort(),['1-00.png','1-01.png','1.md']);
});

test('호스트 중단 시 활성 대기와 소켓을 정리한다', {timeout:10000}, async t => {
  const {folders:[a,b],proc,ended} = await launch(t,'webkit');
  await call('start',a);
  const pending = reject(/실행/, 'wait',a,60000,'--why','대기 요청');
  await pendingWait(a);
  proc.kill('SIGTERM');
  await pending;
  assert.deepEqual(await ended,[0,null]);
  assert.equal(history(a).at(-1).type,'failure');
  for (const f of [a,b]) assert.ok(!existsSync(join(privateDir(f),'ctl')));
});

test('지속적인 애니메이션을 구분하고 대기 중 바뀐 장면과 입력 결과를 분리한다', {timeout:12000}, async t => {
  const source = mkdtempSync(join(root,'motion-'));
  t.after(()=>rmSync(source,{recursive:true}));
  for (const tag of 'AB') {
    const dir = join(source,tag,'out');
    mkdirSync(dir,{recursive:true});
    writeFileSync(join(dir,'index.html'),`<!doctype html>
      <meta name="viewport" content="width=device-width,initial-scale=1"><body><script>
      let moving = true
      function paint(time) {
        document.body.textContent = time
        if (moving) requestAnimationFrame(paint)
      }
      requestAnimationFrame(paint)
      document.onpointerdown = () => { moving = false }
      </script>`);
  }
  const {folders:[a]} = await launch(t,'chromium',source);
  assert.match(await call('start',a),/계속 변화 중/);
  await delay(80);
  assert.match(await call('tap',a,120,150,'--why','멈춘다'),/입력 전 대기 중 변화/);
  const frames = history(a).filter(r=>r.type==='frame');
  assert.deepEqual(frames.map(r=>r.stage),['after','before','after']);
  assert.equal(frames[0].quiet,false);
  assert.equal(frames[2].quiet,true);
});

for (const engine of ['chromium','webkit']) test(engine+' 두 검토자, 교차 순서, 실제 접촉 및 종료',
  {timeout:30000}, async t => {
    const source = packet(t);
    const {folders,ended} = await launch(t,engine,source,360,760);
    const [a,b] = folders, [m,n] = folders.map(f=>history(f)[0]);
    assert.equal(m.group,n.group);
    assert.match(m.order,/^(AB|BA)$/);
    assert.equal(n.order,[...m.order].reverse().join(''));
    assert.deepEqual(m.digests,[...n.digests].reverse());
    await Promise.all(folders.map(f=>call('start',f)));
    const waiting = call('wait',a,1300,'--why','그대로일 것이다');
    await pendingWait(a);
    await reject(/앞선 요청/, 'tap',a,22,30,'--why','중복');
    await waiting;
    await Promise.all(folders.map(async f => {
      const answer = await call('draw',f,60,80,120,150,210,190,'--why','선을 남긴다');
      assert.match(answer,/손을 떼기 전[\s\S]*손을 뗀 뒤/);
      assert.match(answer,/문서 이동량 .*\(0, 0\) CSS px/);
      const logs = history(f), stroke = logs.find(r=>r.type==='touch');
      assert.ok(!logs.some(r=>r.type==='issues'));
      const intent = logs.find(r=>r.op==='draw'), held = logs.find(r=>r.stage==='held');
      assert.equal(intent.why,'선을 남긴다');
      assert.ok(intent.at <= stroke.sent && stroke.sent <= held.at && held.at <= stroke.at);
      assert.notEqual(held.digest,logs.at(-1).digest);
      assert.notEqual(intent.previous.digest,held.digest);
      assert.deepEqual(stroke.report.path,[[60,80],[120,150],[210,190]]);
      for (const event of ['pointerdown','pointermove','pointerup','touchstart','touchend'])
        assert.ok(stroke.report.events.some(e=>e.type===event && e.trusted));
      await call('wait',f,20,'--why','선이 남을 것이다');
      assert.equal(history(f).at(-1).digest,logs.at(-1).digest);
      await call('finish',f,'--why','첫 관찰');
      assert.deepEqual(read(f,'1.md').toString(),'첫 관찰\n');
      assert.ok(!existsSync(join(f,'2-00.png')));
      review(['prefer',f,'first'],'비교 전',true);
      await call('start',f);
      await call('tap',f,6,700,'--why','나중에 바뀐다');
      assert.ok(history(f).some(r=>r.type==='issues' && r.messages.join('').includes('비공개 진단')));
    }));
    assert.ok(read(a,'1-00.png').equals(read(b,'2-00.png')));
    assert.ok(read(b,'1-00.png').equals(read(a,'2-00.png')));
    await delay(1300);
    for (const f of folders) {
      assert.match(await call('wait',f,30,'--why','확인'),/입력 전 대기 중 변화/);
      await call('finish',f,'--why','둘째 관찰');
      assert.ok(readdirSync(f).every(name=>/^[12](-\d+\.png|\.md)$/.test(name)));
      for (const item of history(f).filter(r=>r.type==='frame')) {
        const png = read(f,item.name);
        assert.equal(createHash('sha256').update(png).digest('hex'),item.digest);
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[360,760]);
        for (let i=8;i<png.length;i+=png.readUInt32BE(i)+12)
          assert.match(png.toString('ascii',i+4,i+8),/^(IHDR|sBIT|sRGB|IDAT|IEND)$/);
      }
    }
    assert.deepEqual(await ended,[0,null]);
    for (const f of folders) assert.ok(!existsSync(join(privateDir(f),'ctl')));
    const compare = ['compare',source,a,b];
    review(['prefer',a,'first'],'',true);
    review(['prefer',a,'first'],'하나');
    review(['prefer',a,'second'],'중복',true);
    review(compare,'',true);
    review(['prefer',b,engine==='chromium'?'first':'second'],'둘');
    const result = JSON.parse(review(compare));
    assert.equal(result.sharedPreference,engine==='chromium'?'unknown':m.order[0]);
    assert.deepEqual(result.size,{width:360,height:760});
    assert.equal(result.sealed,true);
    assert.equal(result.reviews[0].selection,'first');
    assert.ok(result.reviews.every(r=>!r.sameViews&&!r.sameScenes));
    for (const entry of result.reviews) {
      assert.equal(entry.uses[0].draw,1);
      assert.equal(entry.uses[1].tap,1);
      assert.equal(entry.uses[1].changedBefore,1);
      assert.equal(entry.issueBatches,1);
    }
    const check=await replay(a);
    const [trace,later]=check.uses;
    assert.ok(trace.checks.some(c=>c.op==='wait' && c.after));
    assert.ok(trace.checks.some(c=>c.held && c.before && c.after && c.events));
    assert.ok(later.checks.some(c=>c.changed));
    assert.equal(check.originalIssueBatches,1);
    assert.equal(later.issueCount,1);
    assert.equal(check.ok,false);
    review(['compare',source,b,b],'',true);
    const log = join(privateDir(a),'record.ndjson');
    const original = readFileSync(log);
    const rows = history(a);
    rows.find(r=>r.op==='draw').values[0]++;
    writeFileSync(log,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
    review(compare,'',true);
    writeFileSync(log,original);
    const png = join(a,'1-00.png');
    renameSync(png,png+'.backup');
    writeFileSync(png,read(b,'1-00.png'));
    rmSync(png+'.backup');
    review(compare,'',true);
  });

test('긴 문서에서 스크롤의 순이동량을 관찰하고 안쪽 콘텐츠로 추정하지 않는다', {timeout:15000}, async t => {
  const source = packet(t);
  for (const tag of 'AB') {
    writeFileSync(join(source,tag,'out','index.html'),`<!doctype html>
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <body style="margin:0;height:1150px;background:linear-gradient(#135,#ffe)">`);
  }
  const {folders:[a]} = await launch(t,'chromium',source,360,760);
  await call('start',a);
  const answer = await call('draw',a,173,645,173,530,173,410,173,290,173,160,'--why','내려간다');
  const log = history(a), shift = log.at(-1).delta;
  assert.ok(shift[0]===0 && shift[1]>200 && shift[1]<=390);
  assert.ok(answer.includes('('+shift.join(', ')+') CSS px'));
  assert.ok(log.find(r=>r.type==='touch').report.events.some(e=>e.type==='scroll'));
});

// Same coordinates, same event target, same final PNG, different command.
test('마지막 장이 같아도 입력 전 다른 명령이 나타난 것을 찾아낸다',{timeout:30000},async t=>{
  const pair=packet(t);
  for(const tag of 'AB'){
    writeFileSync(join(pair,tag,'out','index.html'),`<!doctype html>
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <style>body{margin:0}button{display:block;width:240px;height:120px;color:black;
        appearance:none;background:white;border:none;font:24px sans-serif}</style>
      <button>기록</button>
      <script>
        const action=document.querySelector('button');
        const timer=setTimeout(()=>action.textContent='복구',1700);
        action.onclick=()=>{
          clearTimeout(timer);
          action.dataset.operation=action.textContent;
          action.textContent='완료';
        }
      </script>`);
  }
  const {folders:[a,b],ended}=await launch(t,'chromium',pair,360,760);
  await call('start',a);
  await delay(2000);
  await call('tap',a,120,60,'--why','비공개 판단');
  await call('finish',a,'--why','관찰 1');
  await call('start',a);
  await call('finish',a,'--why','관찰 2');
  await call('start',b);
  await call('finish',b,'--why','참고 1');
  await call('start',b);
  await call('finish',b,'--why','참고 2');
  await ended;
  review(['prefer',a,'unknown'],'비공개 선호');
  const captured=[];
  const observe=async ({page,index})=>{
    if(index===1)captured.push(await page.locator('button').getAttribute('data-operation'));
  };
  const fast=await replay(a,{observe}), paced=await replay(a,{pace:'gaps',observe});
  assert.deepEqual(captured,['기록','복구']);
  assert.deepEqual(fast.uses[0].checks[1],
    {op:'tap',before:false,changed:true,events:true,contact:true,after:true});
  assert.equal(fast.ok,false);
  assert.equal(paced.ok,true);
  assert.deepEqual(paced.uses[0].checks[1],
    {op:'tap',before:true,changed:true,events:true,contact:true,after:true});
  assert.doesNotMatch(JSON.stringify([fast,paced]),/비공개|관찰|참고/);
  const pref=join(a,'preference.md');
  const saved=readFileSync(pref,'utf8');
  renameSync(pref,join(pair,'prior.md'));
  writeFileSync(pref,saved.replace(/[a-f0-9]{64}/,'0'.repeat(64)));
  await assert.rejects(replay(a));
});

// The same contact can produce the same visible result by different event paths.
for(const engine of ['chromium','webkit']){
  test(engine+' · 직접 반영한 탭과 코드로 클릭한 탭, 두 번 처리한 탭을 구분한다',
       {timeout:30000},async t=>{
    const pair=packet(t);
    for(const tag of 'AB'){
      writeFileSync(join(pair,tag,'out','index.html'),`<!doctype html>
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{margin:0}button{width:240px;height:120px;font:24px sans-serif}</style>
        <button>0</button>
        <script>
          const button=document.querySelector('button');
          const count=()=>button.textContent=Number(button.textContent)+1;
          let n=0;
          button.onclick=count;
          button.addEventListener('touchend',event=>{
            n++;
            if(n<=2)event.preventDefault();
            if(n===2)count();
            if(n===1||n===4)button.click();
          },{passive:false});
        </script>`);
    }
    const {folders:[a,b],ended}=await launch(t,engine,pair,360,760);
    for(const f of [a,b]){
      for(const k of [1,2]){
        await call('start',f);
        if(f===a&&k===1){
          for(let j=0;j<4;j++)await call('tap',f,120,60,'--why','한 번 더');
        }
        await call('finish',f,'--why','확인');
      }
    }
    await ended;
    for(const f of [a,b])review(['prefer',f,'unknown'],'확인');
    const rows=history(a).filter(r=>r.type==='touch');
    assert.deepEqual(rows.map(r=>r.report.events.filter(e=>e.type==='click').map(e=>e.trusted)),
      [[false],[],[true],[false,true]]);
    const counts=[];
    const record=await replay(a,{observe:async({page,variant})=>{
      if(variant===1)counts.push(await page.locator('button').innerText());
    }});
    assert.equal(record.ok,true);
    assert.deepEqual(counts,['0','1','2','3','5']);
    const result=JSON.parse(review(['compare',pair,a,b])).reviews[0].uses[0];
    assert.equal(result.tap,4);
    assert.equal(result.tapWithoutClick,2);
    assert.equal(result.tapOnlyUntrustedClick,1);
    assert.equal(result.tapNoClickEvent,1);
    assert.equal(result.tapBothClickKinds,1);
    assert.equal(result.tapMultipleClicks,1);
    // With only trusted event tags the first two gestures are indistinguishable.
    const plan=JSON.parse(spawnSync('python3',['-B','-m','research.web_replay',a],{encoding:'utf8'}).stdout);
    const [,first,second,,both]=plan.actions[0];
    assert.notDeepEqual(first.events,second.events);
    assert.deepEqual(both.events.filter(([name])=>name.includes('click')),
      [['click-untrusted','button'],['click','button']]);
    // A copy with just the first synthetic click missing must fail replay even
    // though the contact, the tag receiving touch and both PNGs are unchanged.
    const log=join(privateDir(a),'record.ndjson');
    const records=history(a);
    const firstTouch=records.find(r=>r.type==='touch').report;
    firstTouch.events=firstTouch.events.filter(e=>e.type!=='click');
    // Keep the altered event sample separate from the submitted choice and receipt.
    renameSync(join(a,'preference.md'),join(pair,'observed.md'));
    renameSync(join(privateDir(a),'choice.sha256'),join(pair,'observed.sha256'));
    renameSync(log,join(pair,'observed.ndjson'));
    writeFileSync(log,records.map(r=>JSON.stringify(r)).join('\n')+'\n');
    const mismatch=await replay(a);
    assert.equal(mismatch.ok,false);
    assert.deepEqual(mismatch.uses[0].checks[1],
      {op:'tap',before:true,changed:false,events:false,contact:true,after:true});
  });
}

test('같은 장면에 다른 손동작을 해도 같은 선택으로 우세를 만들 수 없다', {timeout:30000}, async t=>{
  const source=packet(t);
  for(const tag of 'AB'){
    // Different bytes, identical presentation.
    writeFileSync(join(source,tag,'out','index.html'),'<meta name="viewport" content="width=device-width,initial-scale=1"><body>한 장<!--'+tag+'-->');
  }
  const {folders,ended}=await launch(t,'chromium',source,360,760);
  const [a,b]=folders;
  await Promise.all(folders.map(async f=>{
    await call('start',f);
    await call('tap',f,28,130,'--why','빈 곳');
    await call('finish',f,'--why','앞');
    await call('start',f);
    await call('tap',f,290,145,'--why','다른 곳');
    await call('wait',f,30,'--why','한 번 더 보기');
    await call('finish',f,'--why','뒤');
  }));
  await ended;
  const compare=['compare',source,a,b];
  review(['prefer',a,'first'],'한 장');
  review(['prefer',b,'second'],'한 장');
  const checked=JSON.parse(review(compare));
  assert.equal(checked.sharedPreference,'unknown');
  assert.equal(checked.sealed,true);
  for(const r of checked.reviews){
    assert.equal(r.sameScenes,true);
    assert.equal(r.sameViews,false);
    assert.equal(r.uses[0].controls,1);
    assert.equal(r.uses[1].controls,1);
  }
  // Replacing just the reason used to pass the comparison and replay.
  const pref=join(a,'preference.md'), data=readFileSync(pref,'utf8');
  renameSync(pref,join(source,'original.md'));
  for(const text of [data.replace('한 장','새 근거'), data.replace('first','second')]){
    writeFileSync(pref,text);
    review(compare,'',true);
    await assert.rejects(replay(a));
  }
  rmSync(pref);
  review(compare,'',true);
  await assert.rejects(replay(a));
  renameSync(join(source,'original.md'),pref);
  for(const f of folders){
    renameSync(join(privateDir(f),'choice.sha256'),join(source,basename(f)+'-proof'));
  }
  review(compare,'',true);
  await assert.rejects(replay(b));
  // Make a separate, complete example in the old file format.
  for(const f of folders){
    const rows=history(f);
    delete rows[0].sealed;
    const raw=rows.map(row=>JSON.stringify(row)).join('\n')+'\n';
    const digest=createHash('sha256').update(raw).digest('hex');
    renameSync(join(privateDir(f),'record.ndjson'),join(source,basename(f)+'-original'));
    writeFileSync(join(privateDir(f),'record.ndjson'),raw);
    const file=join(f,'preference.md');
    renameSync(file,join(source,basename(f)+'-answer'));
    writeFileSync(file,['first',digest,'이전 관찰',''].join('\n'));
    if(f===a)review(compare,'',true);
  }
  const legacy=JSON.parse(review(compare));
  assert.equal(legacy.sealed,false);
  assert.equal(legacy.sharedPreference,'unknown');
  assert.equal((await replay(b)).ok,true);
});

test('누르지 않고 기다리기만 한 안은 사용 후 선택 근거에서 빠진다',{timeout:20000},async t=>{
  const pair=packet(t);
  const {folders,ended}=await launch(t,'webkit',pair);
  await Promise.all(folders.map(async f=>{
    await call('start',f);
    await call('tap',f,180,118,'--why','한 번');
    await call('finish',f,'--why','처음');
    await call('start',f);
    await call('wait',f,0,'--why','보기만');
    await call('finish',f,'--why','다음');
  }));
  await ended;
  for(const f of folders){
    for(const vote of ['first','second','tie'])review(['prefer',f,vote],'선택',true);
    review(['prefer',f,'unknown'],'판단 유보');
  }
  const x=JSON.parse(review(['compare',pair,...folders]));
  assert.equal(x.sharedPreference,'unknown');
  assert.equal(x.reviews[1].uses[1].controls,0);
});
