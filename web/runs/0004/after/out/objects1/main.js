(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
  const { photos, source, license } = window.paperCuts;

  // These are short visual descriptions for class use. Catalogue titles stay intact.
  // Each point is a fraction of the full, uncropped image.
  const motifs = {
    '46.122.14': {
      name: 'Leaf spray',
      point: [.75, .6],
      detailZoom: 2,
      clue: 'Follow the narrow strips between the leaf openings. Above them, three scalloped shapes sit beside two round ones.'
    },
    '91.1.755': {
      name: 'Six butterflies',
      point: [.494, .206],
      clue: 'At the top, compare the two gold flecks on the feelers with the pale gaps just under the wings.'
    },
    '36.120.187': {
      name: 'Four hearts',
      point: [.698, .295],
      detailZoom: 3,
      clue: 'A small heart nestles between two larger openings in each cluster. Look at the thin strip along its curved edge.'
    },
    '91.1.804': {
      name: 'Butterfly relief',
      point: [.626, .688],
      clue: 'The butterfly wings overlap in relief. Look for a tiny bright mark on a dark wing below and to the right of the central slot.'
    },
    '91.1.752': {
      name: 'Palm branches',
      point: [.731, .236],
      detailZoom: 3,
      clue: 'Compare the gold lines on the rim with the pale slivers between the pointed leaves of the upper fan.'
    },
    '46.122.18': {
      name: 'Dragonfly',
      point: [.691, .501],
      clue: 'Look between the central slot and the dragonfly’s body. Three tiny round openings form a triangle.'
    }
  };

  const catalogue = photos.map(photo => ({
    ...photo,
    detailZoom: 4,
    ...motifs[photo.number],
    filename: photo.image.split('/').pop()
  }));
  const sheet = ['warm', 'study'].map((id, index) => ({
    root: byId(id),
    name: index ? 'Study' : 'Warm-up',
    noteField: byId(id + '-note'),
    photo: null,
    note: ''
  }));
  const owner = photo => sheet.find(exercise => exercise.photo === photo);
  const hasNote = note => /[^\s\p{Cc}\p{Default_Ignorable_Code_Point}]/u.test(note);
  const complete = exercise => Boolean(exercise.photo && hasNote(exercise.note));
  const ready = () => sheet.every(complete) && sheet[0].photo !== sheet[1].photo;

  function makeButton(className, label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', action);
    return button;
  }

  function imageFor(photo) {
    const img = new Image(1200, 1200);
    img.alt = photo.alt;
    img.draggable = false;
    img.src = photo.image;
    return img;
  }

  function markTile(tile, photo, quickPick) {
    const used = owner(photo);
    const badge = tile.querySelector('.badge');
    badge.hidden = !used;
    tile.classList.toggle('marked', Boolean(used));
    if (used) badge.innerHTML = icon('check') + used.name;
    const verb = quickPick ? 'Choose ' : 'Inspect ';
    tile.setAttribute('aria-label', verb + photo.name + ', object ' + photo.number
      + (used ? ', in ' + used.name : ''));
    tile.disabled = Boolean(quickPick && used);
  }

  function photoTile(photo, index, exercise) {
    const tile = makeButton('tile', photo.name, () => {
      if (exercise) requestChoice(exercise, photo);
      else showPanel('viewer', index, tile);
    });
    if (!exercise) tile.setAttribute('aria-haspopup', 'dialog');
    tile.innerHTML =
      '<span class="picture"></span><span class="caption"><strong></strong>'
      + (exercise ? '' : icon('magnify'))
      + '<span class="meta"><span class="serial"></span><span class="badge"></span></span></span>';
    tile.querySelector('strong').textContent = photo.name;
    tile.querySelector('.serial').textContent = photo.number;
    const picture = tile.querySelector('.picture');
    const image = imageFor(photo);
    image.addEventListener('error', () => {
      picture.textContent = 'Photo unavailable';
      picture.classList.add('missing');
    });
    picture.append(image);
    markTile(tile, photo, exercise);
    return tile;
  }

  const tiles = catalogue.map((photo, i) => photoTile(photo, i));
  byId('gallery').append(...tiles);

  function renderChoice(exercise, index) {
    const { root, photo, name, noteField } = exercise;
    const slot = root.querySelector('.selection');
    const change = makeButton(photo ? 'text-action' : 'choose',
      (photo ? 'Change' : 'Choose') + ' photo for ' + name,
      () => showPanel('picker', index, change));
    change.innerHTML = photo ? 'Change' : icon('plus') + 'Choose a photo';
    change.setAttribute('aria-haspopup', 'dialog');
    slot.replaceChildren();
    if (photo) {
      const preview = makeButton('preview', 'Inspect ' + name + ' photo, ' + photo.name + ', ' + photo.number,
        () => showPanel('viewer', catalogue.indexOf(photo), preview));
      preview.setAttribute('aria-haspopup', 'dialog');
      const caption = document.createElement('span');
      caption.innerHTML = '<strong></strong><span class="serial"></span>';
      caption.querySelector('strong').textContent = photo.name;
      caption.querySelector('.serial').textContent = photo.number;
      preview.append(imageFor(photo), caption);
      slot.append(preview);
    }
    slot.append(change);
    noteField.disabled = !photo;
    noteField.placeholder = photo ? 'What should the class trace?' : 'Choose a photo first';
    noteField.setAttribute('aria-label', name + ' tracing note' + (photo ? ' for ' + photo.name : ''));
    noteField.value = exercise.note;
  }

  function updateSheet() {
    const count = sheet.filter(complete).length;
    const progress = byId('progress');
    const text = count + ' of 2 ready';
    if (progress.textContent !== text) progress.textContent = text;
    progress.classList.toggle('ready', ready());
    byId('download-file').disabled = !ready();
    const missing = sheet.filter(item => !item.photo);
    const empty = sheet.filter(item => item.photo && !complete(item));
    let hint = 'Warm-up comes first, then Study.';
    if (missing.length === 2) hint = 'Choose two different photos and add both notes.';
    else if (missing.length) {
      hint = 'Choose a ' + missing[0].name + ' photo and add ' + (empty.length ? 'both notes.' : 'its note.');
    } else if (empty.length) {
      hint = empty.length === 2 ? 'Add both tracing notes.' : 'Add a tracing note for ' + empty[0].name + '.';
    }
    const help = byId('sheet-hint');
    if (help.textContent !== hint) help.textContent = hint;
  }

  sheet.forEach((exercise, index) => {
    renderChoice(exercise, index);
    exercise.noteField.addEventListener('input', () => {
      exercise.note = exercise.noteField.value;
      updateSheet();
    });
  });
  updateSheet();

  // Change only the requested exercise. The other field keeps its value and cursor.
  let pending = null;
  function requestChoice(exercise, photo) {
    if (photo && owner(photo)) return;
    if (!hasNote(exercise.note)) {
      applyChoice(exercise, photo);
      return;
    }
    pending = { exercise, photo };
    const verb = photo ? 'Replace' : 'Remove';
    byId('confirm-title').textContent = verb + ' the ' + exercise.name + ' photo?';
    byId('confirm-copy').textContent = (photo
      ? 'Switching from ' + exercise.photo.name + ' to ' + photo.name
      : 'Removing ' + exercise.photo.name)
      + ' will clear your ' + exercise.name + ' tracing note. The other exercise will stay as it is.';
    byId('apply-change').textContent = verb + ' photo';
    byId('confirm').showModal();
  }
  byId('cancel-change').onclick = () => byId('confirm').close();
  byId('confirm').addEventListener('close', () => { pending = null; });
  byId('apply-change').onclick = () => {
    if (!pending) return;
    const { exercise, photo } = pending;
    byId('confirm').close();
    applyChoice(exercise, photo);
  };

  function applyChoice(exercise, photo) {
    if (photo && owner(photo)) return;
    exercise.photo = photo;
    exercise.note = '';
    renderChoice(exercise, sheet.indexOf(exercise));
    tiles.forEach((tile, i) => markTile(tile, catalogue[i], false));
    updateSheet();
    dismissPanel(() => {
      const target = photo ? exercise.noteField : exercise.root.querySelector('button');
      focusExercise(exercise, target);
    });
  }

  function focusExercise(exercise, target) {
    target.focus({ preventScroll: true });
    // Let the browser finish restoring the old gallery scroll after popstate.
    requestAnimationFrame(() => {
      if (panel || document.activeElement !== target) return;
      const lesson = byId('lesson');
      const stacked = getComputedStyle(lesson.parentElement).display === 'block';
      const area = stacked && lesson.offsetHeight + 32 <= innerHeight ? lesson : exercise.root;
      const box = area.getBoundingClientRect();
      if (box.top < 12 || box.bottom > innerHeight - 12) {
        const destination = box.height + 24 <= innerHeight ? area : target;
        destination.scrollIntoView({ block: stacked ? 'center' : 'nearest' });
      }
    });
  }

  function showPicker(index) {
    const exercise = sheet[index];
    byId('pick-title').textContent = 'Choose for ' + exercise.name;
    byId('options').replaceChildren(...catalogue.map((photo, i) => photoTile(photo, i, exercise)));
    byId('remove').hidden = !exercise.photo;
    byId('remove').textContent = 'Remove ' + exercise.name + ' photo';
    byId('remove').onclick = () => requestChoice(exercise, null);
  }

  // Read the latest draft on every click. Nothing is written to browser storage.
  byId('download-file').onclick = () => {
    if (!ready()) return;
    const blocks = sheet.map(({ name, photo, note }) => [
      name,
      'Object number: ' + photo.number,
      'JPEG: ' + photo.filename,
      'Tracing note: ' + note.trim().replace(/\n/g, '\r\n')
    ].join('\r\n'));
    const credit = 'Images: ' + source + ', ' + license;
    const file = new Blob([blocks.join('\r\n\r\n'), '\r\n\r\n', credit, '\r\n'], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'saturday-paper-cuts.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    byId('sheet-hint').textContent = 'Download requested. You can edit and download again.';
  };

  // Use a single history entry per panel. Back returns to the sheet without
  // replaying every photo change or storing any notes in the URL.
  const visit = Date.now();
  let panel = null;
  let afterDismiss = null;

  function savePanel(replace) {
    const state = { visit, name: panel.name, index: panel.index };
    try {
      history[replace ? 'replaceState' : 'pushState'](state, '');
      panel.tracked = true;
    } catch {
      panel.tracked = false;
    }
  }

  function showPanel(name, index, trigger, fromHistory = false) {
    const dialog = byId(name);
    panel = { name, index, trigger, dialog, tracked: fromHistory };
    if (name === 'picker') showPicker(index);
    if (name === 'viewer') showPhoto(index);
    if (!fromHistory) savePanel(false);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function hidePanel() {
    if (!panel) return;
    const { dialog, name, trigger, index } = panel;
    const follow = afterDismiss;
    panel = null;
    afterDismiss = null;
    if (byId('confirm').open) byId('confirm').close();
    dialog.close();
    if (follow) follow();
    else if (name === 'viewer' && (!trigger || tiles.includes(trigger))) {
      tiles[index].focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (!panel && document.activeElement === tiles[index]) tiles[index].scrollIntoView({ block: 'nearest' });
      });
    } else if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }

  function dismissPanel(callback = null) {
    if (!panel || panel.closing) return;
    panel.closing = true;
    afterDismiss = callback;
    if (panel.tracked && history.state?.visit === visit) history.back();
    else hidePanel();
  }

  window.addEventListener('popstate', event => {
    hidePanel();
    const state = event.state;
    if (state?.visit === visit) showPanel(state.name, state.index, null, true);
  });
  byId('show-guide').onclick = event => showPanel('guide', null, event.currentTarget);
  for (const name of ['viewer', 'picker', 'guide']) {
    const dialog = byId(name);
    dialog.querySelector('.dismiss').onclick = () => dismissPanel();
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      dismissPanel();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dismissPanel();
    });
  }

  // Zoom in the actual JPEG. A fresh image element prevents stale pixels
  // from being shown with a different object's caption during a slow load.
  const viewport = byId('viewport');
  const levels = [1, 2, 3, 4, 6];
  let level = 0;
  let visibleImage = null;
  let drag = null;
  let frame = null;

  function updateTools() {
    byId('less').disabled = !visibleImage || level === 0;
    byId('more').disabled = !visibleImage || level === levels.length - 1;
    byId('reset').disabled = !visibleImage || level === 0;
    byId('detail').disabled = !visibleImage;
    byId('scale').textContent = levels[level] + '×';
  }

  function loadPhoto(photo) {
    visibleImage = null;
    frame = null;
    drag = null;
    level = 0;
    updateTools();
    viewport.classList.remove('enlarged', 'dragging');
    const message = document.createElement('div');
    message.className = 'message';
    message.setAttribute('role', 'status');
    message.textContent = 'Loading photo…';
    const img = imageFor(photo);
    img.hidden = true;
    viewport.replaceChildren(message, img);

    img.onload = () => {
      if (!viewport.contains(img)) return;
      message.remove();
      img.hidden = false;
      visibleImage = img;
      zoomTo(0);
    };
    img.onerror = () => {
      if (!viewport.contains(img)) return;
      message.textContent = 'Could not open ' + photo.filename + '.';
      const retry = makeButton('secondary', 'Retry photo', () => loadPhoto(photo));
      retry.textContent = 'Try again';
      message.append(retry);
    };
  }

  function showPhoto(index) {
    const photo = catalogue[index];
    panel.index = index;
    loadPhoto(photo);
    byId('motif').textContent = photo.name;
    byId('object-number').textContent = photo.number;
    byId('position').textContent = (index + 1) + '/' + catalogue.length;
    byId('photo-status').textContent = photo.name + ', ' + photo.number;
    byId('detail-text').textContent = photo.clue;
    byId('catalogue-title').textContent = photo.title;
    byId('catalogue-date').textContent = 'Japan, ' + photo.date;
    byId('catalogue-medium').textContent = photo.medium;
    byId('jpeg').textContent = photo.filename;
    byId('museum-record').href = 'https://www.metmuseum.org/art/collection/search/' + photo.filename.split('.')[0];
    byId('record').open = false;
    const assigned = owner(photo);
    const actions = byId('assign');
    actions.replaceChildren();
    byId('use-status').textContent = assigned ? 'This photo is in ' + assigned.name + '.' : '';
    if (assigned) {
      const go = makeButton('secondary', 'Edit ' + assigned.name + ' note', () => {
        dismissPanel(() => focusExercise(assigned, assigned.noteField));
      });
      go.textContent = 'Edit ' + assigned.name + ' note';
      actions.append(go);
    } else {
      const nextEmpty = sheet.findIndex(item => !item.photo);
      sheet.forEach((exercise, i) => {
        const text = exercise.photo ? 'Replace ' + exercise.name + ' photo' : 'Use for ' + exercise.name;
        const button = makeButton(i === nextEmpty ? 'primary' : 'secondary', text, () => requestChoice(exercise, photo));
        button.textContent = text;
        actions.append(button);
      });
    }
    byId('viewer').scrollTop = 0;
  }

  function turn(direction) {
    const index = (panel.index + direction + catalogue.length) % catalogue.length;
    showPhoto(index);
    if (panel.tracked) savePanel(true);
  }
  byId('prev-photo').onclick = () => turn(-1);
  byId('next-photo').onclick = () => turn(1);

  function zoomTo(next, point) {
    if (!visibleImage) return;
    const [x, y] = point || currentFrame().point;
    level = Math.max(0, Math.min(next, levels.length - 1));
    visibleImage.style.width = levels[level] * 100 + '%';
    viewport.classList.toggle('enlarged', level > 0);
    viewport.scrollLeft = level ? x * visibleImage.clientWidth - viewport.clientWidth / 2 : 0;
    viewport.scrollTop = level ? y * visibleImage.clientHeight - viewport.clientHeight / 2 : 0;
    frame = currentFrame();
    updateTools();
  }

  function currentFrame() {
    const width = visibleImage.clientWidth;
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / width;
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / visibleImage.clientHeight;
    return { width, point: [x, y] };
  }

  // Keep the inspected detail in view on rotation or when text size changes.
  viewport.addEventListener('scroll', () => {
    if (visibleImage && level && frame?.width === visibleImage.clientWidth) frame = currentFrame();
  });
  new ResizeObserver(() => {
    if (frame && level && visibleImage?.clientWidth && frame.width !== visibleImage.clientWidth) {
      zoomTo(level, frame.point);
    }
  }).observe(viewport);

  byId('more').onclick = () => zoomTo(level + 1);
  byId('less').onclick = () => zoomTo(level - 1);
  byId('reset').onclick = () => zoomTo(0);
  byId('detail').onclick = () => {
    const { detailZoom, point } = catalogue[panel.index];
    zoomTo(levels.indexOf(detailZoom), point);
  };
  viewport.addEventListener('click', event => {
    if (event.target !== visibleImage || level) return;
    const rect = visibleImage.getBoundingClientRect();
    zoomTo(2, [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height]);
  });

  // Touch devices use native scrolling, including vertical scrolling from a fitted photo.
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target !== visibleImage || !level) return;
    viewport.setPointerCapture(event.pointerId);
    drag = { x: event.clientX + viewport.scrollLeft, y: event.clientY + viewport.scrollTop };
    viewport.classList.add('dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || !viewport.hasPointerCapture(event.pointerId)) return;
    viewport.scrollLeft = drag.x - event.clientX;
    viewport.scrollTop = drag.y - event.clientY;
  });
  viewport.addEventListener('lostpointercapture', () => {
    drag = null;
    viewport.classList.remove('dragging');
  });
  byId('viewer').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey && event.key !== '+') return;
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (event.key === '+' || event.key === '=') zoomTo(level + 1);
    else if (event.key === '-') zoomTo(level - 1);
    else if (event.key === '0') zoomTo(0);
    else if (event.key === 'Enter' && event.target === viewport) zoomTo(level ? 0 : 2);
    else if (direction && level) viewport.scrollBy(direction[0] * 75, direction[1] * 75);
    else if (direction && direction[0]) turn(direction[0]);
    else return;
    event.preventDefault();
  });
})();
