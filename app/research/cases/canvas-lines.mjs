/** Compare actual pixels of thin lines. This experiment does not grade visual quality. */
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { engines, mobile } from '../mobile.mjs';

const methods = ['css', 'direct', 'draw', 'high', 'stages', 'thick', 'shift'];
const sizes = [72, 84, 95, 124], height = 60;
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{margin:0}
canvas{display:block;background:white}
p{position:absolute;left:148px;width:196px;font:600 15px/59px "Noto Sans CJK KR",sans-serif;
  color:#173443;letter-spacing:-.25px;border-bottom:1px solid #dae4ea}
</style><body></body>`;

function draw({ width, height, methods, factor, phase }) {
  const w = width * devicePixelRatio, h = height * devicePixelRatio;
  function fresh(div) {
    const canvas = document.createElement('canvas');
    canvas.width = w * div;
    canvas.height = h * div;
    return canvas;
  }
  function paths(canvas, mult = 1, offset = 0) {
    const g = canvas.getContext('2d');
    g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    g.fillStyle = 'white';
    g.fillRect(0, 0, width, height);
    g.translate(0, phase + offset);
    for (const [top, weight] of [[5.125, 0.62], [34.125, 1], [36.625, 1]]) {
      g.beginPath();
      g.moveTo(1, top);
      g.lineTo(width - 1, top + (width - 2) / 8);
      g.lineWidth = weight * mult;
      g.stroke();
    }
  }
  const source = fresh(factor);
  paths(source);
  const notes = [];
  for (const method of methods) {
    const box = method === 'css' ? source : fresh(1);
    box.style.cssText = 'width:' + width + 'px;height:' + height + 'px';
    const g = box.getContext('2d');
    if (method === 'direct') paths(box);
    if (method === 'shift') paths(box, 1, 4);
    if (method === 'thick') paths(box, 3);
    if (method === 'high' || method === 'draw') {
      if (method === 'high') g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, w, h);
    }
    if (method === 'stages') {
      let from = source;
      for (let div = factor / 2; div >= 1; div /= 2) {
        const next = div === 1 ? box : fresh(div);
        next.getContext('2d').drawImage(from, 0, 0, w * div, h * div);
        from = next;
      }
    }
    document.body.append(box);
    const caption = document.createElement('p');
    const title = {
      css: 'CSS 크기로만 줄이기', direct: '견본 크기로 그리기',
      draw: '한 번에 줄이기', high: '한 번에 줄이기 · high',
      stages: '절반씩 줄이기', thick: '세 배 굵은 선', shift: '4px 아래로 이동',
    }[method];
    caption.textContent = title;
    caption.style.top = (methods.indexOf(method) * height) + 'px';
    document.body.append(caption);
    const { x, y, width: dx, height: dy } = box.getBoundingClientRect();
    notes.push({ x, y, dx, dy, raster: [box.width, box.height] });
  }
  return { notes, dpr: devicePixelRatio, scale: visualViewport.scale };
}

async function read({ data, height, width, dpr, methods, phase }) {
  const image = new Image();
  image.src = 'data:image/png;base64,' + data;
  await image.decode();
  const box = document.createElement('canvas');
  const w = width * dpr, h = height * dpr;
  box.width = w;
  box.height = h * methods.length;
  if (image.width !== 360 * dpr || image.height !== 420 * dpr) throw Error('Scale mismatch');
  const g = box.getContext('2d');
  g.drawImage(image, 0, 0);
  const result = [];
  for (const [i, method] of methods.entries()) {
    const pixels = g.getImageData(0, i * h, w, h).data;
    const density = [];
    let firstMiss = null;
    let missing = 0, shifted = 0, faint = 0, sum = 0, gap = 0, total = 0;
    for (let x = 3 * dpr; x < w - 3 * dpr; x++) {
      total++;
      const peak = [], pair = [];
      for (let y = 0; y < h; y++) {
        const place = 4 * (w * y + x);
        if (pixels[place + 3] !== 255) throw Error('Missing white background');
        const ink = 255 - pixels[place];
        (y < 27 * dpr ? peak : pair).push(ink);
      }
      const best = Math.max(...peak);
      if (!best) missing++;
      if (best < 16) faint++;
      const column = peak.reduce((a, b) => a + b, 0);
      if (column) {
        // Offset from the expected centre of the first stroke, in CSS pixels.
        const target = 5.125 + phase + ((x + .5) / dpr - 1) / 8;
        const center = peak.reduce((a, b, y) => a + (y + .5) * b, 0) / (column * dpr);
        if (Math.abs(target - center) > 1) shifted++;
      }
      density.push(column / (255 * dpr));
      sum += column;
      // The second strip has two strokes. A single wide dark band is a failure.
      const end = pair.findLastIndex(ink => ink >= 96);
      const start = pair.findIndex(ink => ink >= 96);
      const middle = pair.slice(start + 1, end);
      if (start >= 0 && middle.length && Math.min(...middle) < 64) {
        gap++;
      } else if (firstMiss === null) {
        firstMiss = { x, samples: start < 0 ? [] : pair.slice(start, end + 1) };
      }
    }
    result.push({ method, total, missing, shifted, faint, gap, firstMiss,
      lo: +Math.min(...density).toFixed(4), hi: +Math.max(...density).toFixed(4),
      ink: +(sum / (total * dpr * 255)).toFixed(4) });
  }
  return result;
}

export async function measure(browser, width, dpr, factor = 4, phase = 0) {
  assert.ok(sizes.includes(width) && [1, 2].includes(dpr) && [4, 8].includes(factor) &&
    [0, 0.3125].includes(phase));
  const { context, page, issues } = await mobile(browser, html,
    { width: 360, height: 420, deviceScaleFactor: dpr });
  try {
    const args = { width, height, methods, factor, phase };
    const scene = await page.evaluate(draw, args);
    assert.equal(scene.scale, 1);
    assert.equal(scene.dpr, dpr);
    assert.deepEqual(scene.notes, methods.map((method, i) => {
      const k = dpr * (method === 'css' ? factor : 1);
      return { x: 0, y: i * height, dx: width, dy: height, raster: [width * k, height * k] };
    }));
    const image = await page.screenshot({ scale: 'device' });
    const result = await page.evaluate(read, { ...args, data: image.toString('base64'), dpr });
    assert.deepEqual(issues, []);
    return { width, dpr, factor, phase, result, image };
  } finally {
    await context.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [name, engine] of Object.entries(engines)) {
    const browser = await engine.launch();
    try {
      for (const factor of [4, 8]) for (const dpr of [1, 2]) {
        for (const width of sizes) for (const phase of [0, 0.3125]) {
          const { result } = await measure(browser, width, dpr, factor, phase);
          console.log(JSON.stringify({ name, version: browser.version(), factor, dpr, width, phase, result }));
        }
      }
    } finally {
      await browser.close();
    }
  }
}
