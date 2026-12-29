const studio = "Fenloop Marbled Papers";
const date = document.querySelector(".event time");
const projects = [
  { size: "120 × 170 mm", codes: ["P11", "P12", "P13"] },
  { size: "160 × 230 mm", codes: ["J21", "J22", "J23"] },
  { size: "210 × 290 mm", codes: ["A31", "A32", "A33"] },
];
const patterns = ["Peacock", "Stone", "French curl"];
const papers = ["peacock", "stone", "curl"];
const benches = ["Skylight", "Long Oak", "Window"];
const orders = {
  Nell: [12, 4, 0],
  Ivo: [0, 10, 8],
  Rémy: [6, 0, 14],
};
const roster = {
  "09:20": ["Nell", "Ivo", "Rémy"],
  "11:40": ["Rémy", "Nell", "Ivo"],
  "14:10": ["Ivo", "Rémy", "Nell"],
};
const project = document.querySelector("#project");
const session = document.querySelector(".times");
const statusLine = document.querySelector("#status");

function currentPlan() {
  const name = project.value;
  const { size, codes } = projects[project.selectedIndex];
  const time = session.querySelector(":checked").value;
  const pulls = patterns.map((pattern, i) => ({
    index: i, code: codes[i], pattern, count: 0,
  }));
  const drops = roster[time].map((tutor, i) => {
    const items = [];
    let subtotal = 0;
    orders[tutor].forEach((count, index) => {
      if (!count) return;
      pulls[index].count += count;
      items.push({ ...pulls[index], count });
      subtotal += count;
    });
    return { bench: benches[i], tutor, items, subtotal };
  });
  const total = pulls.reduce((sum, item) => sum + item.count, 0);
  return { name, size, time, pulls, drops, total };
}

function render() {
  const { name, size, time, pulls, drops, total } = currentPlan();
  document.querySelector("#cut-size").textContent = size;
  document.querySelector("#total").textContent = total + " sheets total";
  document.querySelector("#pulls").innerHTML = pulls.map(item => `
    <li class="pull">
      <div class="sample ${papers[item.index]}" aria-hidden="true"></div>
      <div class="caption">
        <div class="pattern">
          <span class="drawer">${item.code}</span>
          <h3>${item.pattern}</h3>
        </div>
        <span class="qty"><b>${item.count}</b> sheets</span>
      </div>
    </li>`).join("");
  document.querySelector("#drops").innerHTML = drops.map((drop, i) => `
    <li>
      <div class="bench-head">
        <div class="place">
          <span class="number" aria-hidden="true">${i + 1}</span>
          <h3>${drop.bench}</h3>
        </div>
        <span class="tutor">
          <svg aria-hidden="true"><use href="#person"/></svg>
          <span class="sr">Tutor</span>${drop.tutor}
        </span>
      </div>
      <ul class="orders">${drop.items.map(item => `
        <li class="line">
          <span class="item">
            <span class="chip ${papers[item.index]}" aria-hidden="true"></span>
            <span class="drawer">${item.code}</span>
            ${item.pattern}
          </span>
          <span class="qty">${item.count} sheets</span>
        </li>`).join("")}
      </ul>
      <div class="subtotal"><span>Subtotal</span><span class="qty">${drop.subtotal} sheets</span></div>
    </li>`).join("");
  statusLine.textContent = `${name}, ${size}, ${time}. ${total} sheets. ` +
    drops.map(drop => drop.bench + ", " + drop.tutor).join(". ");
}

function runnerText(plan) {
  const itemLine = item => `${item.code}  ${item.pattern}  —  ${item.count} sheets`;
  const lines = [
    studio,
    "Open studio · " + date.textContent,
    "Session: " + plan.time,
    "Project: " + plan.name,
    "Cut size: " + plan.size,
    "",
    "DRAWER PULLS",
    ...plan.pulls.map(itemLine),
    "Grand total: " + plan.total + " sheets",
    "",
    "BENCH DROPS · Walking order from the stairs",
  ];
  plan.drops.forEach((drop, i) => {
    lines.push(
      "",
      `${i + 1}. ${drop.bench} — Tutor: ${drop.tutor}`,
      ...drop.items.map(item => "   " + itemLine(item)),
      "   Subtotal: " + drop.subtotal + " sheets"
    );
  });
  return lines.join("\r\n") + "\r\n";
}

function download() {
  const plan = currentPlan();
  const filename = ["fenloop", date.dateTime, plan.time.replace(":", ""),
    plan.name.toLowerCase().replaceAll(" ", "-")].join("-") + ".txt";
  const link = document.createElement("a");
  const file = new Blob([runnerText(plan)], { type: "text/plain;charset=utf-8" });
  link.href = URL.createObjectURL(file);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  statusLine.textContent = "Download started for " + filename;
}

project.addEventListener("change", render);
session.addEventListener("change", render);
document.querySelector("#save").addEventListener("click", download);
render();

// Draw one reusable paper of each kind. Seeded marks keep each swatch identical
// between the drawer and every bench, including after a reload.
function marblePapers() {
  let state = 673;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const { sin, cos, floor, abs, sqrt } = Math;
  const grain = Float32Array.from({length: 65536}, () => random() - .5);
  function noise(x, y) {
    const i = floor(x), j = floor(y);
    let u = x - i, v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const left = i & 255, right = (i + 1) & 255;
    const row = (j & 255) * 256, next = ((j + 1) & 255) * 256;
    return (1 - v) * ((1 - u) * grain[row + left] + u * grain[row + right]) +
        v * ((1 - u) * grain[next + left] + u * grain[next + right]);
  }
  function pigments(colors) {
    return colors.split(" ").map(hex => parseInt(hex, 16));
  }
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 432;
  const ctx = canvas.getContext("2d", { alpha: false });
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  const data = pixels.data;
  function draw(name, colorAt) {
    let k = 0;
    for (let j = 0; j < canvas.height; j++) {
      for (let i = 0; i < canvas.width; i++) {
        const x = i / 2.3, y = j / 2.3;
        const px = x + noise(x / 34, y / 31) * 11 + noise(x / 8, y / 7) * 2.2
            + noise(x, y) * .42;
        const py = y + noise(y / 32, x / 26) * 10 + noise(y / 4, x / 5) * 1.5
            + noise(y + 11, x) * .52;
        const rgb = colorAt(px, py);
        const ink = 17 * noise(x / 13, y / 11) + 9 * noise(x * .79, y * .8)
            + 24 * (random() - .5) + (random() > .998 ? 60 : 0);
        data[k++] = (rgb >> 16) + ink;
        data[k++] = ((rgb >> 8) & 255) + ink;
        data[k++] = (rgb & 255) + ink;
        data[k++] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    document.documentElement.style.setProperty("--" + name, "url(" + canvas.toDataURL("image/jpeg", .96) + ")");
  }

  // Staggered comb passes form fine bands that open into fans.
  const fan = pigments("112f3f f7dd9c 20645e 0a3437 38897b 153349 f4db9b cf8435 145559 0c353d 2f7773 90b9a2 ece2bf 175665 0b3448 c58f3b 12444b");
  const bands = [.032,.056,.101,.118,.176,.207,.232,.265,.35,.486,.536,.56,.586,.644,.732,.751,1];
  function peak(x) { return 35 * (1 - sqrt(1 - .994 * x * x)); }
  draw("peacock", (x, y) => {
    const u = x + 5 * sin(y / 28) + 2 * sin(y / 11 + x / 90);
    let row = floor(y / 43);
    let dx = abs((u / 54 - row / 2) - Math.round(u / 54 - row / 2)) * 2;
    let top = row * 43 + peak(dx);
    if (y < top) {
      row--;
      dx = 1 - dx;
      top = row * 43 + peak(dx);
    }
    const bottom = (row + 1) * 43 + peak(1 - dx);
    let t = (y - top) / (bottom - top);
    const comb = sin(19 * dx + t * 3 + row) * .017 + .008 * sin(55 * dx + row);
    t += (comb + .04 * noise(x / 13, y / 22)) * (1 - dx);
    const eye = sqrt((dx * 2.22) ** 2 + ((t - .34) * 5.1) ** 2);
    if (eye < .32) return fan[14];
    if (eye < .45) return fan[15];
    if (eye < .53) return fan[1];
    if (eye < .88) return fan[3];
    if (eye < .99) return fan[10];
    if (t > .75) t = .999 - (t - .75) * 2.46;
    for (let i = 0; i < bands.length; i++) if (t < bands[i]) return fan[i];
    return fan[0];
  });

  // Each stone displaces the ink already floating in the bath. Undo later
  // drops first to find the pigment left at a point on the paper.
  const clay = pigments("ebdcb3 7c261c 193532 cd4930 e4874a a42e20 f1d393 c05436 b63621 552b23 f7eacf");
  const stones = [];
  const colors = [1, 3, 3, 4, 5, 5, 7, 8, 8, 9, 10];
  for (let i = 0; i < 230; i++) {
    const r = (i < 28 ? 32 : i < 80 ? 14 : 5) * (.45 + random());
    stones.push({
      x: random() * 490 - 39, y: random() * 252 - 32, radius2: r * r,
      center: colors[floor(random() * colors.length)], rim: random() < .4 ? 2 : 1,
      edge: .56 + .38 * random(), vein: random() > .45 ? 6 : 0,
    });
  }
  draw("stone", (x, y) => {
    x += 9 * noise(x / 16, y / 21) + 1.4 * noise(x / 3, y / 3);
    y += 9 * noise(y / 13, x / 21) + 1.2 * noise(y / 2, x / 4);
    for (let n = stones.length - 1; n >= 0; n--) {
      const s = stones[n], a = x - s.x, b = y - s.y;
      const k = (a * a + b * b) / s.radius2;
      if (k < 1) {
        if (k < s.edge) return clay[s.center];
        if (k < s.edge + .055) return clay[s.rim];
        if (k < .964) return clay[s.vein];
        return clay[2];
      }
      if (k < 100) {
        const t = sqrt(1 - 1 / k);
        x = s.x + a * t;
        y = s.y + b * t;
      }
    }
    return clay[0];
  });

  // Curl a combed bath around a series of slightly offset pin centres.
  const blue = pigments("2b4168 748da9 f3dfb9 142f52 c9814b f5e8cb 2d5282 6389ab e3ccb6 263e63 c06545 ecd7ae 1b304c e0a463 445f8a f6e9d7 233956 748aa1");
  const width = [.048,.113,.16,.195,.224,.269,.4,.438,.46,.57,.63,.675,.76,.78,.85,.89,.954,1];
  const pins = [];
  for (let j = -1; j <= 3; j++) {
    for (let i = -1; i <= 5; i++) {
      pins.push({
        x: 88 * i + (j % 2) * 43 + 14 + random() * 19,
        y: 76 * j + 10 + random() * 21,
        r: 46 + random() * 13, turn: 10 + random() * 3,
      });
    }
  }
  draw("curl", (x, y) => {
    for (const p of pins) {
      const a = x - p.x, b = y - p.y;
      const d2 = (a * a + b * b) / (p.r * p.r);
      if (d2 >= 1) continue;
      const angle = p.turn * (1 - sqrt(d2)) ** 1.52;
      const c = cos(angle), s = sin(angle);
      x = p.x + c * a - s * b;
      y = p.y + s * a + c * b;
    }
    const t = (y + 17 * noise(x / 26, y / 31) + 6 * sin(x / 13) +
         3 * sin(x / 4.5 + y / 11) + .7 * sin(x / 1.5)) / 39;
    for (let i = 0; i < width.length; i++) if (t - floor(t) < width[i]) return blue[i];
    return blue[0];
  });
}
marblePapers();
