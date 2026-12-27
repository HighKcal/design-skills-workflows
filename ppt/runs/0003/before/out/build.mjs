import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [output, inputs, skill] = process.argv.slice(2).map(arg => path.resolve(arg));
const source = path.join(inputs, 'press.pptx');
const inspector = path.join(skill, 'scripts', 'inspect_deck.py');
const verify = path.resolve('tools/refinalize.mjs');
const working = path.join(output, 'work');
const candidate = path.join(output, 'candidate.pptx');
const final = path.join(output, 'out', 'deck.pptx');
assert(output.startsWith(path.resolve('.work') + path.sep));
for (const file of [path.dirname(output), source, inspector, verify]) {
  assert.equal(await fs.realpath(file), file);
}
await fs.mkdir(output);
await fs.mkdir(working);
const { FileBlob, PresentationFile } = await import(pathToFileURL(path.resolve('tools/engine.mjs')));
const open = async file => PresentationFile.importPptx(await FileBlob.load(file));
const inventory = file => JSON.parse(execFileSync('python3', [inspector, file, '--json'], { encoding: 'utf8' })).slides;
const slides = inventory(source);
const target = slides[3];
assert.equal(target.text[0], '담당별 집결 시각과 장소');
assert(slides[1].text.includes('활자실'));
assert.equal(slides[2].charts.length, 1);
assert(slides[2].charts[0].embedded);
assert.equal(target.tables.length, 1);
const [rows] = target.tables;
const column = rows[0].indexOf('집결 장소');
const row = rows.findIndex(r => r[0] === '체험' && r[1] === '17:30');
assert.equal(rows[row][column], '활자실');
const place = '조판 준비실';
const expected = structuredClone(slides);
expected[3].tables[0][row][column] = place;

// Only copy the edited run. A full re-export can drop the unrelated embedded workbook.
const project = String.raw`
from copy import copy
import sys
from xml.etree import ElementTree as ET
from xml.sax.saxutils import escape
from zipfile import ZipFile
source, donor, dest, part, row, col, old, new = sys.argv[1:]
def cell(raw):
    table, = ET.fromstring(raw).findall('.//{*}tbl')
    c = table.findall('{*}tr')[int(row)].findall('{*}tc')[int(col)]
    run, = c.findall('.//{*}t')
    return run.text
def encoded(text):
    return ('<a:t>' + escape(text) + '</a:t>').encode()
with ZipFile(source) as src, ZipFile(donor) as draft:
    assert len(set(src.namelist())) == len(src.namelist())
    raw = src.read(part)
    value = cell(draft.read(part))
    assert cell(raw) == old and value == new and raw.count(encoded(old)) == 1
    changed = raw.replace(encoded(old), encoded(value), 1)
    assert cell(changed) == new
    with ZipFile(dest, 'x') as out:
        out.comment = src.comment
        for item in src.infolist():
            out.writestr(copy(item), changed if item.filename == part else src.read(item))
    with ZipFile(dest) as result:
        assert result.testzip() is None and result.namelist() == src.namelist()
        for name in src.namelist():
            assert result.read(name) == (changed if name == part else src.read(name))
`;
async function edit(file, dest, old, value, stem) {
  const deck = await open(file);
  const query = { select: "$.slides[3].elements[?(@.kind == 'table')]", include: ['id', 'text', 'position'] };
  const [table] = (await deck.inspect(query)).records;
  const cell = deck.resolve(table.id).getCell(row, column);
  assert.equal(cell.text.toString(), old);
  cell.text.replace(old, value);
  const [after] = (await deck.inspect(query)).records;
  assert.equal(after.text, table.text.replace(old, value));
  assert.deepEqual(after.position, table.position);
  const donor = path.join(working, stem + '.pptx');
  await (await PresentationFile.exportPptx(deck)).save(donor);
  execFileSync('python3', ['-', file, donor, dest, target.part, String(row), String(column), old, value], {input: project});
}
await edit(source, candidate, '활자실', place, 'edited');
assert.deepEqual(inventory(candidate), expected);
execFileSync(process.env.RUNTIME_NODE, [verify, output, source, 'Noto Serif CJK KR', '12192000,6858000', '4', '4', '3', '--review'], {stdio: 'inherit'});
assert.deepEqual(await fs.readFile(final), await fs.readFile(candidate));
assert.deepEqual(inventory(final), expected);

// Check reversibility on a disposable copy, using the same workbook-preserving save.
const check = path.join(working, 'check.pptx');
await edit(final, check, place, '활자실', 'restored');
assert.deepEqual(inventory(check), slides);
const restored = await open(check);
assert.equal(restored.slides.items[3].tables.items[0].getCell(row, column).text.toString(), '활자실');
