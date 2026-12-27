import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const [destination, request, skill] = process.argv.slice(2);
const dir = path.resolve(destination);
const src = path.resolve(request, 'press.pptx');
const scripts = path.resolve(skill, 'scripts');
const candidate = path.join(dir, 'candidate.pptx');
const result = path.join(dir, 'out', 'deck.pptx');
const oldPlace = '활자실';
const newPlace = '조판 준비실';

assert(dir.startsWith(path.resolve('.work') + path.sep));
assert.equal(await fs.realpath(path.dirname(dir)), path.dirname(dir));
for (const file of [src, scripts]) assert.equal(await fs.realpath(file), file);
await fs.mkdir(dir);

function inspect(file) {
  const data = execFileSync('python3', [path.join(scripts, 'inspect_deck.py'), file, '--json'],
    { encoding: 'utf8' });
  return JSON.parse(data).slides;
}

// Select by visible role and column, with the original time as a cross-check.
const expected = inspect(src);
assert.equal(expected.length, 4);
assert(expected[1].text.includes(oldPlace));
assert(expected[2].charts[0].embedded && !expected[2].charts[0].external);
const schedule = expected[3];
assert(!schedule.hidden && !schedule.merges.length);
assert.equal(schedule.tables.length, 1);
const table = schedule.tables[0];
const [role, time, place] = ['담당', '집결 시각', '집결 장소'].map(label => table[0].indexOf(label));
assert.deepEqual([role, time, place], [0, 1, 2]);
const matches = table.filter(row => row[role] === '체험');
assert.equal(matches.length, 1);
const row = matches[0];
assert.equal(row[time], '17:30');
assert.equal(row[place], oldPlace);
row[place] = newPlace;

// The scoped editor checks the unique run and compares every saved package member.
execFileSync('python3', [path.join(scripts, 'change_text.py'), src, candidate,
  '--slide', String(schedule.number), '--old', oldPlace, '--new', newPlace], { stdio: 'inherit' });
assert.deepEqual(inspect(candidate), expected);

execFileSync(process.env.RUNTIME_NODE, [path.resolve('tools/refinalize.mjs'), dir, src,
  'Noto Serif CJK KR', '12192000,6858000', '4', '4', '3', '--review'], { stdio: 'inherit' });
assert.deepEqual(inspect(result), expected);
assert((await fs.readFile(candidate)).equals(await fs.readFile(result)));
