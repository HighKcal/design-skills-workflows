// Teapot. From ppt/ in Bash after sourcing tools/runtime.sh.
// Use a fresh target name for each rendering. The originals remain replaceable.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { photographicDeck, box } from './photographs.mjs';

const [target, extra] = process.argv.slice(2);
assert(target && !extra && /^\.work\/[a-z0-9-]+$/.test(target), 'Use one fresh folder inside .work');
const { layout, style, notes, photo, save } =
  await photographicDeck('URW Gothic', target);
const files = {};
for (const [id, size] of [['025',4000], ['026',4000], ['046',3649]]) {
  const blob = await fs.readFile('examples/dresser/DP-18258-' + id + '.jpg');
  files[id] = { blob, w: size, h: size };
}

const ink = '#111111', lime = '#E9FF45', white = '#FFFEFA';
const met = 'The Metropolitan Museum of Art, Teapot, 2021.153.2. https://www.metmuseum.org/art/collection/search/823191';
const object = 'The Met credits designer Christopher Dresser and manufacturer James Dixon & Sons of Sheffield. The museum dates the teapot to about 1879.';
const angle = 42.5; // A type direction based on the photo, not a measurement of the object.
const clock = n => '0' + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const line = (value, pt, color, position, alignment='center', rotation=0, bold=true) =>
  ({ value, pt, color, position, alignment, rotation, bold });

let elapsed = 0, count = 0;
function scene(name, seconds, id, region, alt, words, cue, evidence) {
  const roles = {}, values = {};
  for (const [key, item] of Object.entries(words)) {
    const { value, pt, color, position, alignment, rotation, bold } = item;
    assert(value.trim() && !value.endsWith('.'));
    const textStyle = style(pt, color, { bold, alignment, verticalAlignment:'middle', wrap:'none' });
    roles[key] = [{ ...position, rotation }, textStyle, key === 'Title' ? 'title' : 'body'];
    values[key] = value;
  }
  // Text belongs to the open areas of one full-bleed photograph. On slide 5 the
  // recess between the feet is the text field. No shading or masking is added.
  const slide = layout(name, roles)(ink, values);
  const original = files[id];
  // The square source is mapped to 3200 units to make crops comparable across views.
  photo(slide, original, name, alt, box(0,0,1280,720), region.map(n => n * original.w / 3200));
  const from = clock(elapsed), to = clock(elapsed += seconds);
  const advance = elapsed === 60 ? 'End the screening at 01:00.' : 'Advance manually at ' + to + '.';
  notes(slide, [from + ' to ' + to + '. Hold in silence for ' + seconds + ' seconds. ' + advance, cue],
    [met, evidence, 'The Metropolitan Museum of Art, public domain photograph DP-18258-' + id + '.']);
  count++;
}

scene('Opening arch', 7, '026', [536,573,1664],
  'The curved support of the teapot handle frames the round knob on its lid.', {
    Title: line('Teapot', 100, lime, box(346,318,590,171)),
    Designer: line('Christopher Dresser', 21, white, box(380,488,520,51))
  },
  'Open inside the arch. Follow the dark strip of wood that runs behind the metal support.',
  object);

scene('Ebony grip', 7, '025', [1772,894,1330],
  'A straight ebony grip runs diagonally down to the right between metal collars.', {
    Title: line('Ebony', 112, lime, box(560,169,590,202), 'center', angle)
  },
  'Hold on the long grain of the grip. Keep its upper edge in view until the cut.',
  'The Met lists ebony and silverplate as the materials. The dark bar forms the grip in the photograph.');

scene('Silverplate spout', 7, '025', [0,1424,874],
  'The silver-plated spout narrows to an oval opening at the upper left.', {
    Title: line('Silverplate', 74, lime, box(488,185,733,146), 'center', angle)
  },
  'The bright edge of the spout takes the place of the dark wood. Let the eye move back up to the opening.',
  'The museum identifies the finish as silverplate. The same profile photograph supplies both details.');

scene('Profile', 10, '025', [0,753,3200],
  'In profile, the spout on the left and the grip on the right share a similar slope above the dome.', {
    Title: line('Grip', 42, lime, box(970,94,232,108), 'center', angle),
    Action: line('Pour', 42, lime, box(141,259,232,108), 'center', angle)
  },
  'Reveal the complete object. The spout and grip repeat the same diagonal at opposite ends of the dome.',
  'The profile photograph shows the relationship between the two edges. Their apparent angle depends on the viewpoint.');

scene('Weight', 8, '025', [917,2126,977],
  'Two short cylindrical feet frame the shadow beneath the broad metal body.', {
    Title: line('500 g', 71, lime, box(303,359,674,140))
  },
  'Pause at tabletop level. The weight sits in the shadow between the two near feet.',
  'The Met records the weight of this example as 500 grams.');

scene('Signatures', 10, '046', [0,615,3140],
  'The stamped signature of Christopher Dresser appears above the initials JD&S and the number 2277.', {
    Designer: line('Designer', 18, ink, box(54,311,365,56), 'right', 0, false),
    Title: line('Christopher Dresser', 26, ink, box(29,359,392,63), 'right'),
    Manufacturer: line('Maker', 18, ink, box(862,391,365,56), 'left', 0, false),
    Maker: line('James Dixon & Sons', 26, ink, box(860,439,397,63), 'left')
  },
  'Find the signature at the center. Read down to the initials. Leave the date for the final frame.',
  'The Met identifies both parties in its object record. The photograph shows the digits 2277 beneath the initials.');

scene('Sheffield', 11, '026', [0,461,3200],
  'A view from the opposite side shows the arch over the domed body and the short spout pointing right.', {
    Title: line('c. 1879', 99, lime, box(720,76,502,155)),
    Place: line('Sheffield, England', 21, white, box(811,230,320,50))
  },
  'Return to the opening arch in a wider view. Hold the approximate date and place of manufacture to the end.',
  object);

assert.equal(count, 7);
assert.equal(elapsed, 60);
console.log(await save(count));
