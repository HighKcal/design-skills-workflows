/** Keyboard-only supplement. The last 31 patch vanishes from the available choices. */
import { withGtk } from '../gtk.mjs';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';

const files = process.argv.slice(2);
assert.ok(files.length, 'Supply one or both workbench main.py files');
for (const file of files) {
  await withGtk(file, async ({tree, page, resize, warnings}) => {
    assert.deepEqual(await resize(780,560), [780,560]);
    const focus = async () => {
      const item = (await tree()).find(w => w.focus);
      return item?.label || item?.tip || item?.type || 'none';
    };
    async function step(key) {
      await page.keyboard.press(key);
      await delay(key === 'Tab' ? 80 : 370);
      return focus();
    }
    async function tabs(pattern) {
      const order = [await focus()];
      for (let n = 0; n < 25; n++) {
        if (pattern.test(order.at(-1))) return order;
        order.push(await step('Tab'));
      }
      throw Error('Cannot reach ' + pattern + ' via ' + order);
    }
    const cells = await tabs(/^B3 ·/);
    await step('Enter');
    assert.ok((await tree()).some(w => w.tip?.startsWith('B3 ·') && w.tip.includes('선택')));
    const pieces = await tabs(/^31번/);
    const destination = await step('Enter');
    const nodes = await tree();
    assert.ok(nodes.some(w => w.tip?.startsWith('B3 ·') && w.tip.includes('놓음')));
    assert.ok(nodes.some(w => w.tip?.startsWith('31번') && w.tip.endsWith(' 0장') && !w.enabled));
    assert.ok(nodes.some(w => w.text?.startsWith('6 / 12')));
    const nextTab = await step('Tab');
    console.log(file, { tabsToCell:cells.length-1, tabsToPiece:pieces.length-1,
      destination, nextTab, warnings });
  }, { width:1500, height:980 });
}
