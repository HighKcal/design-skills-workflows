// Test the reader and writer on a disposable copy. Input pictures are never retouched.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const { FileBlob, PresentationFile } = await import(path.resolve('tools/engine.mjs'));

const [input, destination, mode, replacement] = process.argv.slice(2);
assert(['describe', 'replace'].includes(mode));
async function local(file) {
  const absolute = await fs.realpath(file);
  assert.equal(absolute, path.resolve(file));
  assert(absolute.startsWith(process.cwd() + path.sep));
  return absolute;
}
const source = await local(input);
const parent = await local(path.dirname(destination));
assert(parent.startsWith(path.resolve('.work') + path.sep));
const dest = path.resolve(destination);
assert.equal(path.dirname(dest), parent);
await fs.mkdir(dest);
const open = async file => PresentationFile.importPptx(await FileBlob.load(file));
const ppt = await open(source);
const first = deck => deck.slides.items[0].images.items[0];
const describe = deck => deck.slides.items.map(slide =>
  slide.images.items.map(picture => ({name: picture.name, alt: picture.alt})));
const before = describe(ppt);
const pic = first(ppt);
assert(pic);
if (mode === 'describe') {
  pic.alt = '흰 삼각형을 따라 작은 파란 물거품이 이어진다.';
} else {
  const {frame, crop, fit, geometry, lockAspectRatio} = pic;
  const blob = await fs.readFile(await local(replacement));
  pic.replace({blob, contentType: 'image/jpeg', alt:'교체 시험 그림', ...(fit ? {fit} : {})});
  pic.frame = frame;
  if (crop) pic.crop = crop;
  if (geometry) pic.geometry = geometry;
  pic.lockAspectRatio = lockAspectRatio;
}
const updated = describe(ppt);
const output = path.join(dest, 'trial.pptx');
await (await PresentationFile.exportPptx(ppt)).save(output);
const reopened = describe(await open(output));
await fs.writeFile(path.join(dest, 'diagnostics.json'),
  JSON.stringify({before, updated, reopened}, null, 2) + '\n');
console.log('First picture', before[0][0], updated[0][0], reopened[0][0]);
