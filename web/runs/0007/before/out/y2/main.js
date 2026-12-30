"use strict";

const players = {
  salt: { name: "Salt Steps", sound: "two ferry bells" },
  glass: { name: "Glass Yard", sound: "a bottle rolling" }
};
const trays = ["H1", "H2", "H3", "H4"];
const perTray = 6;
const reminder = document.getElementById("reminder").textContent;
const editor = document.getElementById("editor");
const sheet = document.getElementById("sheet");
const cancel = document.getElementById("cancel");
const apply = document.getElementById("apply");
const message = document.getElementById("message");
const guide = document.getElementById("instructions");
const opener = document.getElementById("open-guide");

// Only Apply replaces the assignments in use. Form selections are the draft.
let current = { player: "salt", last: 2 };

function booth(letter, player, ids) {
  return { letter, player, ...players[player], ids, count: ids.length * perTray };
}

function assignments({ player, last }) {
  const other = player === "salt" ? "glass" : "salt";
  return [
    booth("A", player, trays.slice(0, last)),
    booth("B", other, trays.slice(last))
  ];
}

function crewCopy(booths) {
  const lines = [
    "Heel Tap",
    "14 June · 17:30 return",
    trays.length * perTray + " headsets total"
  ];
  for (const b of booths) {
    lines.push(
      "",
      "Booth " + b.letter,
      "Player          " + b.name,
      "Opening sound   " + b.sound,
      "Trays           " + b.ids.join(", "),
      b.count + " headsets"
    );
  }
  lines.push("", reminder, "");
  return lines.join("\r\n");
}

function ticket(b) {
  const card = document.getElementById("ticket").content.firstElementChild.cloneNode(true);
  card.dataset.player = b.player;
  card.querySelector(".booth").textContent = "Booth " + b.letter;
  card.querySelector(".landscape use").setAttribute("href", "#" + b.player + "-print");
  card.querySelector(".player strong").textContent = b.name;
  card.querySelector(".cue").textContent = b.sound;
  card.querySelector(".count strong").textContent = b.count;
  const tags = card.querySelector(".tags");
  for (const id of b.ids) {
    const tag = document.createElement("span");
    tag.textContent = id;
    if (tags.childElementCount) tags.append(" ");
    tags.append(tag);
  }
  return card;
}

function publish() {
  const booths = assignments(current);
  document.getElementById("tickets").replaceChildren(...booths.map(ticket));
  sheet.href = "data:text/plain;charset=utf-8," + encodeURIComponent(crewCopy(booths));
}

function selection() {
  return { player: editor.elements.player.value, last: Number(editor.elements.last.value) };
}

function range(b) {
  return b.ids.length === 1 ? b.ids[0] : b.ids[0] + "–" + b.ids[b.ids.length - 1];
}

function preview() {
  const draft = selection();
  const pending = current.player !== draft.player || current.last !== draft.last;
  const [a, b] = assignments(draft);
  document.getElementById("other-player").textContent = b.name;
  document.getElementById("split-a").textContent = range(a);
  document.getElementById("split-b").textContent = range(b);
  document.getElementById("qty-a").textContent = a.count;
  document.getElementById("qty-b").textContent = b.count;
  editor.classList.toggle("pending", pending);
  apply.disabled = cancel.disabled = !pending;
  message.textContent = pending
    ? "Changes pending. Downloads still use the assignments above."
    : "The TXT covers both booths in use.";
}

function restoreForm() {
  editor.elements.player.value = current.player;
  editor.elements.last.value = String(current.last);
  preview();
}

function returnToBoard(result) {
  restoreForm();
  message.textContent = result;
  const heading = document.getElementById("title");
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// A native arrow-key selection can lose :focus-visible in WebKit.
document.addEventListener("keydown", event => {
  if (event.key === "Tab" || event.key.startsWith("Arrow")) editor.classList.add("keys");
}, true);
document.addEventListener("pointerdown", () => editor.classList.remove("keys"), true);

editor.addEventListener("focusin", ({ target }) => {
  if (!editor.classList.contains("keys")) return;
  // Allow native scrolling first. Keep the focus ring clear of both edges.
  requestAnimationFrame(() => {
    if (document.activeElement !== target || !editor.classList.contains("keys")) return;
    const box = target.getBoundingClientRect();
    const toolbar = document.querySelector(".masthead").getBoundingClientRect();
    const top = Math.max(0, toolbar.bottom) + 12;
    const bottom = window.innerHeight - 12;
    if (box.top < top) window.scrollBy(0, Math.floor(box.top - top));
    else if (box.bottom > bottom) window.scrollBy(0, Math.ceil(box.bottom - bottom));
  });
});

editor.addEventListener("change", preview);
editor.addEventListener("submit", event => {
  event.preventDefault();
  if (apply.disabled) return;
  current = selection();
  publish();
  returnToBoard("Applied. The TXT includes both updated booths.");
});
cancel.addEventListener("click", () => {
  returnToBoard("Changes cancelled. The assignments in use are unchanged.");
});

opener.addEventListener("click", () => {
  // Safari may leave focus behind when a button is clicked with a pointer.
  opener.focus({ preventScroll: true });
  guide.showModal();
  guide.scrollTop = 0;
});
document.getElementById("close-guide").addEventListener("click", () => guide.close());
document.getElementById("return").addEventListener("click", () => guide.close());
guide.addEventListener("close", () => opener.focus({ preventScroll: true }));

publish();
restoreForm();
