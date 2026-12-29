(() => {
  "use strict";

  const projects = {
    pocket: { size: "120 × 170 mm", drawers: ["P11", "P12", "P13"] },
    journal: { size: "160 × 230 mm", drawers: ["J21", "J22", "J23"] },
    atlas: { size: "210 × 290 mm", drawers: ["A31", "A32", "A33"] }
  };
  const patterns = ["Peacock", "Stone", "French curl"];
  const samples = ["peacock", "stone", "curl"];
  const benches = ["Skylight", "Long Oak", "Window"];
  const orders = { Nell: [12, 4, 0], Ivo: [0, 10, 8], Rémy: [6, 0, 14] };
  const walkingOrder = {
    "09:20": ["Nell", "Ivo", "Rémy"],
    "11:40": ["Rémy", "Nell", "Ivo"],
    "14:10": ["Ivo", "Rémy", "Nell"]
  };
  const element = id => document.getElementById(id);
  const project = element("project");
  const sheets = items => items.reduce((sum, item) => sum + item.count, 0);

  function plan() {
    const session = document.querySelector('[name="session"]:checked').value;
    const { size, drawers } = projects[project.value];
    const pulls = patterns.map((pattern, i) => ({
      pattern, drawer: drawers[i], sample: samples[i], count: 0
    }));
    const drops = walkingOrder[session].map((tutor, index) => {
      const items = [];
      orders[tutor].forEach((count, i) => {
        if (count) {
          pulls[i].count += count;
          items.push({ ...pulls[i], count });
        }
      });
      return { bench: benches[index], tutor, items, subtotal: sheets(items) };
    });
    return {
      title: project.selectedOptions[0].text, size, session,
      pulls, drops, total: sheets(pulls)
    };
  }

  function update() {
    const { title, size, session, pulls, drops, total } = plan();
    element("size").textContent = size;
    element("total").textContent = total;
    element("pulls").innerHTML = pulls.map(item => `
      <li class="stock">
        <div class="sample ${item.sample}" aria-hidden="true"></div>
        <span class="code">${item.drawer}</span>
        <div class="stock-info">
          <h3>${item.pattern}</h3>
          <span class="stock-count"><b>${item.count}</b> sheets</span>
        </div>
      </li>`).join("");
    element("drops").innerHTML = drops.map((drop, index) => `
      <li class="bench">
        <div class="bench-head">
          <h3 class="bench-name"><span class="step">${index + 1}</span>${drop.bench}</h3>
          <span class="tutor">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
              <circle cx="10" cy="6" r="3.4"/><path d="M3.7 17a6.3 5 0 0 1 12.6 0"/>
            </svg>
            <span class="sr-only">Tutor </span>${drop.tutor}
          </span>
        </div>
        <ul>${drop.items.map(item => `
          <li class="item">
            <span class="chip ${item.sample}" aria-hidden="true"></span>
            <span class="code">${item.drawer}</span>
            <span>${item.pattern}</span>
            <span class="amount">${item.count} sheets</span>
          </li>`).join("")}
        </ul>
        <div class="subtotal"><span>Subtotal</span><b>${drop.subtotal} sheets</b></div>
      </li>`).join("");
    element("status").textContent = `${title}, ${size}, ${session}. ${total} sheets. ` +
      drops.map(drop => `${drop.bench}: ${drop.tutor}, ${drop.subtotal} sheets.`).join(" ");
  }

  function download() {
    const { title, size, session, pulls, drops, total } = plan();
    const line = item => `${item.drawer}  ${item.pattern}  —  ${item.count} sheets`;
    const text = [
      "Fenloop Marbled Papers",
      "Open studio · 16 May 2027",
      "Session: " + session,
      "Project: " + title,
      "Cut size: " + size,
      "",
      "PULL LIST BY DRAWER",
      ...pulls.map(line),
      `Grand total: ${total} sheets`,
      "",
      "BENCH DROPS · Walking order from the stairs",
      ...drops.flatMap((drop, index) => [
        "",
        `${index + 1}. ${drop.bench} — Tutor: ${drop.tutor}`,
        ...drop.items.map(item => "   " + line(item)),
        `   Subtotal: ${drop.subtotal} sheets`
      ]),
      ""
    ].join("\r\n");
    const file = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `fenloop-2027-05-16-${session.replace(":", "")}-${title.toLowerCase().replace(" ", "-")}.txt`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  project.addEventListener("change", update);
  document.querySelector(".session").addEventListener("change", update);
  element("download").addEventListener("click", download);
  update();

  // Draw three small paper samples on an off-screen canvas. Their pigments
  // and paper grain are deterministic so that each drawer keeps its identity.
  let seed = 734;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const grid = Float32Array.from({ length: 65536 }, () => random() - .5);
  const g = (i, j) => grid[(i & 255) + ((j & 255) << 8)];
  const mix = (a, b, f) => a + (b - a) * f;
  const ease = f => f * f * (3 - 2 * f);
  const cycle = n => n - Math.floor(n);
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const dx = ease(x - i), dy = ease(y - j);
    return mix(mix(g(i, j), g(i + 1, j), dx), mix(g(i, j + 1), g(i + 1, j + 1), dx), dy);
  }

  // Drooping, staggered fans with a fine comb drawn through the bands.
  function peacock(x, y) {
    const w = 64, h = 44;
    x += 6 * Math.sin(y / 26) + 5 * noise(x / 22, y / 22);
    y += 4 * Math.sin(x / 29) + 1.1 * Math.sin(x / 4.5 + y / 32);
    let row = Math.floor(y / h);
    let dx = cycle(x / w + row * .5) - .5;
    let dy = y / h - row;
    if (dy < 1 - Math.sqrt(1 - 3.95 * dx * dx)) {
      dx = cycle(dx + 1) - .5;
      dy += 1;
      row--;
    }
    const fan = Math.hypot(dx * 1.92, (1 - dy) * .96);
    const barb = Math.sin(46 * dx + 6 * dy + 1.1 * Math.sin(x * .18));
    const r = cycle(fan + .039 * barb + .009 * Math.sin(95 * dx + 16 * dy) +
      .04 * noise(x / 9, y / 9) + .015 * Math.sin(y / 5));
    const ink = row % 2 ? 0x053d4c : 0x073947;
    if (r < .23) return ink;
    if (r < .28) return 0xd5a251;
    if (r < .325) return 0xf5e4be;
    if (r < .43) return 0x247477;
    if (r < .48) return 0x125365;
    if (r < .53) return 0x9fcebd;
    if (r < .56) return ink;
    if (r < .71) return 0x218a84;
    if (r < .745) return 0xf3e7c8;
    if (r < .78) return 0x175e5b;
    if (r < .82) return 0xd9a441;
    if (r < .86) return 0xefe5c4;
    if (r < .95) return ink;
    return 0x488f83;
  }

  // Irregular cells bounded by fine, nested veins of residual pigment.
  const clays = [
    0x8e3023, 0xbc4c2e, 0xc75831, 0xbe492e, 0x86332e,
    0x9a3722, 0xcd6b3c, 0xdb8f57, 0x8b3529, 0xa5432c,
    0xac4322, 0xb1412b, 0xd9956d, 0x73312b, 0xd28445, 0xb76041
  ];
  function stone(x, y) {
    x += 14 * noise(x / 29, y / 25) + 4 * noise(y / 6, x / 6);
    y += 12 * noise(y / 26, x / 26) + 4 * noise(x / 5, y / 6);
    x /= 24;
    y /= 21;
    const ix = Math.floor(x), iy = Math.floor(y);
    let closest = 9, second = 9, cell = 0;
    for (let i = ix - 1; i <= ix + 1; i++) {
      for (let j = iy - 1; j <= iy + 1; j++) {
        const sx = i + .5 + .92 * g(i, j) - x;
        const sy = j + .5 + .92 * g(i, j + 69) - y;
        const d = (sx * sx + sy * sy) * (1 + 1.35 * g(i + 39, j + 89));
        if (d < closest) {
          second = closest;
          closest = d;
          cell = (g(i + 67, j) + .5);
        } else if (d < second) second = d;
      }
    }
    const e = (Math.sqrt(second) - Math.sqrt(closest)) / (.65 + cell);
    if (e < .028) return 0x6e3428;
    if (e < .065) return 0xf3e4c9;
    if (e < .093) return 0xcb9060;
    if (e < .105) return 0xfbdfb0;
    if (e < .14) return 0x9e3925;
    if (e < .154 && cell > .35) return 0xfee1a9;
    const flecks = noise(x * 6, y * 5) + .33 * noise(y * 13, x * 11);
    if (flecks > .425) return 0xf0c390;
    if (flecks < -.43) return 0x692c23;
    return clays[Math.floor(cell * clays.length)];
  }

  // Curl a striped bath around a staggered grid of pin points.
  function curl(x, y) {
    const r = Math.floor(y / 69);
    for (let j = r - 1; j <= r + 1; j++) {
      const col = Math.round(x / 77 - j * .5);
      const cx = (col + j * .5) * 77 + 12 * g(col, j);
      const cy = (j + .5) * 69 + 14 * g(col + 5, j + 8);
      const dx = x - cx, dy = y - cy;
      const angle = (9.2 + 2.6 * g(j, col)) * Math.exp(-(dx * dx + dy * dy) / 605);
      x = cx + dx * Math.cos(angle) - dy * Math.sin(angle);
      y = cy + dx * Math.sin(angle) + dy * Math.cos(angle);
    }
    const stripe = cycle((y + 12 * Math.sin(x / 14 + y / 56) + 2.8 * Math.sin(x / 6) +
      7 * noise(x / 20, y / 17)) / 31);
    if (stripe < .15) return 0x142844;
    if (stripe < .225) return 0x7293b4;
    if (stripe < .297) return 0xf7ebc9;
    if (stripe < .44) return 0x345890;
    if (stripe < .54) return 0x1d3251;
    if (stripe < .625) return 0xd79c55;
    if (stripe < .685) return 0xede0bf;
    if (stripe < .80) return 0x4c6f9b;
    if (stripe < .93) return 0x1b304e;
    if (stripe < .97) return 0xe7d9b9;
    return 0x7b96ac;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 840;
  canvas.height = 300;
  const context = canvas.getContext("2d");
  function paint(name, pigment) {
    const picture = context.createImageData(canvas.width, canvas.height);
    const data = picture.data;
    let pixel = 0;
    for (let y = 0; y < 150; y += .5) {
      for (let x = 0; x < 420; x += .5) {
        const dx = 9 * noise(x / 41, y / 44) + 1.35 * noise(x / 5, y / 7);
        const dy = 10 * noise(x / 52, y / 38) + 1.25 * noise(y / 7, x / 6);
        const rgb = pigment(x + dx, y + dy);
        const grain = (random() - .5) * 27 + 18 * noise(x / 9, y / 10);
        data[pixel++] = (rgb >> 16) + grain;
        data[pixel++] = ((rgb >> 8) & 255) + grain;
        data[pixel++] = (rgb & 255) + grain;
        data[pixel++] = 255;
      }
    }
    context.putImageData(picture, 0, 0);
    document.documentElement.style.setProperty("--" + name, `url(${canvas.toDataURL("image/jpeg", .94)})`);
  }
  if (context) [peacock, stone, curl].forEach((paintSample, index) => paint(samples[index], paintSample));
})();
