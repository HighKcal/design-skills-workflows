(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const players = {
    salt: { name: "Salt Steps", cue: "two ferry bells" },
    glass: { name: "Glass Yard", cue: "a bottle rolling" }
  };
  const trayIds = ["H1", "H2", "H3", "H4"];
  const tickets = document.querySelectorAll(".ticket");
  const rows = document.querySelectorAll("tbody tr");
  const editor = $("#editor");
  const edit = $("#edit");
  const sheet = $("#sheet");
  const guide = $("dialog");
  const status = $('[role="status"]');

  // Only an explicit Apply replaces the working sheet. Radio values are the draft.
  let inUse = { player: "salt", last: 2 };

  function draft() {
    return {
      player: $('input[name="player"]:checked').value,
      last: Number($('input[name="last"]:checked').value)
    };
  }

  function booths({ player, last }) {
    const other = player === "salt" ? "glass" : "salt";
    return [player, other].map((id, i) => {
      const trays = i ? trayIds.slice(last) : trayIds.slice(0, last);
      return {
        ...players[id], id, letter: i ? "B" : "A",
        trays, count: trays.length * 6
      };
    });
  }

  function sheetText(pair) {
    const lines = [
      "Heel Tap — Headset return",
      "14 June · 17:30",
      "Total: " + (pair[0].count + pair[1].count) + " headsets",
      ""
    ];
    for (const booth of pair) {
      lines.push(
        "Booth " + booth.letter,
        "Player: " + booth.name,
        "Opening sound: " + booth.cue,
        "Trays: " + booth.trays.join(", "),
        booth.count + " headsets",
        ""
      );
    }
    lines.push($(".reminder").textContent, "");
    return lines.join("\r\n");
  }

  function paintSheet() {
    const pair = booths(inUse);
    pair.forEach((booth, i) => {
      const ticket = tickets[i];
      ticket.className = "ticket " + booth.id;
      ticket.querySelector(".scene use").setAttribute("href", "#" + booth.id + "-art");
      ticket.querySelector(".name").textContent = booth.name;
      ticket.querySelector(".sound").textContent = booth.cue;
      ticket.querySelector(".trays").replaceChildren(...booth.trays.map(id => {
        const tag = document.createElement("span");
        tag.textContent = id;
        return tag;
      }));
      ticket.querySelector(".count").textContent = booth.count;
    });
    sheet.href = "data:text/plain;charset=utf-8," + encodeURIComponent(sheetText(pair));
    paintColumn(pair, 1);
  }

  function paintColumn(pair, index) {
    pair.forEach((booth, i) => {
      const block = document.createElement("div");
      block.className = "assignment";
      const name = document.createElement("strong");
      name.textContent = booth.name;
      const trays = document.createElement("span");
      trays.className = "ids";
      trays.textContent = booth.trays.join(" ");
      const count = document.createElement("span");
      count.className = "amount";
      count.textContent = booth.count + " headsets";
      block.append(name, trays, count);
      rows[i].cells[index].replaceChildren(block);
    });
  }

  function describe(pair) {
    return pair.map(b => "Booth " + b.letter + ", " + b.name + ", " +
      b.trays.join(", ") + ", " + b.count + " headsets.").join(" ");
  }

  function showEditor(open) {
    $("main").classList.toggle("editing", open);
    $("h1").textContent = open ? "Edit assignments" : "Headset return";
    $("#board").hidden = open;
    edit.hidden = open;
    editor.hidden = !open;
    $("#current").hidden = !open;
    $(".decide").hidden = !open;
    window.scrollTo(0, 0);
    (open ? $('input[name="player"]:checked') : edit).focus({ preventScroll: true });
  }

  edit.addEventListener("click", () => {
    for (const input of editor.querySelectorAll("input")) {
      input.checked = input.value === String(inUse[input.name]);
    }
    paintColumn(booths(inUse), 2);
    status.textContent = "Editing assignments. Downloads still use the assignments in use.";
    showEditor(true);
  });

  editor.addEventListener("change", () => {
    const preview = booths(draft());
    paintColumn(preview, 2);
    status.textContent = "After applying. " + describe(preview);
  });

  $("#cancel").addEventListener("click", () => {
    showEditor(false);
    status.textContent = "Changes cancelled. " + describe(booths(inUse));
  });

  $("#apply").addEventListener("click", () => {
    inUse = draft();
    paintSheet();
    showEditor(false);
    status.textContent = "Assignments applied. " + describe(booths(inUse));
  });

  $("#instructions").addEventListener("click", () => guide.showModal());
  $("#close").addEventListener("click", () => guide.close());

  // Reveal the entire focused label, without scrolling under a pressed pointer.
  let navigatingByKey = false;
  document.addEventListener("keydown", event => {
    navigatingByKey = event.key === "Tab" || event.key.startsWith("Arrow") ||
      event.key === "Enter" || event.key === " ";
  });
  document.addEventListener("pointerdown", () => { navigatingByKey = false; });
  document.addEventListener("focusin", event => {
    if (!navigatingByKey) return;
    const control = event.target.closest("label, button, a");
    if (!control) return;
    const box = control.getBoundingClientRect();
    if (box.top < 8 || box.bottom > window.innerHeight - 8) {
      control.scrollIntoView({ block: "center" });
    }
  });

  paintSheet();
})();
