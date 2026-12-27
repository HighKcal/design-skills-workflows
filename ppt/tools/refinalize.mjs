// Validate an existing native candidate after a scoped edit. No chart regeneration.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [dir, source, family, size, slideCount, tableList, chartList] = process.argv.slice(2);
const owners = value => {
  if (!value || value === '-') return [];
  const result = value.split(',').map(Number);
  assert(result.every(v => Number.isInteger(v) && v >= 1 && v <= Number(slideCount)));
  return result;
};
const tables = owners(tableList);
const workspaceDir = await fs.realpath(dir);
assert.equal(workspaceDir, path.resolve(dir));
assert(workspaceDir.startsWith(path.resolve('.work') + path.sep));
const candidatePath = path.join(workspaceDir, 'candidate.pptx');
assert.equal(await fs.realpath(candidatePath), candidatePath);
const sourcePresentationPath = await fs.realpath(source);
assert.equal(sourcePresentationPath, path.resolve(source));
assert(sourcePresentationPath.startsWith(process.cwd() + path.sep));
assert(/^[1-9]\d*,[1-9]\d*$/.test(size));
const helper = name => path.join(process.env.SKILL_DIR, 'container_tools', name);
const { finalizePresentation } = await import(pathToFileURL(helper('artifact_tool_utils.mjs')).href);
const out = path.join(workspaceDir, 'out');
await fs.mkdir(out);
await finalizePresentation({
  workspaceDir, candidatePath, sourcePresentationPath,
  finalPath: path.join(out, 'deck.pptx'),
  fontPolicy: {basis:'design', families:[family]},
  explicitTotalSlideCount: Number(slideCount),
  requiredNativeChartOwnerSlides: owners(chartList),
  requiredNativeTableOwnerSlides: tables,
  layoutArgs:['--expected-slide-size-emu', size, '--validate-bullet-geometry',
    '--cover-role','preserve', ...tables.flatMap(n => ['--require-native-table-slide', String(n)])],
  pythonExecutable: process.env.RUNTIME_PYTHON,
  integrityValidatorPath: helper('inspect_presentation_package_integrity.py'),
  layoutValidatorPath: helper('inspect_presentation_layout_geometry.py'),
  receiptPath: path.join(workspaceDir,'checks.json'),
  verifyArtifactToolImport: true,
});
