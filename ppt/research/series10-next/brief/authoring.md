# Completing the sequence

Run in the local presentation project, with the supplied font and tools configured. The three finished pages, the pictures and all notes come from `scene.mjs`. The missing page is slide 3. The presentation is 1280 × 720. The module uses the local `examples/photographs.mjs` adapter and the installed presentation runtime to save and render.

Use this entry point in your own `build.mjs`. Use a fresh output path on every run.

```js
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [dest, brief] = process.argv.slice(2);
const {show} = await import(pathToFileURL(path.resolve(brief, 'scene.mjs')));
await show(dest, async ({s, text, box, style, face, put, frames, alts, name}) => {
  // Design only s. The three other pages are already complete.
});
```

- To see just the three supplied pages first, call `await show(dest)` with no callback in a separate run. It skips the missing page. Read the full copy and the named colors in the module. The callback also receives the colors by name.
- `s.background.fill` accepts a color. `text(s, uniqueName, string, box(left, top, width, height), face(pt, color, alignment))` adds an editable text box. Use `Title` as the name if there is a heading. The module sets the family. See `face` in the module for its defaults. `style(pt, color, options)` gives more control.
- `put(s, uniqueName, key, left, top, width)` creates an editable picture. For the key use a name from `frames`. The height is proportional to the crop. The optional final two arguments are `[x, y, width, height]` in original pixels and a description of what is visible. Name each picture distinctly. To rotate a picture or text box you can set its returned object's `rotation` in degrees. Keep all crops within the source and check what appears after export.
- Use only this slide and the supplied content. No edits to the other pages, notes, other files or shared helpers. Keep source paths relative to the supplied brief. `show` produces the PPTX in `out/deck.pptx`, preview in `preview/`, and the independent renders in `actual/views/`. Inspect these at full size. The output folder must be new.
