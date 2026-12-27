/** Supplemental probe. Fail an undo at completion, then relaunch without retrying.
 * Run with 0002 originals only. All data exists for this test alone. */
import { withGtk } from '../gtk.mjs';
import { pattern, sequence } from './quilt-state.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const files = process.argv.slice(2);
assert.ok(files.length, 'Supply one or both workbench main.py files');
for (const source of files) {
  const dataDir = mkdtempSync('.local/quilt-save-');
  const folder = join(dataDir, 'quilt-workbench');
  const save = join(folder, 'progress.json');
  const options = { width:1500, height:980, dataDir };
  function disk() {
    const content = JSON.parse(readFileSync(save));
    return content.placements ?? content;
  }
  function readFeedback(nodes) {
    const labels = nodes.map(n => n.text).filter(Boolean);
    return {
      board: labels.find(t => /^\d+ \/ 12/.test(t)), disk: disk().length+5,
      warning: labels.filter(t => /실패|저장할 수|다시 저장|완성|채웠어요/.test(t)),
    };
  }
  try {
    await withGtk(source, async ({tree, click, resize, until}) => {
      await resize(780,560);
      for (const id of sequence) {
        const get = async key => (await tree()).find(w => w.type === 'GtkButton' && w.tip?.startsWith(key));
        await click(await get(id + ' ·'));
        await until(async () => (await get(id + ' ·')).tip.includes('선택'), 'selection');
        await click(await get(pattern[id] + '번 '));
        await until(async () => !(await get(id + ' ·')).enabled, 'placed');
      }
      assert.deepEqual(disk(), sequence);
      const undo = (await tree()).find(n => n.type === 'GtkButton' &&
        (n.label || n.tip || '').includes('되돌리기'));
      assert.ok(undo.enabled);
      // A regular file occupying the expected directory reliably fails mkdir, even as root.
      renameSync(folder, folder + '.old');
      writeFileSync(folder, 'fixture', { flag:'wx' });
      try {
        await click(undo);
        await delay(360);
      } finally {
        unlinkSync(folder);
        renameSync(folder + '.old', folder);
      }
      assert.deepEqual(disk(), sequence);
      console.log(source, 'after failed undo', readFeedback(await tree()));
    }, options);
    await withGtk(source, async ({tree}) => {
      const restored = readFeedback(await tree());
      console.log(source, 'relaunch without retry', restored);
      assert.match(restored.board, /^12 \/ 12/);
    }, options);
  } finally {
    rmSync(dataDir, {recursive:true, force:true});
  }
}
