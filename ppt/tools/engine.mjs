// Neutral local authoring adapter. Both producers get the same object APIs and file checks.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { SKILL_DIR, RUNTIME_PYTHON } = process.env;
if (!SKILL_DIR || !RUNTIME_PYTHON) throw Error('Source tools/runtime.sh in Bash first.');
const helper = name => path.join(SKILL_DIR, 'container_tools', name);
const load = name => import(pathToFileURL(helper(name)).href);
const { importRuntimeModule } = await load('runtime_helpers.mjs');
export const { Presentation, FileBlob, PresentationFile } = await importRuntimeModule('@oai/artifact-tool');
export const { defineLayoutSlot, fillLayoutSlot } = await load('native_layout_slots.mjs');
const { makeSpeakerNotesParagraphs, finalizePresentation, applyPresentationChartFont } =
  await load('artifact_tool_utils.mjs');

export const box = (left, top, width, height) => ({ left, top, width, height });
export const quiet = { style: 'solid', fill: 'none', width: 0 };

export function createDeck(family, {portrait=false} = {}) {
  const size = portrait ? {width:720, height:1280} : {width:1280, height:720};
  const slideSizeEmu = [size.width, size.height].map(x => x * 9525).join(',');
  const presentation = Presentation.create({ slideSize: size });
  const fontPolicy = { basis: 'design', families: [family] };
  const master = presentation.masters.add('Content');
  const style = (pt, color, options = {}) => ({
    typeface: family, fontSize: pt + 'pt', color,
    insets: 0, autoFit: 'none', verticalAlignment: 'top', ...options,
  });
  function layout(name, roles) {
    const base = presentation.layouts.add(name);
    base.setParentLayoutId(master.id);
    const slots = Object.entries(roles).map(([role, [position, textStyle, type]], index) =>
      defineLayoutSlot(base, { name: role, type: type ?? role.toLowerCase(), index,
        position, style: textStyle }));
    return (background, values) => {
      const slide = presentation.slides.add({ layoutId: base.id });
      slide.background.fill = background;
      for (const slot of slots) {
        if (values[slot.name] !== undefined) fillLayoutSlot(slide, slot, values[slot.name]);
      }
      return slide;
    };
  }
  function text(slide, name, value, position, textStyle) {
    const shape = slide.shapes.add({ name, geometry: 'textbox', position, fill: 'none', line: quiet });
    shape.text = value;
    shape.text.style = textStyle;
    return shape;
  }
  function notes(slide, cues = [], sources = []) {
    slide.speakerNotes.text = makeSpeakerNotesParagraphs({ cues, sources });
  }
  function chart(slide, kind, config) {
    const object = slide.charts.add(kind, config);
    return applyPresentationChartFont(object, { fontFamily: family });
  }
  return { presentation, fontPolicy, slideSizeEmu, layout, text, style, chart, notes };
}

export async function preview(presentation, dir) {
  await fs.mkdir(dir);
  for (const [i, slide] of presentation.slides.items.entries()) {
    const png = await presentation.export({ slide, format: 'png', scale: 1 });
    await fs.writeFile(path.join(dir, String(i + 1).padStart(4, '0') + '.png'),
      new Uint8Array(await png.arrayBuffer()));
  }
}

// The destination is a new local directory. Validation receipts and previews stay private.
export async function finish({ presentation, fontPolicy, slideSizeEmu = '12192000,6858000' }, dest, requirements) {
  const workspaceDir = path.resolve(dest);
  const root = process.cwd();
  if (!workspaceDir.startsWith(root + path.sep) || !(await fs.stat('PPT_Design_Workflow.txt')).isFile())
    throw Error('Choose a new subdirectory in ppt/.');
  const parent = path.dirname(workspaceDir);
  if (await fs.realpath(parent) !== parent) throw Error('Use a physical parent directory.');
  await fs.mkdir(workspaceDir);
  const staging = path.join(workspaceDir, 'private');
  const output = path.join(workspaceDir, 'out');
  await fs.mkdir(staging);
  await fs.mkdir(output);
  await preview(presentation, path.join(workspaceDir, 'preview'));
  const candidatePath = path.join(staging, 'candidate.pptx');
  const finalPath = path.join(output, 'deck.pptx');
  await (await PresentationFile.exportPptx(presentation)).save(candidatePath);
  const owners = requirements.requiredNativeTableOwnerSlides ?? [];
  const result = await finalizePresentation({
    ...requirements, workspaceDir, candidatePath, finalPath, fontPolicy,
    pythonExecutable: RUNTIME_PYTHON,
    integrityValidatorPath: helper('inspect_presentation_package_integrity.py'),
    layoutValidatorPath: helper('inspect_presentation_layout_geometry.py'),
    layoutArgs: ['--expected-slide-size-emu', slideSizeEmu, '--validate-bullet-geometry',
      ...(requirements.layoutArgs ?? []),
      ...owners.flatMap(n => ['--require-native-table-slide', String(n)])],
    requiredNativeTableOwnerSlides: owners, verifyArtifactToolImport: true,
    receiptPath: path.join(staging, 'checks.json'),
  });
  console.log('Finalized', path.relative(root, result.finalPath));
  return result;
}
