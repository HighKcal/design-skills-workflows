// Research probe only. Round-trip one exact, unique field in a disposable copy.
import { PresentationFile, FileBlob } from './engine.mjs';
import fs from 'node:fs/promises';

const [method, src, slideNo, oldText, next, dest] = process.argv.slice(2);
const doc = await PresentationFile.importPptx(await FileBlob.load(src));
const slide = doc.slides.items[Number(slideNo) - 1];
if (!slide) throw Error('Slide not found');
const matches = [];
for (const obj of slide.shapes.items) {
  if (obj.text?.toString() === oldText) matches.push(obj.text);
}
for (const table of slide.tables.items) {
  for (let i = 0; i < table.rowCount; i++) {
    for (let j = 0; j < table.columnCount; j++) {
      const field = table.getCell(i, j).text;
      if (field.toString() === oldText) matches.push(field);
    }
  }
}
if (matches.length !== 1) throw Error('Expected one matching field, found ' + matches.length);
if (method === 'read') {
  console.log('Verified the new text after reopening');
} else if (method === 'change') {
  matches[0].replace(oldText, next);
  if (matches[0].toString() !== next) throw Error('Native text replacement failed');
  const result = await PresentationFile.exportPptx(doc);
  await fs.writeFile(dest, result.data, { flag: 'wx' });
} else throw Error('Use change or read');
