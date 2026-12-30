/** Input and reading adapters for anonymous shopping-list implementations.
 * Match rendered rows by name. Never read or replace the app's internal arrays.
 */
import assert from 'node:assert/strict';

const shared = {
  name: '.name', qty: '.qty', buy: '[role="checkbox"]', owner: '.owner',
  choice: '[data-who]', tab: 'button[data-day][aria-pressed]',
  active: '[aria-pressed="true"]', picked: '[aria-checked="true"]',
};

export function inputTrace(page) {
  return page.evaluateHandle(() => {
    const events = [];
    for (const type of ['pointerdown','pointerup','pointercancel','click']) {
      addEventListener(type, e => {
        const target = e.target.closest('button, [role=checkbox], input');
        events.push({
          type, t:e.timeStamp, point:[e.clientX,e.clientY], trusted:e.isTrusted,
          target:target?.getAttribute('aria-label') || target?.textContent.trim() || e.target.localName,
        });
      }, {capture:true,passive:true});
    }
    return () => events;
  });
}

export async function marketControls(page) {
  const layouts = [
    {detect:'#book .paper', list: 'li.item', name: '.foodName', qty: '.quantity', owner:'.assignee',
      start:'#move', pick:'.selectRow', commit:'#commit', cancel:'#cancel'},
    {detect:'.sheet [data-row]', list:'[data-row]', start:'[data-act="start"]',
      pick:'.pick', review:'[data-act="review"]', commit:'[data-act="apply"]', cancel:'[data-act="cancel"]'},
    {detect:'#items .ticking', list:'#items li', choice:'#people button[data-person]',
      start:'#begin', pick:'.pickChoice', commit:'#commit', cancel:'#moveBack'},
    {detect:'#paper #items .who', list:'.row', owner:'.who', choice:'button.person',
      start:'#move', pick:'button.pick', commit:'#confirm', cancel:'.cancel'},
    {detect:'li.row [data-buy]', list:'li.row', choice:'button.person',
      start:'#move', pick:'[data-pick]', commit:'#confirm', cancel:'#cancel'},
    {detect:'li.row[data-item] .buy', list:'li.row[data-item]', choice:'button.choice[data-person]',
      start:'button.move', pick:'button.pick', commit:'button.send', cancel:'button.cancel'},
  ];
  const fits = [];
  for (const spec of layouts) if (await page.locator(spec.detect).count()) fits.push(spec);
  assert.equal(fits.length, 1, 'unknown or ambiguous shopping-list layout');
  const s = {...shared, ...fits[0]};
  const all = selector => page.locator(selector).filter({visible:true});
  const rows = all(s.list);
  const row = id => rows.filter({hasText:id});
  const by = (selector, id) => all(selector).filter({hasText:id});
  const single = (item, field) => item.locator(s[field]);

  async function read() {
    const day = (await all(s.tab + s.active).innerText()).trim().slice(0, 2);
    assert.ok(['오늘', '내일'].includes(day));
    const values = await rows.evaluateAll((nodes, s) => nodes.map(el => {
      const text = key => el.querySelector(s[key]).innerText.trim();
      return {id:text('name'), qty:text('qty'), owner:text('owner'),
        status:el.querySelector(s.buy).getAttribute('aria-checked')};
    }), s);
    const items = values.map(({status, ...row}) => {
      assert.match(status, /^(true|false)$/);
      return {...row, bought:status === 'true'};
    });
    return {day, items};
  }

  return {
    read, rows, row, single, tab:day => by(s.tab, day),
    buy:id => single(row(id), 'buy'), owner:id => single(row(id), 'owner'),
    roster:all(s.choice), choose:name => by(s.choice, name),
    start:all(s.start), pick:id => by(s.pick, id), selected:all(s.pick + s.picked),
    review:s.review && all(s.review), cancel:all(s.cancel), commit:all(s.commit),
  };
}
