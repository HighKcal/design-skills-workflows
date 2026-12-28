"use strict";

// Every position is read from the street, starting at the left end of the rail.
const designs = {
  "물수제비": [["청록", "왼쪽", 10], ["주홍", "오른쪽", 20], ["주홍", "왼쪽", 20], ["청록", "오른쪽", 10]],
  "물장구":   [["청록", "오른쪽", 10], ["주홍", "왼쪽", 20], ["주홍", "오른쪽", 20], ["청록", "왼쪽", 10]],
  "윤슬":     [["청록", "왼쪽", 20], ["주홍", "오른쪽", 10], ["주홍", "왼쪽", 10], ["청록", "오른쪽", 10]],
  "여울":     [["주홍", "오른쪽", 10], ["청록", "오른쪽", 20], ["청록", "왼쪽", 20], ["청록", "오른쪽", 20]]
};
const rails = { 50: 4, 70: 6, 90: 8 };
const fishLength = 8;
const byId = id => document.getElementById(id);
const colorClass = color => color === "청록" ? "teal" : "red";
const facing = dir => dir === "왼쪽" ? 1 : -1;
const icon = (id, cls = "") =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon ${cls}"><use href="#${id}"/></svg>`;

function placement(dir, x, y, width) {
  const k = width / 100;
  return `translate(${x} ${y}) scale(${k * facing(dir)} ${k})`;
}

function fish(color, dir, x, y, width) {
  return `<use class="${colorClass(color)}" href="#fish" transform="${placement(dir, x, y, width)}"/>`;
}

function key(color, dir = "왼쪽") {
  return `<span class="fish-key ${colorClass(color)}">
    <svg viewBox="-51 -30 102 60" aria-hidden="true">${fish(color, dir, 0, 0, 100)}</svg>${color}</span>`;
}

function miniature(positions) {
  const hanging = positions.map(([color, dir, length], i) => {
    const cx = i * 41 + 20;
    const height = 4 + length * 1.06;
    return `<path d="M${cx} 3V${height + 2}" stroke="#8d7957" stroke-width="1.55"/>
      ${fish(color, dir, cx, height + 8, 33)}`;
  });
  return `<svg class="swatch" viewBox="0 0 163 44" aria-hidden="true">
    <path d="M4 2H159" stroke="#b38a61" stroke-width="2.7" stroke-linecap="round"/>${hanging.join("")}</svg>`;
}

function option(group, value, label, description, selected, accessibleDescription) {
  const id = group + "-" + value;
  return `<label>
      <input type="radio" name="${group}" value="${value}" aria-label="${label}" aria-describedby="${id}" ${selected ? "checked" : ""}>
      <span class="choice">
        <span class="pair"><span class="check">${icon("tick")}</span>${label}</span>
        ${description}
      </span>
      <span class="sr" id="${id}">${accessibleDescription}</span>
    </label>`;
}

byId("designs").innerHTML = Object.entries(designs).map(([name, list]) =>
  option("design", name, name, miniature(list), name === "물수제비",
    list.map(([color, dir, length]) => `${color} 머리 ${dir} 끈 ${length}cm`).join(", "))
).join("");
byId("rods").innerHTML = Object.entries(rails).map(([cm, hooks]) =>
  option("rail", cm, cm + "cm", `<span class="rings">고리 ${hooks}개</span>`,
    cm === "70", `고리 ${hooks}개`)
).join("");

function selection() {
  const name = document.querySelector('input[name="design"]:checked').value;
  const cm = Number(document.querySelector('input[name="rail"]:checked').value);
  const hooks = rails[cm];
  const motif = designs[name];
  const positions = Array.from({ length: hooks }, (_, i) => motif[i % motif.length]);
  const count = v => positions.filter(p => p.includes(v)).length;
  const teal = count("청록"), red = count("주홍"), short = count(10), long = count(20);
  const fishText = `물고기(${fishLength}cm)  청록 ${teal}마리, 주홍 ${red}마리`;
  const cordText = `끈  10cm ${short}개, 20cm ${long}개`;
  return { name, cm, hooks, positions, teal, red, short, long, fishText, cordText };
}

// Keep the same window scale and the same 6 cm end margins for all rails.
function paint({ name, cm, hooks, positions }) {
  const unit = 9.3;
  const width = unit * cm;
  const start = (920 - width) / 2;
  const step = (width - 12 * unit) / (hooks - 1);
  const fishWidth = fishLength * unit;
  const bracket = x => `<g transform="translate(${x} 120)">
    <rect x="-8" y="-18" width="16" height="22" rx="7" fill="#755739"/>
    <circle cy="-11" r="3" fill="#ebbe70"/><path d="M-1.6-10 1.6-12" stroke="#806037"/>
    <rect x="-8" y="1" width="16" height="15" rx="3" fill="url(#brass)"/>
  </g>`;
  const rail = `
    ${bracket(start + 22)}${bracket(start + width - 22)}
    <rect x="${start}" y="118" width="${width}" height="19" rx="5" fill="url(#wood)" stroke="#825530" stroke-width="1.45"/>
    <path d="M${start + 5} 123q${width * .25}-2 ${width * .5} 1t${width * .48}-1" stroke="#fff2b4" stroke-width="1.6" fill="none" opacity=".5"/>
    <path d="M${start + 5} 132l${width - 10}-.5" stroke="#713416" stroke-width="1.8" opacity=".3"/>
    ${[start, start + width].map(x => `<rect x="${x - 6}" y="115" width="12" height="25" rx="4" fill="url(#brass)" stroke="#694529" stroke-width="1.5"/>`).join("")}`;
  const shadows = [`<rect x="${start}" y="118" width="${width}" height="19" rx="5"/>`];
  const units = positions.map(([color, dir, length], i) => {
    const x = start + 6 * unit + i * step;
    const y = 150 + length * unit;
    const center = y + fishWidth * .22;
    shadows.push(`<use href="#cut" transform="${placement(dir, x, center, fishWidth)}"/>`);
    return `<g transform="translate(${x} 0)">
      <path d="M-5 118C-11 156 11 156 5 118" fill="none" stroke="#78532c" stroke-width="5.4"/>
      <path d="M-5 118C-11 155 11 155 5 118" fill="none" stroke="#e5b66a" stroke-width="2.7"/>
      <rect x="-6.5" y="115.3" width="13" height="21" rx="4" fill="url(#brass)" stroke="#7c5530" stroke-width="1.4"/>
      <g class="swing">
        <path d="M0 147V${y + 5}" stroke="#785435" stroke-width="3.3"/>
        <path d="M0 147V${y + 3}" stroke="#efc980" stroke-width="1.35" stroke-dasharray="3 3"/>
        <path d="M-3 149h6m-5 3h5M-3 ${y - 2}h6m-5 3h5" stroke="#865f3a" stroke-width="2.6" stroke-linecap="round"/>
        ${fish(color, dir, 0, center, fishWidth)}
      </g>
    </g>`;
  });
  byId("shadows").innerHTML = shadows.join("");
  byId("hanging").innerHTML = rail + units.join("");
  byId("scene-title").textContent = `길에서 창을 바라본 ${name} 무늬, 봉 ${cm}cm, 고리 ${hooks}개`;
  const caption = byId("positions");
  caption.classList.toggle("six", hooks === 6);
  caption.classList.toggle("eight", hooks === 8);
  caption.style.setProperty("--n", hooks);
  caption.style.setProperty("--span", Math.min(100, step * hooks / 9.2) + "%");
  caption.innerHTML = positions.map(([color, dir, length], i) => {
    const arrow = icon("arrow", "dir" + (dir === "왼쪽" ? " left" : ""));
    return `<li><span class="sr">${i + 1}번, 머리 ${dir}, </span>
      <span class="color ${colorClass(color)}">${dir === "왼쪽" ? arrow + color : color + arrow}</span>
      <span class="length"><span class="sr">끈 </span>${length}cm</span></li>`;
  }).join("");
}

function materials({ name, cm, teal, red, short, long }) {
  byId("chosen").textContent = `${name} · ${cm}cm`;
  byId("materials").innerHTML = `
    <div class="material">
      <span class="material-name">물고기 <small>${fishLength}cm</small></span>
      <span class="qty">${key("청록")}<span><b>${teal}</b>마리</span></span>
      <span class="qty">${key("주홍")}<span><b>${red}</b>마리</span></span>
    </div>
    <div class="material">
      <span class="material-name">끈</span>
      <span class="qty"><span class="fish-key">${icon("cord", "twine")}10cm</span><span><b>${short}</b>개</span></span>
      <span class="qty"><span class="fish-key">${icon("cord", "twine")}20cm</span><span><b>${long}</b>개</span></span>
    </div>`;
}

function guide({ name, cm, hooks, positions, fishText, cordText }) {
  byId("guide-choice").textContent = `${name} · 봉 ${cm}cm · 고리 ${hooks}개`;
  byId("guide-steps").innerHTML = positions.map(([color, dir, length], i) =>
    `<tr><th scope="row">${i + 1}</th><td>${key(color, dir)}</td>
    <td>${icon("arrow", "dir" + (dir === "왼쪽" ? " left" : ""))}${dir}</td><td>${length}cm</td></tr>`
  ).join("");
  byId("guide-materials").innerHTML = fishText + "<br>" + cordText;
}

function memo({ name, cm, hooks, positions, fishText, cordText }) {
  return [
    "헤엄집 · 우산천 물고기 발 조립 메모",
    "",
    `무늬  ${name}`,
    "길에서 창을 바라본 모습이 기준입니다.",
    "",
    "[준비물]",
    `봉  ${cm}cm 1개 (고리 ${hooks}개)`,
    fishText,
    cordText,
    "",
    "[왼쪽부터 오른쪽 끝까지 다는 순서]",
    ...positions.map(([color, dir, length], i) =>
      `${i + 1}번  ${color} / 머리 ${dir} / 끈 ${length}cm`),
    "",
    "고리마다 끈을 하나씩 걸고, 양면 물고기를 뒤집어 머리 방향을 맞춘 뒤 한 마리씩 달아 주세요.",
    ""
  ].join("\r\n");
}

let receiptTimer;
function resetReceipt() {
  clearTimeout(receiptTimer);
  document.querySelectorAll(".save use").forEach(mark => mark.setAttribute("href", "#download"));
}

function saveMemo(event) {
  const current = selection();
  const data = new Blob(["\uFEFF", memo(current)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `헤엄집_${current.name}_${current.cm}cm_조립메모.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  resetReceipt();
  event.currentTarget.querySelector("use").setAttribute("href", "#tick");
  receiptTimer = setTimeout(resetReceipt, 1600);
  byId("changes").textContent = `${current.name} ${current.cm}cm 조립 메모 내려받기를 요청했어요.`;
}

function update() {
  resetReceipt();
  const current = selection();
  paint(current);
  materials(current);
  guide(current);
  byId("changes").textContent = `${current.name}, 봉 ${current.cm}cm, 고리 ${current.hooks}개. ${current.fishText}. ${current.cordText}.`;
}

document.querySelector(".options").addEventListener("change", update);
document.querySelectorAll(".save").forEach(button => button.addEventListener("click", saveMemo));
const dialog = byId("guide");
byId("show-guide").addEventListener("click", () => {
  dialog.showModal();
  dialog.querySelector(".instructions").scrollTop = 0;
});
byId("close-guide").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
window.addEventListener("pageshow", event => { if (event.persisted) update(); });
update();
