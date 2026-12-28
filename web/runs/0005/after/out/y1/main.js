"use strict";

const leaves = {
  F17: { readings: [29, 55, 74, 40, 24], knot: [33, 32] },
  F18: { readings: [23, 48, 74, 41, 28], knot: [67, 108] },
  F27: { readings: [77, 59, 26, 55, 73], knot: [33, 32] },
  F28: { readings: [71, 57, 26, 45, 76], knot: [67, 108] },
};
const WIDTH = 100;
const HEIGHT = 140;
const byId = id => document.getElementById(id);
const sampleFor = code => document.querySelector('input[value="' + code + '"]').parentElement;
const cap = word => word[0].toUpperCase() + word.slice(1);

// Interpolate the five measured x coordinates without overshooting a turn.
function bandCentre(readings, y) {
  const interval = HEIGHT / (readings.length - 1);
  const i = Math.min(Math.floor(y / interval), readings.length - 2);
  const t = y / interval - i;
  function tangent(j) {
    if (j === 0) return readings[1] - readings[0];
    if (j === readings.length - 1) return readings[j] - readings[j - 1];
    const before = readings[j] - readings[j - 1];
    const after = readings[j + 1] - readings[j];
    return before * after <= 0 ? 0 : 2 * before * after / (before + after);
  }
  return readings[i] + (readings[i + 1] - readings[i]) * t * t * (3 - 2 * t)
    + t * (1 - t) * ((1 - t) * tangent(i) - t * tangent(i + 1));
}

function smooth(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

// A repeatable fibre pattern keeps the tracing and both halves identical.
function fibreNoise(seed) {
  const grid = new Float32Array(256 * 256);
  for (let i = 0; i < grid.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    grid[i] = seed / 2147483648 - 1;
  }
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const a = smooth(x - i), b = smooth(y - j);
    const col = i & 255, next = (i + 1) & 255;
    const row = (j & 255) << 8, below = ((j + 1) & 255) << 8;
    return (1 - b) * ((1 - a) * grid[row + col] + a * grid[row + next])
      + b * ((1 - a) * grid[below + col] + a * grid[below + next]);
  };
}

function trace(canvas, { readings, knot }, seed) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const { width, height } = canvas;
  const pixels = ctx.createImageData(width, height);
  const noise = fibreNoise(seed);
  const [kx, ky] = knot;
  let p = 0;
  for (let j = 0; j < height; j++) {
    const y = (j + 0.5) * HEIGHT / height;
    const centre = bandCentre(readings, y);
    const dy = y - ky;
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) * WIDTH / width;
      const dx = x - kx;
      const offset = x - centre;
      const dist = Math.abs(offset);
      // Bend the finer grain around the sweep of the band and the pin knot.
      const spread = 1 - Math.sign(offset) * (centre - 50) * .019 * smooth(dist / 42);
      const knotPull = Math.exp(-.017 * dx * dx - .004 * dy * dy);
      const across = offset / spread - .82 * dx * knotPull;
      const fibre = across + 2.2 * noise(across * .067, y * .018)
        + .36 * noise(across * .29 + 75, y * .052) + .06 * noise(across, y * .23);
      const rings = fibre * .325 + .47 * noise(fibre * .23, y * .008 + 80);
      const phase = rings - Math.floor(rings);
      const darkEdge = (1 - smooth(phase * 5)) * (.64 + .36 * noise(fibre * .12, y * .041));
      const pores = Math.max(0, noise(fibre * 3.6, y * .7) - .34);
      const figure = 15 * noise(fibre * .095, y * .008 + 30)
        + 10 * noise(fibre * .56, y * .016) + 9 * noise(fibre * 2.5, y * .098)
        + 7 * noise(i, j) - 38 * darkEdge - 42 * pores + 11 * (phase - .5);
      // A 10 mm band. Fibre colour varies without moving its measured centre.
      const band = 1 - smooth((dist - 4.05 + .3 * noise(offset, y * .25)) / 1.9);
      const wash = Math.exp(-dist * dist / 130);
      const depth = 76 * band + 24 * wash + 12 * noise(fibre * .9, y * .04) * band;
      let red = 229 + figure - depth;
      let green = 185 + figure - depth * 1.07;
      let blue = 125 + figure * .89 - depth * .87;
      // Small irregular rings narrow into the heart of the pin knot.
      if (Math.abs(dx) < 10 && Math.abs(dy) < 17) {
        const radius = Math.sqrt(dx * dx + .74 * dy * dy) + .24 * noise(dx, dy);
        const eye = Math.exp(-.043 * dx * dx - .014 * dy * dy);
        const surround = eye * (69 + 24 * Math.sin(5 * radius));
        const heart = 1 - smooth((radius - 2.2) / .85);
        red = (red - surround) * (1 - heart) + (55 + figure * .45) * heart;
        green = (green - surround * 1.21) * (1 - heart) + (27 + figure * .28) * heart;
        blue = (blue - surround) * (1 - heart) + (12 + figure * .18) * heart;
      }
      pixels.data[p++] = red;
      pixels.data[p++] = green;
      pixels.data[p++] = blue;
      pixels.data[p++] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
}

// Distances to the seam are measured on leaf 1, before placing either half.
function currentPlan() {
  const code = document.querySelector('input[name="sleeve"]:checked').value;
  const edge = document.querySelector('input[name="edge"]:checked').value;
  const { readings, knot } = leaves[code];
  const distance = x => edge === "left" ? x : WIDTH - x;
  return {
    code, edge,
    first: edge === "left" ? "right" : "left",
    second: edge,
    down: knot[1],
    knots: 2 * distance(knot[0]),
    bands: 2 * distance(readings[2]),
  };
}

// Mark a different edge of the same unflipped tracing in each selector.
function drawEdges({ readings, knot }) {
  const x = mm => 3.5 + 13 * mm / WIDTH;
  const y = mm => 2 + 18 * mm / HEIGHT;
  const path = Array.from({ length: 21 }, (_, i) => {
    const row = HEIGHT * i / 20;
    return (i ? "L" : "M") + x(bandCentre(readings, row)) + " " + y(row);
  }).join(" ");
  document.querySelectorAll(".mini-band").forEach(band => band.setAttribute("d", path));
  document.querySelectorAll(".mini-knot").forEach(dot => {
    dot.setAttribute("cx", x(knot[0]));
    dot.setAttribute("cy", y(knot[1]));
  });
}

function drawMatch({ code, edge, first, second }) {
  const match = byId("match");
  const ctx = match.getContext("2d", { alpha: false });
  const source = sampleFor(code).querySelector("canvas");
  const reflectedX = second === "left" ? 0 : source.width;
  ctx.drawImage(source, source.width - reflectedX, 0);
  ctx.save();
  ctx.translate(reflectedX + source.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0);
  ctx.restore();
  document.querySelector(".placement." + first).innerHTML = "Leaf 1<span>Face up</span>";
  document.querySelector(".placement." + second).innerHTML = "Leaf 2<span>Mirrored</span>";
  match.setAttribute("aria-label", `Sleeve ${code}. Leaf 1 face up on the ${first}, ${edge} edge at the seam. Leaf 2 mirrored on the ${second}. Hinge at top, catch at bottom.`);
}

function drawChecks({ down, knots, bands }) {
  const k = WIDTH - knots / 2;
  const b = WIDTH - bands / 2;
  const mid = HEIGHT / 2;
  // The vertical check can cross the horizontal band check on a low knot.
  const crossing = down > mid && k > b ? `V${mid - 2}M${k} ${mid + 2}` : "";
  byId("lines").setAttribute("d", [
    `M${k - 4} 0h8 M${k} 0${crossing}V${down - 3.8}`,
    `M${k + 3.8} ${down}h${knots - 7.6}`,
    `M${b} ${mid - 4}v8m0-4h${bands}m0-4v8`,
  ].join(" "));
  for (const [id, x] of [["knot-a", k], ["knot-b", k + knots]]) {
    byId(id).setAttribute("cx", x);
    byId(id).setAttribute("cy", down);
  }
  function mark(id, x, y, value) {
    const tag = byId(id);
    tag.style.left = 100 * x / (2 * WIDTH) + "%";
    tag.style.top = 100 * y / HEIGHT + "%";
    tag.textContent = value + " mm";
  }
  mark("height-mark", k, down / 2, down);
  mark("knot-mark", WIDTH, down, knots);
  mark("band-mark", WIDTH, mid, bands);
  byId("height").textContent = down;
  byId("knots").textContent = knots;
  byId("bands").textContent = bands;
}

function pressNote({ code, first, second, edge, down, knots, bands }) {
  const reading = value => String(value).padStart(3, " ") + " mm";
  return [
    "HUSHWELL CASES | PRESS NOTE | ONE LID",
    "Sleeve " + code + " | Olive ash | Two consecutive 100 x 140 mm leaves",
    "Finished width 200 mm | Finished height 140 mm",
    "",
    "LAYOUT AS VIEWED FROM ABOVE",
    "Hinge at the top. Catch at the bottom.",
    `Leaf 1 on the ${first.toUpperCase()}, face up as traced.`,
    `Join the ${edge.toUpperCase()} long edge of leaf 1 at the centre seam.`,
    `Lay leaf 2 on the ${second.toUpperCase()} as a left-to-right reflection of leaf 1`,
    "across that seam. Keep both hinge ends at the top.",
    "Butt the leaves together with no gap and no trimming.",
    "",
    "RULER CHECKS",
    `Hinge down to both knot centres     ${reading(down)}`,
    `Distance between knot centres       ${reading(knots)}`,
    `Distance between band centres       ${reading(bands)}`,
    "Measure the band centres at half-height, 70 mm below the hinge.",
    "",
  ].join("\r\n");
}

function update() {
  const plan = currentPlan();
  drawEdges(leaves[plan.code]);
  drawMatch(plan);
  drawChecks(plan);
  const { code, edge, first, down, knots, bands } = plan;
  byId("summary").textContent = `${code} · ${cap(edge)} edge · Leaf 1 on ${first}`;
  byId("plan").textContent = `${byId("match").getAttribute("aria-label")} Knot centres ${down} mm down and ${knots} mm apart. Band centres ${bands} mm apart at half-height.`;
  byId("guides").hidden = !byId("toggle").checked;
}

function downloadNote() {
  const plan = currentPlan();
  const file = new Blob([pressNote(plan)], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.download = `Hushwell-${plan.code}-${plan.edge}-edge.txt`;
  link.href = URL.createObjectURL(file);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  byId("summary").textContent = `${plan.code} · ${cap(plan.edge)} edge · Download started`;
  byId("plan").textContent = byId("summary").textContent;
}

for (const [code, leaf] of Object.entries(leaves)) {
  const label = sampleFor(code);
  const description = document.createElement("span");
  description.hidden = true;
  description.id = "tracing-" + code;
  description.textContent = `Band sweeps ${leaf.readings[2] > 50 ? "right" : "left"}. Pin knot ${leaf.knot[0]} mm from left, ${leaf.knot[1]} mm from hinge.`;
  label.after(description);
  trace(label.querySelector("canvas"), leaf, Number(code.slice(1)));
}
document.querySelectorAll('input[type="radio"]').forEach(input => input.addEventListener("change", update));
byId("toggle").addEventListener("change", () => {
  byId("guides").hidden = !byId("toggle").checked;
});
byId("download").addEventListener("click", downloadNote);
update();
