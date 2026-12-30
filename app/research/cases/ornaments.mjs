/** 햇조각. Model the four positions independently of the production renderer. */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { engines } from '../mobile.mjs';
import { fileApp } from '../file-app.mjs';

export const app = 'examples/haetjogak/index.html';
export const start = [[0,0],[1,0],[0,1],[2,1]];
const seats = ['동쪽 고래','남쪽 나비','서쪽 고래','북쪽 나비'];
export const place = i => seats[i].slice(0,2);
const tile = i => '.tile:nth-child('+(i+1)+')';
export const ornament = i => tile(i)+' .look';
export const toggle = i => tile(i)+' .toggle';
export const pane = i => '#colors button:nth-child('+(i+1)+')';
export const drop = i => '#jewels button:nth-child('+(i+1)+')';

export function update(before, selected, [pane, drop]) {
  return before.map(([a,b], i) =>
    selected.includes(i) ? [pane ?? a, drop ?? b] : [a,b]);
}

export async function receipt(page, before, after) {
  const positions=after.map((_,i)=>i);
  const diff=k=>positions.filter(i=>before[i][k]!==after[i][k]);
  const names=positions.filter(i=>[0,1].some(k=>before[i][k]!==after[i][k]));
  const rows=[];
  for (const k of [0,1]) {
    const changed=diff(k);
    if (!changed.length) continue;
    const values=new Set(changed.map(i=>after[i][k]));
    assert.equal(values.size,1,'One new value per material in a single edit');
    const options=k ? ['꿀빛','맑음'] : ['바다','노을','포도'];
    rows.push([k?'물방울':'색유리',changed.map(place).join('·'),options[after[changed[0]][k]]]);
  }
  const title=names.map(place).join('·')+' '+names.length+'점을 바꿨어요.';
  assert.equal(await page.locator('#idle').innerText(),title);
  assert.deepEqual(await page.locator('#details > *:visible').allTextContents(),rows.flat());
  assert.equal(await page.getByRole('status').textContent(),title+' '+rows.map(r=>r.join(' ')).join(', '));
}

export async function tap(page, ...steps) {
  for (const step of steps) await page.locator(step).tap();
}

export async function verify(page, saved, selected=null, pending=[null,null], viewing=null) {
  const data = await page.evaluate(() => {
    const one = selector => document.querySelector(selector);
    const pressed = selector => [...document.querySelectorAll(selector)]
      .map(b => b.getAttribute('aria-pressed') === 'true');
    const buttons = [...document.querySelectorAll('.rail .look')];
    const checks = [...document.querySelectorAll('.toggle:not([hidden])')];
    return {
      // Cross-check the in-memory order before the UI can revert or commit.
      saved: order,
      names: buttons.map(b => b.getAttribute('aria-label')),
      marked: checks.length ? checks.map(b=>b.getAttribute('aria-pressed')) :
        buttons.map(b=>b.getAttribute('aria-current')),
      keys: checks.map(b=>b.getAttribute('aria-label')),
      fields: checks.map(b=>document.getElementById(b.getAttribute('aria-describedby')).innerText),
      actionText: one('#commit span').innerText,
      summary: one('#commit small').innerText,
      pane: pressed('#colors button'), drop: pressed('#jewels button'),
      heading: one('#place').textContent,
      description: one('#materials').textContent,
      action: one('#commit').getClientRects().length > 0,
      enabled: !one('#commit').disabled,
      before: one('#old').getAttribute('aria-pressed') === 'true',
    };
  });
  assert.deepEqual(data.saved, saved);
  const editing = selected !== null && !viewing;
  const proposed = update(saved, selected ?? [], pending);
  const shown = viewing?.before ? saved : proposed;
  const description = ([a,b]) => ['바다','노을','포도'][a]+' 유리 · '+['꿀빛','맑음'][b]+' 물방울';
  const caption = seats.findIndex(name => data.heading.startsWith(name));
  assert.notEqual(caption,-1);
  if (viewing) assert.equal(caption,viewing.index);
  if (editing && selected.length) assert.ok(selected.includes(caption));
  assert.equal(data.description, description(shown[caption]));
  const names = seats.map((s,i)=>s+', '+description(shown[i])+(editing?', 크게 보기':', 보기'));
  assert.deepEqual(data.names,names);
  assert.deepEqual(data.keys,editing ? seats : []);
  assert.deepEqual(data.marked, seats.map((_,i)=>String(editing ? selected.includes(i) : caption===i)));
  assert.deepEqual(data.pane,[0,1,2].map(i=>pending[0]===i));
  assert.deepEqual(data.drop,[0,1].map(i=>pending[1]===i));
  assert.equal(data.action,editing);
  assert.equal(data.before,!!viewing?.before);
  if (editing) {
    const touched = pending.some(x=>x!==null);
    const changes = [];
    const fields = saved.map(([a,b],i)=>{
      if (!touched) return '';
      if (!selected.includes(i)) return '제외';
      const [x,y] = proposed[i];
      if (x===a && y===b) return '그대로';
      changes.push(i);
      return x===a ? '물방울만' : y===b ? '색유리만' : '둘 다';
    });
    assert.deepEqual(data.fields,fields);
    assert.equal(data.enabled, changes.length>0);
    const title = !selected.length ? '적용할 곳을 고르세요' :
      !touched ? '색을 골라 주세요' : !changes.length ? '달라지는 색 없음' :
      selected.length===1 ? place(changes[0])+'에 적용' : changes.length+'점 변경';
    assert.equal(data.actionText,title);
    const summary = changes.length && selected.length>1 ?
      changes.map(place).join('·')+'에 적용' : '';
    assert.equal(data.summary,summary);
  }
  return caption;
}

// All eleven groups with at least two ornaments, tested with the five workshop choices.
const all = [0,1,2,3];
const choices = [[0,null],[null,0],[null,1],[0,0],[0,1]];
async function run(browser, engine, width, height) {
  const {page, context, issues} = await fileApp(browser,app,{width,height});
  try {
    let cases=0, cells=0, untouched=0, overcountPlaces=0, overcountParts=0;
    for (let mask=1; mask<16; mask++) {
      const ids=all.filter(i=>mask & (1<<i));
      if (ids.length<2) continue;
      for (const next of choices) {
        if (cases++) await page.reload();
        await verify(page,start);
        await tap(page,'#group');
        await verify(page,start,all);
        const state=[null,null];
        for (const [part,button] of [pane, drop].entries()) {
          if (next[part]===null) continue;
          state[part]=next[part];
          await tap(page,button(next[part]));
          await verify(page,start,all,state);
        }
        const group=[...all];
        for (const i of all.filter(i=>!ids.includes(i))) {
          await tap(page,toggle(i));
          group.splice(group.indexOf(i),1);
          await verify(page,start,group,next);
        }
        const after=update(start,ids,next);
        const count=after.flat().filter((x,j)=>x!==start.flat()[j]).length;
        // Two tempting shortcuts both count already-matching values.
        const placesChanged=after.filter((pair,i)=>pair.some((v,k)=>v!==start[i][k])).length;
        if (ids.length>placesChanged) overcountPlaces++;
        if (ids.length*next.filter(v=>v!==null).length>count) overcountParts++;
        const end = page.locator('#commit');
        // Even when the button is disabled, actually touch its centre.
        const {x,y,width:w,height:h}=await end.boundingBox();
        assert.ok(x>=0 && y>=0 && x+w<=width+.1 && y+h<=height+.1);
        await page.touchscreen.tap(x+w/2,y+h/2);
        if (!count) {
          await verify(page,start,ids,next);
          await tap(page,'#cancel');
          untouched++;
        }
        await verify(page,after);
        if (count) await receipt(page,start,after);
        for (const i of all) {
          await tap(page,ornament(i));
          assert.equal(await verify(page,after), i);
        }
        cells+=count;
      }
    }
    assert.equal(cases,55);
    assert.equal(untouched,3);
    assert.equal(cells,98);
    assert.equal(overcountPlaces,44);
    assert.equal(overcountParts,52);
    console.log(JSON.stringify({engine,width,cases,cells,untouched,overcountPlaces,overcountParts}));
  } finally {
    await context.close();
    assert.deepEqual(issues,[]);
  }
}

if (fileURLToPath(import.meta.url)===process.argv[1]) {
  const [engine,...extra]=process.argv.slice(2);
  assert.ok(!extra.length && Object.hasOwn(engines,engine),'Choose chromium or webkit');
  const browser=await engines[engine].launch();
  try {
    for (const [w,h] of [[360,740],[412,820]]) await run(browser,engine,w,h);
  } finally { await browser.close(); }
}
