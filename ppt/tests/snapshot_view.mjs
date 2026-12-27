// Controlled edit of the two single-series, numeric snapshots in the repair-site study.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { importRuntimeModule } = await import(pathToFileURL(
  path.join(process.env.SKILL_DIR, 'container_tools', 'runtime_helpers.mjs')).href);
const { SpreadsheetFile, FileBlob } = await importRuntimeModule('@oai/artifact-tool');
const [dir, mode] = process.argv.slice(2);
const root = await fs.realpath(dir);
assert.equal(path.resolve(dir), root);
assert(root.startsWith(path.resolve('.work') + path.sep));
assert(['original', 'roundtrip', 'wide', 'short', 'both'].includes(mode));
const input = path.join(root, 'original.xlsx');
assert.equal(await fs.realpath(input), input);
const open = async p => SpreadsheetFile.importXlsx(await FileBlob.load(p));
const book = await open(input);
const sheet = book.worksheets.getItemAt(0);
const area = 'A1:B6';
const cells = sheet.getRange(area);
const values = cells.values;
assert.equal(sheet.name, 'Chart Data');
assert.deepEqual(values.slice(1,4), [
  ['느티광장', Number((161 / 179).toPrecision(15))],
  ['달빛시장', 117 / 130],
  ['솔밭공원', 72 / 75],
]);
assert(values[5][0].startsWith('Source:'));
assert(!cells.formulas.flat().some(Boolean));
const render = async (wb, name) => {
  const b = await wb.render({sheetName: sheet.name, range: area, format:'png', scale: 1.5});
  await fs.writeFile(path.join(root, name + '.png'), new Uint8Array(await b.arrayBuffer()), {flag:'wx'});
};
if (mode !== 'original') {
  if (mode === 'wide' || mode === 'both') sheet.getRange('B1:B4').format.columnWidth = 26;
  if (mode === 'short' || mode === 'both') sheet.getRange('B2:B4').setNumberFormat('0.00%');
  book.recalculate();
}
console.log((await book.inspect({kind:'table', range:"'Chart Data'!A1:B6",
  include:'values,formulas', tableMaxRows:6, tableMaxCols:2, maxChars:700})).ndjson);
const errors = await book.inspect({kind:'match',
  searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',
  options:{useRegex:true, maxResults:50}, summary:'Formula errors'});
console.log(errors.ndjson);
await render(book, mode);
if (mode !== 'original') {
  const output = path.join(root, mode + '.xlsx');
  assert.equal((await fs.stat(output).catch(e => { if (e.code !== 'ENOENT') throw e; })), undefined);
  await (await SpreadsheetFile.exportXlsx(book)).save(output);
  const saved = (await open(output)).worksheets.getItem(sheet.name);
  assert.deepEqual(saved.getRange(area).values, values);
  assert(!saved.getRange(area).formulas.flat().some(Boolean));
}
