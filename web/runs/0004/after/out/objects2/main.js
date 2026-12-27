(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const { source, license } = window.paperCuts;
  // The close-ups and the viewer share a center point on each 1200px original.
  const guides = {
    "46.122.14": { motif: "Leaf spray", detail: "Round and scalloped holes", x: 938, y: 555 },
    "91.1.755": { motif: "Six butterflies", detail: "Gold marks by a wing", x: 315, y: 430 },
    "36.120.187": { motif: "Four hearts", detail: "Heart-shaped opening", x: 844, y: 348 },
    "91.1.804": { motif: "Butterfly relief", detail: "Raised butterfly wings", x: 875, y: 518 },
    "91.1.752": { motif: "Palm branches", detail: "Gold pattern on the rim", x: 642, y: 150 },
    "46.122.18": { motif: "Dragonfly", detail: "Three tiny openings", x: 827, y: 600 }
  };
  const detailZoom = 4;
  const originalSize = 1200;
  const photos = window.paperCuts.photos.map(photo => ({ ...photo, ...guides[photo.number] }));
  const fileName = photo => photo.image.split("/").pop();
  const exercises = ["Warm-up", "Study"].map(name => ({ name, photo: null, note: "" }));
  const cards = new Map();
  const thumbs = new Map();
  const viewer = $("viewer");
  const stage = $("stage");
  const confirmDialog = $("confirm");
  const gallery = $("photos");
  let current = null;
  let target = null;
  let proceed = null;
  let activeDialog = null;
  let returnFocus = null;
  let downloaded = false;

  function picture(photo, decorative = false) {
    const img = new Image(originalSize, originalSize);
    img.alt = decorative ? "" : photo.alt;
    img.draggable = false;
    img.addEventListener("error", () => {
      const error = document.createElement("span");
      error.className = "image-error";
      error.textContent = "Couldn’t load " + fileName(photo);
      img.replaceWith(error);
    });
    img.src = photo.image;
    return img;
  }

  function setIdentity(element, photo) {
    element.querySelector(".square").replaceChildren(picture(photo));
    element.querySelector(".motif").textContent = photo.motif;
    element.querySelector(".number").textContent = photo.number;
  }

  for (const photo of photos) {
    const card = $("card").content.firstElementChild.cloneNode(true);
    setIdentity(card, photo);
    card.addEventListener("click", () => inspect(photo, null, card));
    gallery.append(card);
    cards.set(photo, card);

    const thumb = document.createElement("button");
    thumb.className = "square";
    thumb.title = photo.motif + " · " + photo.number;
    thumb.setAttribute("aria-label", "Show " + thumb.title);
    thumb.append(picture(photo, true));
    thumb.addEventListener("click", () => showPhoto(photo));
    $("thumbnails").append(thumb);
    thumbs.set(photo, thumb);
  }

  for (const [index, exercise] of exercises.entries()) {
    const section = $("exercise").content.firstElementChild.cloneNode(true);
    const find = name => section.querySelector("." + name);
    const note = section.querySelector("textarea");
    const heading = section.querySelector("h3");
    const label = section.querySelector("label");
    heading.id = "exercise-" + index;
    section.setAttribute("aria-labelledby", heading.id);
    find("ordinal").textContent = "0" + (index + 1);
    find("name").textContent = exercise.name;
    note.id = "note-" + index;
    label.htmlFor = note.id;
    note.setAttribute("aria-label", exercise.name + " tracing note");
    find("choose").setAttribute("aria-label", "Choose photo for " + exercise.name);
    find("change").setAttribute("aria-label", "Change " + exercise.name + " photo");
    find("remove").setAttribute("aria-label", "Remove " + exercise.name + " photo");

    Object.assign(exercise, {
      section, input: note, choice: find("choice"), review: find("review"), choose: find("choose")
    });
    exercise.choose.addEventListener("click", () => {
      inspect(photos.find(photo => !owner(photo)), exercise, exercise.choose);
    });
    find("change").addEventListener("click", event => inspect(exercise.photo, exercise, event.currentTarget));
    exercise.review.addEventListener("click", () => inspect(exercise.photo, null, exercise.review));
    find("remove").addEventListener("click", () => changePhoto(exercise, null));
    note.addEventListener("input", () => {
      exercise.note = note.value;
      downloaded = false;
      updateProgress();
    });
    $("exercises").append(section);
  }

  function owner(photo) {
    return exercises.find(exercise => exercise.photo === photo);
  }

  function complete(exercise) {
    return Boolean(exercise.photo && /[^\s\p{Cf}]/u.test(exercise.note));
  }

  function ready() {
    return exercises.every(complete) && exercises[0].photo !== exercises[1].photo;
  }

  function updateProgress() {
    const count = exercises.filter(complete).length;
    const canDownload = ready();
    const status = count + " of 2 ready";
    if ($("progress").textContent !== status) $("progress").textContent = status;
    $("progress").classList.toggle("ready", canDownload);
    for (const exercise of exercises) {
      exercise.section.classList.toggle("complete", complete(exercise));
    }
    $("download").disabled = !canDownload;
    const missing = exercises.find(exercise => exercise.photo && !complete(exercise));
    $("requirement").textContent = downloaded ? "Download requested. You can still edit your sheet."
      : canDownload ? "Both exercises are ready."
      : missing ? "Add a tracing note for " + missing.name + "."
      : count ? "Choose a different photo for " + exercises.find(exercise => !exercise.photo).name + "."
      : "Choose two different photos and add a note to each.";
  }

  function updateCards() {
    for (const [photo, card] of cards) {
      const used = owner(photo);
      card.classList.toggle("chosen", Boolean(used));
      card.querySelector(".assigned").textContent = used ? used.name : "";
      card.setAttribute("aria-label", "Inspect " + photo.motif + ", object " + photo.number
        + (used ? ", used for " + used.name : ""));
    }
  }

  function focusExercise(exercise) {
    const control = exercise.photo ? exercise.input : exercise.choose;
    control.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 57rem)").matches) {
      const fits = sheet.offsetHeight + document.querySelector(".masthead").offsetHeight + 30 <= innerHeight;
      (fits ? sheet : exercise.section).scrollIntoView({ block: "start" });
    } else {
      exercise.section.scrollIntoView({ block: "nearest" });
    }
  }

  function changePhoto(exercise, photo) {
    if (photo && owner(photo) && owner(photo) !== exercise) return;
    if (exercise.photo === photo) {
      dismiss();
      focusExercise(exercise);
      return;
    }
    const apply = () => {
      if (photo && owner(photo)) return;
      exercise.photo = photo;
      exercise.note = "";
      exercise.input.value = "";
      exercise.input.disabled = !photo;
      exercise.choice.classList.toggle("filled", Boolean(photo));
      if (photo) {
        setIdentity(exercise.review, photo);
        exercise.review.setAttribute("aria-label", "Inspect " + exercise.name + " photo, "
          + photo.motif + ", object " + photo.number);
      } else {
        exercise.review.querySelector(".square").replaceChildren();
        exercise.review.querySelector(".motif").textContent = "";
        exercise.review.querySelector(".number").textContent = "";
        exercise.review.removeAttribute("aria-label");
      }
      downloaded = false;
      updateProgress();
      updateCards();
      dismiss();
      focusExercise(exercise);
      $("activity").textContent = exercise.name + (photo ? " now uses " + photo.motif : " photo removed");
    };
    if (complete(exercise)) {
      $("confirm-title").textContent = (photo ? "Replace " : "Remove ") + exercise.photo.motif + "?";
      $("warning").textContent = (photo ? "Using " + photo.motif + " instead" : "Removing this photo")
        + " will clear your " + exercise.name + " tracing note. Your other exercise will stay as it is.";
      $("proceed").textContent = photo ? "Replace photo" : "Remove photo";
      proceed = apply;
      if (viewer.open) confirmDialog.showModal();
      else openDialog(confirmDialog, exercise.section.querySelector(".remove"));
    } else {
      apply();
    }
  }
  $("proceed").addEventListener("click", () => {
    confirmDialog.close();
    proceed?.();
    proceed = null;
  });

  // Only the open overlay enters browser history. Exercise data lives in memory.
  const visit = String(Date.now());
  let overlayInHistory = false;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  function openDialog(dialog, origin) {
    returnFocus = origin;
    activeDialog = dialog;
    dialog.showModal();
    dialog.scrollTop = 0;
    try {
      history.pushState({ visit, overlay: dialog.id }, "");
      overlayInHistory = true;
    } catch {
      overlayInHistory = false;
    }
  }

  function closeOverlay() {
    if (confirmDialog.open) confirmDialog.close();
    proceed = null;
    if (!activeDialog) return;
    activeDialog.close();
    activeDialog = null;
    if (returnFocus?.getClientRects().length) returnFocus.focus({ preventScroll: true });
  }

  function dismiss() {
    if (!activeDialog) return;
    closeOverlay();
    if (overlayInHistory && history.state?.visit === visit) history.back();
    overlayInHistory = false;
  }

  window.addEventListener("popstate", event => {
    const state = event.state;
    closeOverlay();
    overlayInHistory = state?.visit === visit;
    if (overlayInHistory && state.overlay !== confirmDialog.id) {
      activeDialog = $(state.overlay);
      activeDialog.showModal();
      if (activeDialog === viewer) showPhoto(current);
    }
  });

  for (const dialog of document.querySelectorAll("dialog")) {
    const cancel = () => {
      if (dialog === confirmDialog && activeDialog !== confirmDialog) {
        confirmDialog.close();
        proceed = null;
      } else dismiss();
    };
    dialog.querySelector(".close").addEventListener("click", cancel);
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      cancel();
    });
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) cancel();
    });
  }
  $("instructions").addEventListener("click", event => openDialog($("help"), event.currentTarget));

  function inspect(photo, exercise, origin) {
    target = exercise;
    openDialog(viewer, origin);
    showPhoto(photo);
  }

  function action(label, callback, secondary = false) {
    const button = document.createElement("button");
    button.className = secondary ? "secondary" : "primary";
    button.textContent = label;
    if (callback) button.addEventListener("click", callback);
    else button.disabled = true;
    $("actions").append(button);
  }

  function actionHint(text) {
    const hint = document.createElement("p");
    hint.textContent = text;
    $("actions").append(hint);
  }

  function renderActions(photo) {
    const used = owner(photo);
    $("actions").replaceChildren();
    if (used && target && target !== used) {
      action("Already in " + used.name, null);
      actionHint("Choose a different photo for " + target.name + ".");
    } else if (used && target) {
      actionHint("Current " + used.name + " photo. Select another thumbnail to change it.");
      action("Show another photo", () => stepPhoto(1));
    } else if (used) {
      actionHint("Already selected for " + used.name + ".");
      action("Edit " + used.name + " note", () => changePhoto(used, photo));
    } else {
      const choices = target ? [target] : exercises;
      const suggested = choices.find(exercise => !exercise.photo) || choices[0];
      for (const exercise of choices) {
        const label = exercise.photo ? "Replace " + exercise.name + " photo" : "Use for " + exercise.name;
        action(label, () => changePhoto(exercise, photo), suggested !== exercise);
      }
    }
  }

  function stepPhoto(direction) {
    showPhoto(photos[(photos.indexOf(current) + direction + photos.length) % photos.length]);
  }

  function showPhoto(photo) {
    const actionFocused = $("actions").contains(document.activeElement);
    current = photo;
    const image = picture(photo);
    stage.replaceChildren(image);
    const sample = picture(photo, true);
    sample.style.width = detailZoom * 100 + "%";
    sample.style.left = (50 - photo.x / originalSize * detailZoom * 100) + "%";
    sample.style.top = (50 - photo.y / originalSize * detailZoom * 100) + "%";
    $("detail").querySelector(".sample").replaceChildren(sample);
    $("detail-name").textContent = photo.detail;
    $("view-title").textContent = photo.motif;
    $("object-number").textContent = photo.number;
    $("catalogue-title").textContent = photo.title;
    $("date").textContent = "Japan, " + photo.date;
    $("medium").textContent = photo.medium;
    $("record").href = "https://www.metmuseum.org/art/collection/search/" + fileName(photo).slice(0, -4);
    $("filename").textContent = fileName(photo);
    for (const [candidate, thumb] of thumbs) {
      thumb.setAttribute("aria-pressed", String(candidate === photo));
    }
    renderActions(photo);
    setZoom(0);
    viewer.scrollTop = 0;
    if (actionFocused) stage.focus({ preventScroll: true });
  }
  $("detail").addEventListener("click", () => {
    setZoom(factors.indexOf(detailZoom), { x: current.x / originalSize, y: current.y / originalSize });
    stage.focus({ preventScroll: true });
    viewer.scrollTop = 0;
  });
  $("previous").addEventListener("click", () => stepPhoto(-1));
  $("next-photo").addEventListener("click", () => stepPhoto(1));

  const factors = [1, 1.5, 2, 3, 4, 6];
  let zoom = 0;
  let dimension = 0;
  let drag = null;
  let dragged = false;

  function setZoom(index, point) {
    if (!stage.offsetWidth) return;
    zoom = Math.max(0, Math.min(factors.length - 1, index));
    const x = point?.x ?? (stage.scrollLeft + stage.clientWidth / 2) / (dimension || stage.clientWidth);
    const y = point?.y ?? (stage.scrollTop + stage.clientHeight / 2) / (dimension || stage.clientHeight);
    dimension = Math.round(stage.offsetWidth * factors[zoom]);
    stage.style.setProperty("--dimension", zoom ? dimension + "px" : "100%");
    stage.classList.toggle("zoomed", zoom > 0);
    stage.scrollLeft = zoom ? x * dimension - stage.clientWidth / 2 : 0;
    stage.scrollTop = zoom ? y * dimension - stage.clientHeight / 2 : 0;
    $("zoom-level").textContent = factors[zoom] + "×";
    $("zoom-out").disabled = $("fit").disabled = !zoom;
    $("zoom-in").disabled = zoom === factors.length - 1;
  }

  new ResizeObserver(() => {
    if (viewer.open && Math.round(stage.offsetWidth * factors[zoom]) !== dimension) setZoom(zoom);
  }).observe(stage);
  $("zoom-in").addEventListener("click", () => setZoom(zoom + 1));
  $("zoom-out").addEventListener("click", () => setZoom(zoom - 1));
  $("fit").addEventListener("click", () => setZoom(0));
  stage.addEventListener("click", event => {
    if (dragged || event.target.tagName !== "IMG") return;
    const rect = event.target.getBoundingClientRect();
    setZoom(zoom === factors.length - 1 ? 0 : zoom + (zoom ? 1 : 2), {
      x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height
    });
  });

  // Touch devices use native two-axis scrolling. A mouse can also grab the print.
  stage.addEventListener("pointerdown", event => {
    dragged = false;
    if (!zoom || event.pointerType !== "mouse" || event.button !== 0 ||
        event.target.tagName !== "IMG") return;
    drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
  });
  stage.addEventListener("pointermove", event => {
    if (!drag || !event.buttons) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) > 3) {
      dragged = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("dragging");
    }
    if (dragged) {
      stage.scrollLeft = drag.left - dx;
      stage.scrollTop = drag.top - dy;
    }
  });
  const stopDrag = () => {
    drag = null;
    stage.classList.remove("dragging");
  };
  window.addEventListener("pointerup", stopDrag);
  window.addEventListener("pointercancel", stopDrag);
  viewer.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || confirmDialog.open) return;
    const { key } = event;
    if (key === "+" || key === "=") setZoom(zoom + 1);
    else if (key === "-") setZoom(zoom - 1);
    else if (key === "0") setZoom(0);
    else if (zoom && key.startsWith("Arrow")) {
      const distance = Math.round(stage.clientWidth / 5);
      stage.scrollBy({
        left: key === "ArrowRight" ? distance : key === "ArrowLeft" ? -distance : 0,
        top: key === "ArrowDown" ? distance : key === "ArrowUp" ? -distance : 0
      });
    } else if (key === "ArrowRight" || key === "ArrowLeft") {
      stepPhoto(key === "ArrowRight" ? 1 : -1);
    } else return;
    event.preventDefault();
  });

  // Read the latest pair each time, including revisions after a download.
  $("download").addEventListener("click", () => {
    if (!ready()) return;
    const sections = exercises.map(({ name, photo, note }) => [
      name, photo.title, "Object number: " + photo.number,
      "JPEG: " + fileName(photo), "Tracing note: " + note.trim()
    ].join("\n"));
    const text = [...sections, "Images: " + source + " (" + license + ")"].join("\n\n") + "\n";
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "saturday-paper-cuts.txt";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    downloaded = true;
    updateProgress();
    $("activity").textContent = "Lesson sheet download requested.";
  });

  const sheet = document.querySelector(".lesson");
  let nearSheet = false;
  function updateJump() {
    nearSheet = sheet.getBoundingClientRect().top < window.innerHeight * .55;
    const text = nearSheet ? "Gallery ↑" : "Sheet ↓";
    if ($("jump").textContent !== text) $("jump").textContent = text;
  }
  $("jump").addEventListener("click", () => {
    const destination = nearSheet ? $("gallery-title") : $("sheet-title");
    destination.focus({ preventScroll: true });
    (nearSheet ? $("gallery-title") : sheet).scrollIntoView({ block: "start" });
  });
  window.addEventListener("scroll", updateJump, { passive: true });
  window.addEventListener("resize", updateJump);
  updateJump();
  updateCards();
  updateProgress();
})();
