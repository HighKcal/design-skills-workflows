"use strict";

const get = selector => document.querySelector(selector);
const players = {
  salt: { name: "Salt Steps", sound: "two ferry bells" },
  yard: { name: "Glass Yard", sound: "a bottle rolling" }
};
const trays = ["H1", "H2", "H3", "H4"];
const traySize = 6;
const sheet = get("#sheet");
const editor = get(".editor");
const guide = get("#instructions");
const reloadNote = get(".local").textContent;

// The radios hold the draft. Only applying replaces the crew's assignment.
let current = { player: "salt", last: 2 };

function readDraft() {
  return {
    player: get('[name="player"]:checked').value,
    last: Number(get('[name="last"]:checked').value)
  };
}

function setDraft(assignment) {
  get('[name="player"][value="' + assignment.player + '"]').checked = true;
  get('[name="last"][value="' + assignment.last + '"]').checked = true;
}

function split({ player, last }) {
  function booth(letter, id, ids) {
    return { letter, id, ...players[id], ids, count: traySize * ids.length };
  }
  return [
    booth("A", player, trays.slice(0, last)),
    booth("B", player === "salt" ? "yard" : "salt", trays.slice(last))
  ];
}

function crewSheet(booths) {
  const lines = [
    "Heel Tap",
    "14 June  /  17:30 return",
    "Total headsets  " + trays.length * traySize
  ];
  for (const booth of booths) {
    lines.push("", "Booth " + booth.letter,
      "Player         " + booth.name,
      "Opening sound  " + booth.sound,
      "Trays          " + booth.ids.join(", "),
      "Headsets       " + booth.count);
  }
  lines.push("", get("#reminder").textContent, "");
  return lines.join("\r\n");
}

function renderCurrent() {
  const booths = split(current);
  for (const booth of booths) {
    const ticket = get("#booth-" + booth.letter.toLowerCase());
    ticket.querySelector(".print use").setAttribute("href", "#" + booth.id + "-print");
    ticket.querySelector(".player").textContent = booth.name;
    ticket.querySelector(".opening").textContent = booth.sound;
    ticket.querySelector(".trays").replaceChildren(...booth.ids.map(id => {
      const tag = document.createElement("span");
      tag.textContent = id;
      return tag;
    }));
    ticket.querySelector(".count b").textContent = booth.count;
  }
  sheet.href = "data:text/plain;charset=utf-8," + encodeURIComponent(crewSheet(booths));
  sheet.download = "heel-tap-14-june-1730-" + current.player + "-H" + current.last + ".txt";
}

function fillCell(cell, booth, baseline) {
  const changedPlayer = baseline && baseline.id !== booth.id;
  const changedTrays = baseline && baseline.count !== booth.count;
  const name = document.createElement("strong");
  name.textContent = booth.name;
  if (changedPlayer) name.className = "changed";
  const summary = document.createElement("div");
  summary.className = "summary";
  summary.innerHTML = '<span class="ids"></span><span class="load">' +
    '<svg class="icon" aria-hidden="true"><use href="#headset"/></svg>' +
    '<span class="number"></span><span class="sr">headsets</span></span>';
  summary.querySelector(".ids").textContent = booth.ids.join(" ");
  summary.querySelector(".number").textContent = booth.count;
  if (changedTrays) summary.classList.add("changed");
  cell.replaceChildren(name, summary);
}

function refresh(message = "No pending changes") {
  const draft = readDraft();
  const pending = current.player !== draft.player || current.last !== draft.last;
  const before = split(current);
  const after = split(draft);
  const rows = get("tbody").rows;
  for (const [index, booth] of after.entries()) {
    fillCell(rows[index].cells[1], before[index]);
    fillCell(rows[index].cells[2], booth, before[index]);
  }
  editor.classList.toggle("pending", pending);
  get("#cancel").setAttribute("aria-disabled", String(!pending));
  get("#apply").setAttribute("aria-disabled", String(!pending));
  get(".notice use").setAttribute("href", pending ? "#pending" : "#check");
  get("#message").textContent = pending ? "Unapplied changes" : message;
  get(".local").textContent = pending ? "The TXT only includes applied changes." : reloadNote;
  get("#spoken").textContent = pending ? ". If applied, " + after.map(booth =>
    "Booth " + booth.letter + ", " + booth.name + ", " + booth.ids.join(", ") +
    ", " + booth.count + " headsets.").join(" ") : "";
}

editor.addEventListener("change", () => refresh());
get("#cancel").addEventListener("click", () => {
  if (!editor.classList.contains("pending")) return;
  setDraft(current);
  refresh("Changes canceled");
});
get("#apply").addEventListener("click", () => {
  if (!editor.classList.contains("pending")) return;
  current = readDraft();
  renderCurrent();
  refresh("Crew sheet updated");
});

get("#guide").addEventListener("click", () => guide.showModal());
get("#dismiss").addEventListener("click", () => guide.close());
get("#back").addEventListener("click", () => guide.close());

// Keep the whole focus ring in view on short screens, without moving a
// pressed target when a pointer gives it focus before the click.
let navigating = false;
document.addEventListener("keydown", event => {
  navigating = event.key === "Tab" || event.key.startsWith("Arrow");
});
document.addEventListener("pointerdown", () => { navigating = false; }, true);
document.addEventListener("focusin", event => {
  if (!navigating) return;
  const rect = event.target.getBoundingClientRect();
  if (rect.top < 8 || rect.bottom > innerHeight - 8) {
    event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
});

setDraft(current);
renderCurrent();
refresh();
