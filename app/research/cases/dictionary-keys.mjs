/** Additional path from the implementation review. Report focus separately from visibility. */
import assert from 'node:assert/strict';
import { mkdir, realpath } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { engines } from '../mobile.mjs';
import { fileApp } from '../file-app.mjs';
import { controls, choose, first, revised, original, book, tap } from './dictionary.mjs';

const [source,folder]=process.argv.slice(2);
const base=resolve(folder);
assert.ok(base.startsWith(resolve('.local')+sep));
await mkdir(base,{recursive:true});
assert.equal(await realpath(base),base);

const mark = field => field.evaluate(el=>{
  const rect=el.getBoundingClientRect();
  return { focus:document.activeElement===el, top:Math.round(rect.y), bottom:Math.round(rect.bottom),
    selected:el.selectionEnd-el.selectionStart, direction:el.selectionDirection,
    clippedBelow:Math.max(0,Math.round(rect.bottom-innerHeight)) };
});

for(const [name,engine] of Object.entries(engines)) {
  const browser=await engine.launch();
  try {
    const {page,context,issues}=await fileApp(browser,source,{width:320,height:568});
    const ui=controls(page);
    await choose(page,'21');
    for (let i=0;i<9 && !(await mark(ui.word)).focus;i++) await page.keyboard.press('Tab');
    assert.ok((await mark(ui.word)).focus);
    await page.keyboard.insertText(first.word);
    await page.keyboard.press('Tab');
    await page.waitForTimeout(550);
    assert.ok((await mark(ui.sense)).focus);
    await page.keyboard.insertText(revised.sense);
    await page.waitForTimeout(550);
    console.log(name,'second line',await mark(ui.sense));
    await page.screenshot({path:join(base,name+'-line.png'),animations:'disabled'});
    for (let i=0;i<2;i++) await page.keyboard.press('Shift+ArrowLeft');
    const before=await mark(ui.sense);
    assert.equal(before.selected,2);
    await tap(ui.toggle);
    await book(page,original,[first.word,revised.sense]);
    await tap(ui.toggle);
    const resumed=await mark(ui.sense);
    assert.ok(resumed.focus);
    assert.equal(await ui.sense.inputValue(),revised.sense);
    await page.keyboard.press('Shift+ArrowLeft');
    const after=await mark(ui.sense);
    console.log(name,'selection',before.selected,before.direction,'→',resumed.selected,
      resumed.direction,'→',after.selected,after.direction);
    assert.deepEqual(issues,[]);
    await context.close();
  } finally {
    await browser.close();
  }
}
