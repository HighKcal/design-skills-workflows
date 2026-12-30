/** Touch the delivered local HTML and verify the two actual grocery lists.
 * Usage and evidence limits in research/market.md. No storage, clocks or app state injected.
 */
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fileApp} from '../file-app.mjs';
import {engines} from '../mobile.mjs';
import {expectRecords} from '../records.mjs';
import {directory} from './paper-contact.mjs';
import {marketControls} from './market-controls.mjs';
import {checkShopping, shopping} from './market-state.mjs';

const [squash, stew, leek, pan, , oil, milk] = shopping().map(i => i.id);
const selected = [squash, stew, leek];
const today = '오늘', tomorrow = '내일';

// Do not let an automatic locator scroll count as reaching the target by touch.
export function point(locator) {
  return locator.evaluate(el => {
    const {x,y,width,height} = el.getBoundingClientRect();
    const p = [Math.round(x+width/2), Math.round(y+height/2)];
    return width && height && el.contains(document.elementFromPoint(...p)) ? p : null;
  });
}

async function drive(page, folder, actions) {
  const ui = await marketControls(page);
  async function tap(label, target) {
    const xy = Array.isArray(target) ? target : await point(target);
    assert.ok(xy, label + ' cannot be tapped at center');
    actions.push([label, ...xy]);
    await page.touchscreen.tap(...xy);
    await page.waitForTimeout(260);
  }
  async function shot(name) {
    if (folder) await writeFile(join(folder,name+'.png'),await page.screenshot(),{flag:'wx'});
  }
  const expected = [];
  async function day(want) {
    if ((await ui.read()).day !== want) await tap(want, ui.tab(want));
    const current = await ui.read();
    assert.equal(current.day,want);
    return current.items;
  }
  async function match(here) {
    const items = await day(here);
    expectRecords(items, shopping(...expected).filter(r => r.day === here)
      .map(({day, ...rest}) => rest), here);
  }
  async function both(last) {
    const first = last === today ? tomorrow : today;
    checkShopping({[first]: await day(first), [last]: await day(last)}, ...expected);
  }
  async function buy(id) {
    await tap('구매 전환 '+id,ui.buy(id));
    expected.push(['toggle', id]);
  }
  async function assign(here,id,person) {
    await tap('담당 열기 '+id, ui.owner(id));
    const names = (await ui.roster.allInnerTexts()).map(v => v.replace(/^[?\s]+/,'').split(/\s/)[0]);
    assert.deepEqual(names.sort(),['나', here === today ? '소라' : '준', '미정'].sort());
    await tap('담당 선택 '+person,ui.choose(person));
    expected.push(['owner',id,person]);
    await match(here);
  }
  async function ready(onlyMilk=false) {
    if (onlyMilk) await day(tomorrow);
    await tap('이동 시작',ui.start);
    if (!onlyMilk) {
      const spent = ui.pick(oil);
      assert.ok(!await spent.count() || await spent.isDisabled(), 'oil should not be movable');
    }
    for (const id of onlyMilk ? [milk] : [...selected,pan,pan]) {
      await tap('선택 전환 '+id,ui.pick(id));
    }
    assert.equal(await ui.selected.count(),onlyMilk ? 1 : selected.length);
  }
  async function review() {
    if (ui.review) await tap('이동 검토',ui.review);
    assert.ok(await point(ui.commit));
  }
  async function daily() {
    await match(today);
    await buy(stew);
    await match(today);
    await shot('mistake');
    await buy(stew);
    await match(today);
    await buy(pan);
    await match(today);
    await shot('correct');
    await both(today);
    await buy(oil);
    await match(today);
    await shot('oil');
  }
  async function cancel() {
    await ready();
    await tap('취소',ui.cancel);
    await both(today);
    await ready();
  }
  async function arrive() {
    await ready();
    await review();
    await tap('옮기기',ui.commit);
    expected.push(['move',tomorrow,...selected]);
    await both(tomorrow);
    await shot('returned');
  }
  async function onward(xy) {
    await ready();
    if (ui.review) await shot('selection');
    await review();
    await shot('02');
    await tap('옮기기',xy ?? ui.commit);
    const from = actions.length;
    if (xy) await shot('release');
    expected.push(['move',tomorrow,...selected]);
    await page.waitForTimeout(500);
    if (xy) await shot('immediate');
    await day(tomorrow);
    await shot('03');
    await match(tomorrow);
    for (const id of selected) {
      for (const field of ['name','qty','owner']) {
        assert.ok(await point(ui.single(ui.row(id),field)), 'not in view '+id+' '+field);
      }
    }
    await assign(tomorrow,squash,'준');
    const further = actions.length - from;
    await buy(stew);
    await match(tomorrow);
    await both(tomorrow);
    await shot('bought');
    return further;
  }
  async function back() {
    await ready(true);
    await review();
    await tap('옮기기',ui.commit);
    expected.push(['move',today,milk]);
    await both(today);
    await shot('single');
    await assign(today,milk,'소라');
    await assign(today,milk,'미정');
    await both(today);
  }
  async function lists() {
    await match(today);
    await shot('01');
    await both(today);
    await assign(today,oil,'소라');
    await both(today);
  }
  return {daily,cancel,onward,arrive,back,lists};
}

export async function scene(browser,source,width,scenario,folder,xy) {
  const height = ({360:740,412:820})[width];
  assert.ok(height);
  const {context, page, issues} = await fileApp(browser,source,{width,height});
  const actions = [];
  const result = {scenario,width,actions,issues};
  try {
    await page.evaluate(() => document.fonts.ready.then(()=>true));
    await page.waitForTimeout(400);
    const routes = await drive(page,folder,actions);
    result.followup = await routes[scenario](xy);
    assert.deepEqual(issues,[]);
    result.done = true;
  } catch (error) {
    result.error = error.stack;
    if (folder) await writeFile(join(folder,scenario+'-stopped.png'),await page.screenshot(),{flag:'wx'});
  } finally {await context.close();}
  return result;
}

async function main([root, engine='all', size='all', ...paths]) {
  const target = await directory(root);
  assert.ok(paths.length);
  let errors = 0;
  for (const name of engine === 'all' ? ['chromium','webkit'] : [engine]) {
    const browser = await engines[name].launch();
    try {
      for (const source of paths) for (const width of size === 'all' ? [360,412] : [Number(size)]) {
        const id = name+'-'+width+'-'+paths.indexOf(source);
        const out = join(target,id);
        await mkdir(out);
        const details = [];
        for (const scenario of ['lists','daily','cancel','onward','arrive','back']) {
          const result = await scene(browser,source,width,scenario,out);
          details.push(result);
          if (!result.done) {
            console.error(id,scenario,result.error.slice(0,145));
            errors++;
          }
        }
        await writeFile(join(out,'record.json'),JSON.stringify({
          source, name, version:browser.version(), width, details
        },null,2)+'\n',{flag:'wx'});
        console.log(id,details.map(r=>r.done ? r.actions.length : '-').join('/'),details[3].followup);
      }
    } finally {await browser.close();}
  }
  if (errors) process.exitCode=1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
