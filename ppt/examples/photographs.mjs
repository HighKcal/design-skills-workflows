// Shared by the photographic examples. Source bytes stay intact in replaceable pictures.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { box, createDeck, finish, Presentation } from '../tools/engine.mjs';

export { box };

// Repeated place settings can exceed the native exporter's memory before ZIP compaction.
// Reuse embedded bytes in the public presentation model, keeping every picture and crop.
function sharePictureSources(presentation, descriptions) {
  const doc = presentation.toProto();
  const media = new Map(doc.images.map(image => [image.id, image]));
  const unique = [];
  const seen = new Set();
  for (const slide of doc.slides) {
    for (const item of slide.elements) {
      if (!item.imageReference) continue;
      assert(descriptions.has(item.name) && !seen.has(item.name));
      seen.add(item.name);
      const image = media.get(item.imageReference.id);
      assert(image?.data?.length && !image.uri && !image.prompt);
      const same = unique.find(source => source.contentType === image.contentType &&
        source.data.length === image.data.length && Buffer.compare(source.data, image.data) === 0);
      if (same) item.imageReference.id = same.id;
      else unique.push(image);
    }
  }
  // This opt-in is only for these flat decks of local photos, without other media.
  assert.equal(seen.size, descriptions.size);
  assert.equal(doc.images.length, seen.size);
  doc.images = unique;
  return Presentation.load(doc);
}

export async function photographicDeck(family, directory, {portrait=false} = {}) {
  const work = path.resolve(directory);
  assert(work.startsWith(path.resolve('.work') + path.sep));
  assert.equal(await fs.realpath(path.dirname(work)), path.dirname(work));
  await fs.mkdir(work);
  const deck = createDeck(family, {portrait});
  const descriptions = new Map();
  const inputs = new Set();

  // Width is measured in original pixels. Compute height from the frame to avoid distortion.
  function photo(slide, original, name, alt, frame, region, geometry = 'rect') {
    assert(!descriptions.has(name) && alt.trim() && name.trim());
    const { w, h, blob } = original;
    const [x, y, width] = region;
    const height = width * frame.height / frame.width;
    const crop = {left:x / w, top:y / h, right:1 - (x + width) / w, bottom:1 - (y + height) / h};
    assert(width > 0 && Object.values(crop).every(n => n >= -0.000001 && n < 1), name);
    for (const side of Object.keys(crop)) crop[side] = Math.max(0, crop[side]);
    const contentType = original.contentType ?? 'image/jpeg';
    assert(['image/jpeg','image/png'].includes(contentType));
    const item = slide.images.add({blob, contentType, position:frame, crop, alt, geometry});
    item.name = name;
    item.lockAspectRatio = true;
    // Where an image fills the page, editable text is intentionally in its quiet area.
    for (const shape of slide.shapes.items) shape.bringToFront();
    inputs.add(blob);
    descriptions.set(name, alt);
    return item;
  }

  async function save(count, { tables = [], charts = [], chartSources, coverRole = 'cover', shareMedia = false } = {}) {
    assert(['cover', 'none'].includes(coverRole), 'Choose a cover or a standalone exhibit.');
    const author = path.join(work, 'author');
    const outputDeck = shareMedia ? {...deck, presentation:sharePictureSources(deck.presentation, descriptions)} : deck;
    await finish(outputDeck, author, {explicitTotalSlideCount:count, layoutArgs:['--cover-role', coverRole],
      requiredNativeTableOwnerSlides:tables, requiredNativeChartOwnerSlides:charts,
      ...(charts.length ? {materializeLiteralChartWorkbooks:true, chartSources} : {})});
    const source = path.join(author, 'out/deck.pptx');
    const reduced = path.join(work, 'plates.pptx');
    const script = 'runs/0006/frozen/draft/scripts/picture_text.py';
    const py = (...args) => execFileSync('python3', ['-B', ...args], {encoding:'utf8'});
    // Single slides and short inserts may use each source only once.
    if (shareMedia || descriptions.size === inputs.size) await fs.copyFile(source, reduced, fs.constants.COPYFILE_EXCL);
    else py('tools/compact_media.py', source, reduced);
    const form = JSON.parse(py(script, reduced));
    assert.deepEqual(new Set(form.pictures.map(p => p.name)), new Set(descriptions.keys()));
    assert.equal(form.pictures.length, descriptions.size);
    for (const image of form.pictures) image.description = descriptions.get(image.name);
    const proposal = path.join(work, 'descriptions.json');
    await fs.writeFile(proposal, JSON.stringify(form, null, 2));
    const dest = path.join(work, 'candidate.pptx');
    if (JSON.parse(py(script, reduced)).pictures.every(p => descriptions.get(p.name) === p.description)) {
      await fs.copyFile(reduced, dest, fs.constants.COPYFILE_EXCL);
    } else {
      py(script, reduced, '--descriptions', proposal, '--save-as', dest);
    }
    execFileSync(process.execPath, ['tools/refinalize.mjs', work, source, family,
      deck.slideSizeEmu, String(count), tables.join(',') || '-', charts.join(',') || '-',
      '--review'], {stdio:'inherit'});
    const output = path.join(work, 'out/deck.pptx');
    assert.deepEqual(JSON.parse(py(script, output)).pictures, form.pictures);
    execFileSync('python3', ['-B', 'tools/render.py', output, path.join(work, 'actual')], {stdio:'inherit'});
    return output;
  }
  return { ...deck, photo, save };
}
