/** Replay the four-course interaction on either unmodified single-file prototype. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { engines, mobile, inspectAxe, inspectLayout } from '../mobile.mjs';
import { expectRecords } from '../records.mjs';
import { screens, tabOrder } from '../screens.mjs';

const names = { W: '서쪽', E: '동쪽', F: '접힌 종이', R: '해가 기울면' };
const facts = {
  W: ['35분', '1.6km', '종이집 앞', '마른잉크사', '서문 책방'],
  E: ['50분', '2.3km', '청색 대문', '유리활판소', '동문 다방'],
  F: ['25분', '1.1km', '제본소 앞', '마당 종점', '온실 서가'],
  R: ['75분', '3.5km', '노을 계단', '영업 중 인쇄', '지붕 책방'],
};

function reference(ids, interests, saved, errors = '') {
  return [...ids].map(id => ({ id, marked: interests.includes(id),
    phase: errors.includes(id) ? 'retry' : saved.includes(id) ? 'saved' : 'available' }));
}

async function observed(page) {
  const rows = [];
  for (const article of await page.locator('article:visible').all()) {
    const text = (await article.innerText()).replace(/\s+/g, ' ');
    const identity = Object.keys(names).filter(id => text.includes(names[id]));
    assert.equal(identity.length, 1, text);
    const id = identity[0];
    for (const fact of facts[id]) {
      assert.ok(text.replaceAll(' ', '').includes(fact.replaceAll(' ', '')), id + ' lacks ' + fact);
    }
    const marked = await article.getByRole('button', { name: /관심/ }).getAttribute('aria-pressed');
    assert.match(marked, /^(true|false)$/);
    const action = await article.getByRole('button', { name: /MB/ }).innerText();
    const phase = /다시/.test(action) ? 'retry' : /저장됨/.test(action) ? 'saved' :
      /안내\s*저장/.test(action) ? 'available' : 'other';
    rows.push({ id, marked: marked === 'true', phase });
  }
  return rows;
}

async function replay(browser, source, dir, report) {
  const { context, page, issues } = await mobile(browser, source);
  try {
    report.issues = issues;
    const button = name => page.getByRole('button', { name });
    const capture = file => page.screenshot({ path: join(dir, file + '.png'), animations: 'disabled' });
    const article = id => page.locator('article:visible').filter({ hasText: names[id] });
    const guide = id => article(id).getByRole('button', { name: /MB/ });
    const heart = id => article(id).getByRole('button', { name: /관심/ });
    const filter = name => page.locator('nav').getByRole('button', { name });
    const checkpoint = async (label, ...values) => {
      const rows = await observed(page);
      expectRecords(rows, reference(...values), label);
      report.checkpoints.push(label);
    };
    const center = id => article(id).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await capture('01');
    await checkpoint('initial', 'WEFR', 'WE', 'W');
    report.axe = { first: await inspectAxe(page) };
    const detail = article('R').getByRole('button', { name: /상세|코스 보기/ });
    await detail.tap();
    await button(/전체 코스로|접기/).waitFor();
    const body = await page.locator('main').innerText();
    for (const clue of ['노을 계단', '영업 중 인쇄', '지붕 책방']) assert.ok(body.includes(clue));
    await capture('long-detail');
    await button(/전체 코스로|접기/).tap();
    await guide('E').waitFor();
    await center('E');
    await guide('E').tap();
    const rect = await guide('E').boundingBox();
    assert.match(await guide('E').innerText(), /저장\s*중/);
    // Physical second tap while busy. Playwright locators would wait until enabled.
    await page.touchscreen.tap(rect.x + rect.width/2, rect.y + rect.height/2);
    await button(/동쪽.*다시/).waitFor();
    await center('E');
    await capture('02');
    await checkpoint('failure', 'WEFR', 'WE', 'W', 'E');
    report.axe.failure = await inspectAxe(page);
    await heart('F').tap();
    await heart('W').tap();
    await filter(/관심/).tap();
    await checkpoint('return', 'EF', 'EF', '', 'E');
    await guide('E').tap();
    await button(/동쪽.*저장됨/).waitFor();
    await checkpoint('retry', 'EF', 'EF', 'E');
    await filter(/전체/).tap();
    await page.reload();
    await checkpoint('reload', 'WEFR', 'EF', 'WE');
    await page.evaluate(() => scrollTo(0, 0));
    await capture('03');
    await guide('E').tap();
    await page.getByRole('dialog').waitFor();
    assert.ok((await page.getByRole('dialog').innerText()).includes('동쪽'));
    await capture('remove');
    await button(/취소/).tap();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await checkpoint('cancel removal', 'WEFR', 'EF', 'WE');
    await guide('E').tap();
    await page.getByRole('dialog').getByRole('button', { name: /삭제|지우기/ }).tap();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await checkpoint('remove local', 'WEFR', 'EF', 'W');
    await filter(/관심/).tap();
    await heart('E').tap();
    await heart('F').tap();
    await button(/전체 코스 보기/).waitFor();
    assert.equal(await page.locator('article:visible').count(), 0);
    await capture('empty');
    await button(/전체 코스 보기/).tap();
    await heart('R').tap();
    await page.reload();
    await checkpoint('refill', 'WEFR', 'R', 'W');
    report.tabs = await tabOrder(page);
    report.end = await inspectLayout(page);
    assert.deepEqual(issues, []);
  } finally {
    await context.close();
  }
}

const [source, dir] = process.argv.slice(2);
assert.ok(source && resolve(source).startsWith(process.cwd() + '/') &&
  dir && resolve(dir).startsWith(resolve('.local') + '/'), 'Usage: walk.mjs APP.html .local/results');
for (const [name, engine] of Object.entries(engines)) {
  const dest = join(dir, name);
  const report = { checkpoints: [] };
  const browser = await engine.launch();
  try {
    report.engine = browser.version();
    report.screens = await screens(browser, source, dest);
    await replay(browser, source, dest, report);
    console.log(name, report.checkpoints.join(' → '));
  } catch (error) {
    report.error = error.message;
    console.error(name, error);
    process.exitCode = 1;
  } finally {
    await browser.close();
    await mkdir(dest, { recursive: true });
    await writeFile(join(dest, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  }
}
