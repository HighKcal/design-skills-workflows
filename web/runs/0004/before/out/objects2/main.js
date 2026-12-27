"use strict";

const $ = selector => document.querySelector(selector);
const { photos: catalogue, source, license } = window.paperCuts;
const cover = catalogue.find(photo => photo.number === "91.1.755");
const photos = [cover, ...catalogue.filter(photo => photo !== cover)];
const filename = photo => photo.image.split("/").pop();
const labels = {
  "46.122.14": "Leaf spray",
  "91.1.755": "Six connected butterflies",
  "36.120.187": "Four clusters",
  "91.1.804": "Butterflies in relief",
  "91.1.752": "Palm branches",
  "46.122.18": "Dragonfly"
};
const collection = $("#collection");
const viewer = $("#viewer");
const lightbox = $("#lightbox");
const stage = $("#stage");
const picker = $("#picker");
const download = $("#download");
let current = photos[0];

const exercises = ["Warm-up", "Study"].map((name, index) => {
  const section = $("#exercise").content.firstElementChild.cloneNode(true);
  const find = selector => section.querySelector(selector);
  const heading = find("h3");
  heading.id = "exercise-" + index;
  section.setAttribute("aria-labelledby", heading.id);
  find(".serial").textContent = "0" + (index + 1);
  find(".exercise-name").textContent = name;
  const note = find("textarea");
  note.value = "";
  note.setAttribute("aria-label", name + " tracing note");
  note.addEventListener("input", checkDraft);
  const exercise = { name, photo: null, note, find };
  find(".assign").addEventListener("click", () => {
    if (ownerOf(current)) openPicker(exercise);
    else assignPhoto(exercise, current);
  });
  find(".change").setAttribute("aria-label", "Change " + name + " photo");
  find(".change").addEventListener("click", () => openPicker(exercise));
  find(".review").addEventListener("click", () => {
    displayPhoto(exercise.photo);
    stage.focus({ preventScroll: true });
    collection.scrollIntoView({ block: "start" });
  });
  $("#exercises").append(section);
  return exercise;
});

function ownerOf(photo) {
  return exercises.find(exercise => exercise.photo === photo);
}

const thumbnails = photos.map((photo, index) => {
  const button = document.createElement("button");
  button.className = "thumb";
  button.innerHTML = '<img alt=""><span class="thumb-id"></span><span hidden class="marker" aria-hidden="true"></span>';
  button.querySelector("img").src = photo.image;
  button.querySelector(".thumb-id").textContent = photo.number;
  button.title = labels[photo.number] + " · " + photo.number;
  button.addEventListener("click", () => displayPhoto(photo));
  button.addEventListener("keydown", event => {
    const offset = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const next = (index + offset + photos.length) % photos.length;
    displayPhoto(photos[next]);
    thumbnails[next].focus();
  });
  $("#strip").append(button);
  return button;
});

function displayPhoto(photo) {
  current = photo;
  $("#image").src = photo.image;
  $("#image").alt = photo.alt;
  $("#motif").textContent = labels[photo.number];
  $("#number").textContent = photo.number;
  $("#filename").textContent = filename(photo);
  $("#position").textContent = (photos.indexOf(photo) + 1) + " / " + photos.length;
  thumbnails.forEach((button, i) => button.setAttribute("aria-pressed", photos[i] === photo));
  updateAssignments();
  zoomTo(1);
}

function step(delta) {
  displayPhoto(photos[(photos.indexOf(current) + photos.length + delta) % photos.length]);
}

$("#prev").addEventListener("click", () => step(-1));
$("#next").addEventListener("click", () => step(1));
$("#info-button").addEventListener("click", () => {
  $("#title").textContent = current.title;
  $("#detail-id").textContent = current.number;
  $("#detail-file").textContent = filename(current);
  $("#date").textContent = current.date;
  $("#materials").textContent = current.medium;
  $("#record").href = "https://www.metmuseum.org/art/collection/search/" + filename(current).split(".")[0];
  $("#details").showModal();
});
$("#guide").addEventListener("click", () => $("#instructions").showModal());
document.querySelectorAll("dialog .close, .close-picker").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

// Store offsets in fractions of the unscaled photo so enlargement survives a resize.
let scale = 1;
let x = 0;
let y = 0;
const levels = [1, 2, 3, 4, 6, 8];

function paint() {
  const limit = (scale - 1) / 2;
  const clamp = value => Math.min(limit, Math.max(-limit, value));
  x = clamp(x);
  y = clamp(y);
  $("#image").style.transform = "translate(" + x * 100 + "%," + y * 100 + "%) scale(" + scale + ")";
}

function zoomTo(next, focusX = 0, focusY = 0) {
  const ratio = next / scale;
  x = focusX + (x - focusX) * ratio;
  y = focusY + (y - focusY) * ratio;
  scale = next;
  paint();
  stage.classList.toggle("zoomed", scale > 1);
  stage.setAttribute("aria-label", current.alt + (scale === 1 ? " Zoom into photo." : " Reset photo zoom."));
  const magnification = Math.round(scale * 10) / 10 + "×";
  $("#scale").textContent = magnification;
  $("#scale").setAttribute("aria-label", magnification + " zoom. Reset zoom");
  $("#decrease").disabled = scale === 1;
  $("#increase").disabled = scale === levels.at(-1);
}

function zoomStep(delta) {
  const next = delta > 0
    ? levels.find(level => level > scale)
    : levels.slice().reverse().find(level => level < scale);
  if (next) zoomTo(next);
}

$("#increase").addEventListener("click", () => zoomStep(1));
$("#decrease").addEventListener("click", () => zoomStep(-1));
$("#scale").addEventListener("click", () => zoomTo(1));
const pointers = new Map();
let gesture;
function beginGesture(moved) {
  const [first, second] = pointers.values();
  const box = stage.getBoundingClientRect();
  gesture = {
    moved, scale, x, y, box,
    startX: (first.clientX + (second || first).clientX) / 2,
    startY: (first.clientY + (second || first).clientY) / 2,
    distance: second ? Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY) : 0
  };
}

stage.addEventListener("pointerdown", event => {
  if (event.button !== 0 || pointers.size >= 2) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, event);
  beginGesture(pointers.size > 1);
});

stage.addEventListener("pointermove", event => {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, event);
  const [first, second] = pointers.values();
  const { startX, startY, box, distance } = gesture;
  const dx = (first.clientX + (second || first).clientX) / 2 - startX;
  const dy = (first.clientY + (second || first).clientY) / 2 - startY;
  if (Math.hypot(dx, dy) > 5) gesture.moved = true;
  if (!gesture.moved) return;

  if (second && distance > 0) {
    const separation = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
    const next = Math.min(levels.at(-1), Math.max(1, gesture.scale * separation / distance));
    const centerX = (startX - box.left) / box.width - .5;
    const centerY = (startY - box.top) / box.height - .5;
    // Keep the photo detail under the midpoint as the fingers spread and travel.
    scale = gesture.scale;
    x = gesture.x;
    y = gesture.y;
    zoomTo(next, centerX, centerY);
    x += dx / box.width;
    y += dy / box.height;
  } else if (scale > 1) {
    stage.classList.add("dragging");
    x = gesture.x + dx / box.width;
    y = gesture.y + dy / box.height;
  }
  paint();
});

stage.addEventListener("pointerup", event => {
  if (!pointers.has(event.pointerId) || gesture.moved) return;
  const { box } = gesture;
  zoomTo(scale === 1 ? 3 : 1,
    (event.clientX - box.left) / box.width - .5,
    (event.clientY - box.top) / box.height - .5);
});
stage.addEventListener("lostpointercapture", event => {
  if (!pointers.delete(event.pointerId)) return;
  if (pointers.size) beginGesture(true);
  else stage.classList.remove("dragging");
});
stage.addEventListener("click", event => {
  if (event.detail === 0) zoomTo(scale === 1 ? 3 : 1);
});
stage.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "Enter" || event.key === " ") zoomTo(scale === 1 ? 3 : 1);
  else if (event.key === "+" || event.key === "=") zoomStep(1);
  else if (event.key === "-") zoomStep(-1);
  else if (event.key === "0") zoomTo(1);
  else if (scale === 1 && event.key === "ArrowLeft") step(-1);
  else if (scale === 1 && event.key === "ArrowRight") step(1);
  else if (scale > 1 && event.key.startsWith("Arrow")) {
    if (event.key === "ArrowLeft") x += .2;
    if (event.key === "ArrowRight") x -= .2;
    if (event.key === "ArrowUp") y += .2;
    if (event.key === "ArrowDown") y -= .2;
    paint();
  } else return;
  event.preventDefault();
});

const expand = $("#enlarge");
function setExpandButton(open) {
  expand.title = open ? "Exit expanded view" : "Expand photo";
  expand.setAttribute("aria-label", expand.title);
  expand.querySelector("use").setAttribute("href", open ? "#shrink" : "#expand");
}
expand.addEventListener("click", () => {
  if (lightbox.open) {
    lightbox.close();
    return;
  }
  lightbox.append(viewer);
  setExpandButton(true);
  lightbox.showModal();
  stage.focus();
});
lightbox.addEventListener("close", () => {
  collection.append(viewer);
  setExpandButton(false);
  expand.focus({ preventScroll: true });
});

// Browsing never updates an exercise. Only an explicit choice changes its photo and note.
function updateAssignments() {
  const taken = ownerOf(current);
  for (const { name, photo, find } of exercises) {
    const button = find(".assign");
    button.hidden = Boolean(photo);
    find(".chosen").hidden = !photo;
    if (!photo) {
      find(".assign-text").textContent = taken ? "Choose another photo" : "Use this photo";
      find(".current-id").textContent = taken ? "" : current.number;
      button.setAttribute("aria-label", taken ? "Choose another photo for " + name
        : "Use this photo " + current.number + " for " + name);
      if (taken) button.setAttribute("aria-haspopup", "dialog");
      else button.removeAttribute("aria-haspopup");
    } else {
      find(".review img").src = photo.image;
      find(".review strong").textContent = photo.number;
      find(".review small").textContent = filename(photo);
      find(".review").setAttribute("aria-label", "View " + name + " photo " + photo.number + ", " + filename(photo));
    }
  }
  thumbnails.forEach((button, index) => {
    const photo = photos[index];
    const owner = ownerOf(photo);
    const mark = button.querySelector(".marker");
    mark.hidden = !owner;
    mark.textContent = owner ? exercises.indexOf(owner) + 1 : "";
    button.setAttribute("aria-label", "View " + labels[photo.number] + ", " + photo.number + (owner ? ", in " + owner.name : ""));
  });
}

function assignPhoto(exercise, photo) {
  if (!photo || ownerOf(photo)) return;
  const replaced = Boolean(exercise.photo);
  exercise.photo = photo;
  exercise.note.disabled = false;
  exercise.note.value = "";
  exercise.note.placeholder = "What should students trace?";
  if (current !== photo) displayPhoto(photo);
  else updateAssignments();
  checkDraft();
  $("#notice").textContent = photo.number + " assigned to " + exercise.name + (replaced ? ". Previous note cleared." : ".");
  exercise.note.focus();
}

let targetExercise;
let candidate;
function openPicker(exercise) {
  targetExercise = exercise;
  candidate = ownerOf(current) ? null : current;
  $("#pick-heading").textContent = exercise.name + " photo";
  const change = Boolean(exercise.photo);
  $("#pick-hint").textContent = change
    ? "Replacing this photo clears only the " + exercise.name + " tracing note."
    : "Choose a photo that isn’t already on the sheet.";
  $("#confirm").textContent = change ? "Replace photo" : "Use photo";
  const grid = $("#choices");
  grid.replaceChildren();

  function highlight() {
    $("#confirm").disabled = !candidate;
    [...grid.children].forEach((button, i) => {
      button.setAttribute("aria-pressed", photos[i] === candidate);
      if (!button.disabled) button.querySelector("span").textContent = photos[i] === candidate ? "Selected" : "";
    });
  }
  for (const photo of photos) {
    const button = document.createElement("button");
    button.className = "option";
    const image = new Image();
    image.src = photo.image;
    image.alt = labels[photo.number];
    const status = document.createElement("span");
    const owner = ownerOf(photo);
    if (owner) {
      status.textContent = owner === exercise ? "Current" : owner.name;
      button.disabled = true;
    }
    button.append(image, photo.number, status);
    button.addEventListener("click", () => {
      candidate = photo;
      highlight();
    });
    grid.append(button);
  }
  highlight();
  picker.showModal();
}

$("#confirm").addEventListener("click", () => {
  if (!candidate || ownerOf(candidate)) return;
  picker.close();
  assignPhoto(targetExercise, candidate);
});

function isReady(exercise) {
  return Boolean(exercise.photo && exercise.note.value.replace(/[\s\u200B-\u200D\u2060]/g, ""));
}

function checkDraft() {
  let count = 0;
  for (const exercise of exercises) {
    const complete = isReady(exercise);
    exercise.find(".done").hidden = !complete;
    if (complete) count++;
  }
  download.disabled = count !== 2 || exercises[0].photo === exercises[1].photo;
  const summary = count + " of 2 exercises ready";
  if ($("#readiness").textContent !== summary) $("#readiness").textContent = summary;
  return !download.disabled;
}

download.addEventListener("click", () => {
  if (!checkDraft()) return;
  const entries = exercises.map(({ name, photo, note }, index) => [
    (index + 1) + ". " + name,
    "Object number: " + photo.number,
    "JPEG: " + filename(photo),
    "Tracing note: " + note.value.trim()
  ].join("\n"));
  const content = ["Saturday paper cuts", ...entries, "Images: " + source + " · " + license].join("\n\n") + "\n";
  const file = new Blob([content], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "saturday-paper-cuts.txt";
  document.body.append(link);
  link.click();
  link.remove();
  $("#readiness").textContent = "Download started. Edit and download again anytime.";
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
});

displayPhoto(current);
checkDraft();
