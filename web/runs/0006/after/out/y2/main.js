"use strict";

const studio = "Fenloop Marbled Papers";
const eventDate = "16 May 2027";
const projects = [
  { id: "pocket-ledger", name: "Pocket ledger", size: "120 × 170 mm", codes: ["P11", "P12", "P13"] },
  { id: "cloth-journal", name: "Cloth journal", size: "160 × 230 mm", codes: ["J21", "J22", "J23"] },
  { id: "atlas-case", name: "Atlas case", size: "210 × 290 mm", codes: ["A31", "A32", "A33"] }
];
const patterns = [
  { name: "Peacock", art: "peacock" },
  { name: "Stone", art: "stone" },
  { name: "French curl", art: "curl" }
];
const standingOrders = {
  Nell: [12, 4, 0],
  Ivo: [0, 10, 8],
  Rémy: [6, 0, 14]
};
const benches = ["Skylight", "Long Oak", "Window"];
const sessions = [
  { time: "09:20", tutors: ["Nell", "Ivo", "Rémy"] },
  { time: "11:40", tutors: ["Rémy", "Nell", "Ivo"] },
  { time: "14:10", tutors: ["Ivo", "Rémy", "Nell"] }
];

const byId = id => document.getElementById(id);
const options = byId("options");
const totalSheets = list => list.reduce((sum, item) => sum + item.count, 0);

function makePlan(project, session) {
  const stock = patterns.map((pattern, i) => ({ ...pattern, code: project.codes[i] }));
  const drops = benches.map((bench, index) => {
    const tutor = session.tutors[index];
    const items = stock
      .map((pattern, i) => ({ ...pattern, count: standingOrders[tutor][i] }))
      .filter(item => item.count > 0);
    return { bench, tutor, items, subtotal: totalSheets(items) };
  });
  const pulls = stock.map(pattern => ({
    ...pattern,
    count: totalSheets(drops.flatMap(drop => drop.items).filter(item => item.code === pattern.code))
  }));
  return { project, session, pulls, drops, total: totalSheets(pulls) };
}

function runnerCopy({ project, session, pulls, drops, total }) {
  const line = item => `${item.code}   ${item.name.padEnd(12)} ${String(item.count).padStart(2)} sheets`;
  return [
    studio,
    `Open studio   ${eventDate}`,
    `Session       ${session.time}`,
    `Project       ${project.name}`,
    `Cut size      ${project.size}`,
    "",
    "PULL LIST BY DRAWER",
    ...pulls.map(line),
    `Grand total   ${total} sheets`,
    "",
    "BENCH DROPS — Walking order from the stairs",
    ...drops.flatMap((drop, i) => [
      "",
      `${i + 1}. ${drop.bench} — Tutor ${drop.tutor}`,
      ...drop.items.map(item => `   ${line(item)}`),
      `   Bench subtotal   ${drop.subtotal} sheets`
    ]),
    ""
  ].join("\r\n");
}

function tally(count) {
  return `<span class="total"><strong>${count}</strong> sheets</span>`;
}

function showPlan(plan) {
  const { project, session, pulls, drops, total } = plan;
  byId("grand").innerHTML = `<strong>${total} sheets</strong> total`;
  byId("drawers").innerHTML = pulls.map(item => `
    <li class="paper ${item.art}">
      <div class="tag">
        <div>
          <div class="code">${item.code}</div>
          <h3>${item.name}</h3>
        </div>
        ${tally(item.count)}
      </div>
    </li>`).join("");
  byId("benches").innerHTML = drops.map((drop, i) => `
    <li class="bench">
      <span class="stop">${i + 1}</span>
      <div>
        <h3>${drop.bench}</h3>
        <p class="tutor"><span>Tutor</span> ${drop.tutor}</p>
      </div>
      <ul class="parcel" role="list">
        ${drop.items.map(item => `
          <li class="stock">
            <span class="swatch ${item.art}" aria-hidden="true"></span>
            <span class="code">${item.code}</span>
            <span>${item.name}</span>
            <span class="qty">${item.count}<span class="visually-hidden"> sheets</span></span>
          </li>`).join("")}
      </ul>
      ${tally(drop.subtotal)}
    </li>`).join("");

  byId("recap").innerHTML = `<strong>${project.name}</strong>${session.time} · ${project.size}`;
  const download = byId("download");
  download.download = `fenloop-2027-05-16-${session.time.replace(":", "")}-${project.id}.txt`;
  download.href = `data:text/plain;charset=utf-8,${encodeURIComponent(runnerCopy(plan))}`;
  byId("announcement").textContent = [
    `${project.name} at ${session.time}`,
    `${total} sheets from ${project.codes.join(", ")}`,
    ...drops.map(drop => `${drop.bench} with ${drop.tutor}`)
  ].join(". ");
}

function choice(group, value, name) {
  return `<label>
    <input type="radio" name="${group}" value="${value}">
    <span class="choice">${name}</span>
  </label>`;
}

byId("projects").innerHTML = projects.map(project => choice("project", project.id,
  `<span class="project-name">${project.name}<span class="cut">${project.size}</span></span>`
)).join("");
byId("sessions").innerHTML = sessions.map(session => choice("session", session.time, session.time)).join("");

// A history entry owns the two selections together. Each fresh entry starts at the first pair.
let selected = history.state;
function restoreSelection() {
  const project = projects.find(item => item.id === selected?.project) ?? projects[0];
  const session = sessions.find(item => item.time === selected?.session) ?? sessions[0];
  options.elements.project.value = project.id;
  options.elements.session.value = session.time;
  showPlan(makePlan(project, session));
}

options.addEventListener("change", () => {
  selected = { project: options.elements.project.value, session: options.elements.session.value };
  history.replaceState(selected, "");
  restoreSelection();
});

restoreSelection();
window.addEventListener("pageshow", () => {
  selected = history.state;
  restoreSelection();
  // The browser may restore form fields immediately after pageshow.
  setTimeout(() => {
    if (options.elements.project.value !== (selected?.project ?? projects[0].id) ||
        options.elements.session.value !== (selected?.session ?? sessions[0].time)) {
      restoreSelection();
    }
  }, 0);
});

// Original marbled papers. Drop displacement, combed fans and spiral rakes are
// computed once, so the miniature on each parcel comes from its actual sheet.
function makePaperArt() {
  let seed = 71239;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const { sin, cos, sqrt, abs, floor, PI } = Math;
  const width = 480, height = 160, scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const brush = canvas.getContext("2d", { willReadFrequently: true });
  if (!brush) return;
  brush.scale(scale, scale);

  // A drop spreads on the bath and pushes older ink out of its disk.
  function stoneBath() {
    const colors = ["#843c2c", "#c45232", "#ef9466", "#f6ddb5", "#63312a", "#d9904b", "#ac3a25"];
    const drops = [];
    function drop(x, y, radius, color) {
      const area = radius * radius;
      for (const older of drops) {
        const edge = older.edge;
        for (let i = 0; i < edge.length; i += 2) {
          const dx = edge[i] - x, dy = edge[i + 1] - y;
          const d = dx * dx + dy * dy + 0.0001;
          if (d >= area * 49) continue;
          const falloff = 1 - d / (49 * area);
          const push = sqrt(1 + area / d * falloff * falloff);
          edge[i] = x + dx * push;
          edge[i + 1] = y + dy * push;
        }
      }
      const n = 32 + Math.ceil(radius * 7);
      const edge = new Float32Array(2 * n);
      for (let i = 0; i < n; ++i) {
        const angle = i / n * PI * 2;
        edge[2 * i] = x + radius * cos(angle);
        edge[2 * i + 1] = y + radius * sin(angle);
      }
      drops.push({ edge, color });
    }
    for (const [count, size, palette] of [
      [70, 36, [4, 3, 3, 6, 1, 0]],
      [95, 20, [2, 1, 0, 3, 3, 5, 6]],
      [95, 13, [1, 2, 5, 3, 0, 1, 6]],
      [95, 7, [3, 2, 3, 6, 1, 5]]
    ]) {
      for (let i = 0; i < count; ++i) {
        const x = random() * (width + 34) - 17, y = random() * (height + 34) - 17;
        const radius = size * (.42 + .68 * random());
        if (random() < .38) drop(x, y, radius * .68, random() < .6 ? 3 : 4);
        drop(x, y, radius, palette[floor(random() * palette.length)]);
      }
    }
    brush.fillStyle = "#c25b40";
    brush.fillRect(0, 0, width, height);
    for (const { edge, color } of drops) {
      brush.beginPath();
      brush.moveTo(edge[0], edge[1]);
      for (let i = 2; i < edge.length; i += 2) brush.lineTo(edge[i], edge[i + 1]);
      brush.closePath();
      brush.fillStyle = colors[color];
      brush.fill();
    }
    return brush.getImageData(0, 0, canvas.width, canvas.height).data;
  }

  // Thin alternating seams of ink and exposed paper along each rake stroke.
  function pigments(names, widths) {
    const colors = names.split(" ").map(hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)));
    const table = [];
    widths.forEach((n, i) => {
      for (let j = 0; j < n; ++j) table.push(colors[i]);
    });
    return t => table[floor((t - floor(t)) * table.length)];
  }
  const blue = pigments(
    "102f38 eac788 055257 138783 9cc9aa 06494a f2deb6 bd8031 142b37 335d6a 0b313f fbeabe 046668 4daba0 023f45 d49c4b f6dc9c 1b4f58 082d38 3c8584 d9e1b0 287977 0d454b",
    [6, 2, 8, 5, 2, 4, 4, 2, 6, 5, 2, 2, 3, 4, 4, 2, 2, 3, 6, 4, 2, 6, 7]
  );
  function fan(x, y) {
    const pitch = 84, rise = 41;
    const row = floor((y + rise) / rise);
    for (let j = row; j >= row - 2; j--) {
      const t = x / pitch + j * .5;
      const d = 2 * abs(t - Math.round(t));
      const lip = rise * (j - sqrt(1 - d * d));
      if (y < lip) continue;
      const root = rise * (j + 1 - sqrt(d * (2 - d)));
      const v = (y - lip) / (root - lip);
      const rake = .19 * sin(9 * d + j) + .09 * sin(20 * d + 5 * v) + .035 * sin(32 * d);
      return blue(v + v * (1 - v) * rake);
    }
    return blue(0);
  }

  const violet = pigments(
    "2c253a e9c27b 5d324b 9d5062 f8e4c7 63547a 413756 241e39 a797ad 6a648b 332941 e7d9b6 b46b44 6e3352 e1a399 321c37 c5a6a6 736583 eed9b5 4f3b60",
    [6, 2, 5, 3, 5, 4, 7, 2, 3, 5, 4, 3, 2, 5, 2, 4, 2, 4, 2, 5]
  );
  const curls = [];
  for (let j = 0; j <= 2; ++j) {
    for (let i = -1; i < 7; ++i) {
      curls.push({
        x: 94 * (i + j * .5) + 3 + random() * 13,
        y: 79 * j - 5 + random() * 13,
        radius: 52 + random() * 15,
        turns: 8.5 + random() * 3
      });
    }
  }
  function curl(x, y) {
    for (const c of curls) {
      const dx = x - c.x, dy = y - c.y;
      const d = dx * dx + dy * dy;
      if (d >= c.radius * c.radius) continue;
      const f = 1 - sqrt(d) / c.radius;
      const angle = c.turns * f * sqrt(f);
      const u = cos(angle), v = sin(angle);
      x = c.x + u * dx - v * dy;
      y = c.y + v * dx + u * dy;
    }
    return violet((.22 * x + y + 9 * sin(x / 24 + y / 36) + 3.2 * sin(x / 10 - y / 13)) / 64);
  }

  const stone = stoneBath();
  const frame = brush.createImageData(canvas.width, canvas.height);
  function draw(tool, key) {
    const pixels = frame.data;
    let p = 0;
    for (let j = 0; j < canvas.height; ++j) {
      for (let i = 0; i < canvas.width; ++i) {
        const x = i / scale, y = j / scale;
        const u = x + 5 * sin(y / 29 + x / 39) + .55 * sin(y / 3 + x / 5) + .25 * random();
        const v = y + 3 * cos(x / 21 - y / 37) + .5 * cos(x / 2 + y / 4) + .25 * random();
        const noise = (random() + random() - 1) * 21 + 3 * sin(x / 4 + y / 5);
        const color = tool ? tool(u, v) : stone;
        const k = tool ? 0 : 4 * (Math.min(canvas.width - 1, floor(abs(u) * scale)) +
          Math.min(canvas.height - 1, floor(abs(v) * scale)) * canvas.width);
        pixels[p++] = color[k] + noise;
        pixels[p++] = color[k + 1] + noise;
        pixels[p++] = color[k + 2] + noise;
        pixels[p++] = 255;
      }
    }
    brush.putImageData(frame, 0, 0);
    document.documentElement.style.setProperty(`--${key}`, `url(${canvas.toDataURL("image/jpeg", .95)})`);
  }
  draw(fan, "peacock");
  draw(null, "stone");
  draw(curl, "curl");
}
makePaperArt();
