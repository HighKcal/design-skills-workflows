(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
  const { photos, source, license } = window.paperCuts;
  // Short visual labels distinguish objects that share a catalogue title.
  const collection = [
    ['91.1.755', 'Six butterflies'],
    ['46.122.14', 'Leaf spray'],
    ['36.120.187', 'Four clusters'],
    ['91.1.804', 'Butterfly relief'],
    ['91.1.752', 'Palm branches'],
    ['46.122.18', 'Dragonfly']
  ].map(([number, name]) => {
    const record = photos.find(photo => photo.number === number);
    return { ...record, name, file: record.image.split('/').pop() };
  });
  let current = collection[0];
  const exercises = [
    { id: 'warmup', name: 'Warm-up', photo: null, note: '' },
    { id: 'study', name: 'Study', photo: null, note: '' }
  ];
  const owner = photo => exercises.find(exercise => exercise.photo === photo);
  const library = byId('thumbnails');
  const stage = byId('stage');
  const viewport = byId('viewport');
  const image = byId('photo');
  const lightbox = byId('lightbox');
  const picker = byId('picker');
  const download = byId('download-button');

  function identifier(photo) {
    return `<span class="identifier"><b>${photo.name}</b><span class="number">${photo.number}</span></span>`;
  }

  const thumbnails = collection.map(photo => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'library-photo';
    button.innerHTML = `<span class="thumbnail"><img src="${photo.image}" alt="">
      <span class="assignment" hidden></span></span>${identifier(photo)}`;
    button.addEventListener('click', () => inspect(photo));
    library.append(button);
    return button;
  });

  function updateLibrary() {
    collection.forEach((photo, index) => {
      const button = thumbnails[index];
      const exercise = owner(photo);
      const badge = button.querySelector('.assignment');
      badge.hidden = !exercise;
      if (exercise) badge.textContent = exercises.indexOf(exercise) + 1;
      const label = [photo.name, photo.number, exercise?.name].filter(Boolean).join(', ');
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-current', String(current === photo));
    });
  }

  function inspect(photo) {
    current = photo;
    image.src = photo.image;
    image.alt = photo.alt;
    byId('photo-name').textContent = byId('large-title').textContent = photo.name;
    byId('photo-number').textContent = byId('large-number').textContent = photo.number;
    byId('photo-date').textContent = photo.date;
    resetZoom();
    updateLibrary();
    updateAddButtons();
  }

  function step(direction) {
    const index = (collection.indexOf(current) + direction + collection.length) % collection.length;
    inspect(collection[index]);
  }

  document.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => step(Number(button.dataset.step)));
  });

  // Coordinates are distances in CSS pixels from the centre of the viewport.
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const levels = [1, 1.5, 2, 3, 4, 6, 8];
  let scale = 1;
  let x = 0;
  let y = 0;
  const maxScale = levels.at(-1);
  const pointers = new Map();
  let start = null;
  let pinched = false;
  let dragged = false;

  let lastWidth = 0;
  function paint() {
    const width = viewport.getBoundingClientRect().width;
    if (!width) return;
    if (lastWidth && width !== lastWidth) {
      x *= width / lastWidth;
      y *= width / lastWidth;
    }
    lastWidth = width;
    const bound = width * (scale - 1) / 2;
    x = clamp(x, -bound, bound);
    y = clamp(y, -bound, bound);
    image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    viewport.classList.toggle('zoomed', scale > 1);
    byId('zoom-reset').textContent = (Math.round(scale * 10) / 10) + '×';
    byId('zoom-out').disabled = scale === 1;
    byId('zoom-in').disabled = scale === maxScale;
  }

  // Keep the chosen detail under the same finger, including while pinching.
  function zoomAt(target, point = { x: 0, y: 0 }, to = point) {
    const next = clamp(target, 1, maxScale);
    x = to.x - (point.x - x) * next / scale;
    y = to.y - (point.y - y) * next / scale;
    scale = next;
    paint();
  }

  function resetZoom() {
    pointers.clear();
    start = null;
    zoomAt(1);
  }

  function increment(direction) {
    const target = direction > 0
      ? levels.find(level => level > scale)
      : [...levels].reverse().find(level => level < scale);
    if (target) zoomAt(target);
  }

  byId('zoom-reset').addEventListener('click', resetZoom);
  byId('zoom-in').addEventListener('click', () => increment(1));
  byId('zoom-out').addEventListener('click', () => increment(-1));
  window.addEventListener('resize', paint);
  viewport.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const distance = viewport.clientWidth * .18;
    switch (event.key) {
      case '+': case '=': increment(1); break;
      case '-': increment(-1); break;
      case '0': resetZoom(); break;
      case 'Enter': case ' ': zoomAt(scale === 1 ? 2 : 1); break;
      case 'ArrowRight': if (scale === 1) step(1); else x -= distance; break;
      case 'ArrowLeft': if (scale === 1) step(-1); else x += distance; break;
      case 'ArrowDown': if (scale === 1) return; y -= distance; break;
      case 'ArrowUp': if (scale === 1) return; y += distance; break;
      default: return;
    }
    event.preventDefault();
    paint();
  });

  function pointAt(event) {
    const rect = viewport.getBoundingClientRect();
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    viewport.setPointerCapture(event.pointerId);
    const point = pointAt(event);
    if (pointers.size === 0) {
      pinched = false;
      dragged = false;
      start = point;
    } else {
      pinched = true;
    }
    pointers.set(event.pointerId, point);
  });

  viewport.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const point = pointAt(event);
    if (distance(start, point) >= 6) dragged = true;
    pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(p => p !== point);
      const ratio = distance(point, other) / Math.max(1, distance(previous, other));
      zoomAt(scale * ratio, middle(previous, other), middle(point, other));
    } else if (scale > 1) {
      x += point.x - previous.x;
      y += point.y - previous.y;
      paint();
    }
  });
  viewport.addEventListener('pointerup', event => {
    if (!pointers.delete(event.pointerId) || pinched || !start) return;
    const point = pointAt(event);
    const dx = point.x - start.x;
    if (!dragged && distance(start, point) < 6) zoomAt(scale === 1 ? 2.5 : 1, point);
    else if (scale === 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(point.y - start.y)) {
      step(dx > 0 ? -1 : 1);
    }
  });
  viewport.addEventListener('lostpointercapture', event => pointers.delete(event.pointerId));

  // Reuse the same photograph and controls when enlarging the view.
  function moveStage(stageParent, navParent) {
    byId(stageParent).append(stage);
    byId(navParent).append(byId('navigation'));
    const controls = byId('zoom-controls');
    if (lightbox.open) byId('large-controls').prepend(controls);
    else stage.append(controls);
    paint();
  }
  byId('enlarge').addEventListener('click', () => {
    lightbox.showModal();
    moveStage('large-stage', 'large-nav');
    viewport.focus({ preventScroll: true });
  });
  lightbox.addEventListener('close', () => {
    moveStage('stage-home', 'navigation-home');
    byId('enlarge').focus({ preventScroll: true });
  });

  byId('help-button').addEventListener('click', () => byId('help').showModal());
  byId('details-button').addEventListener('click', () => {
    const id = current.file.split('.')[0];
    byId('record').innerHTML = `
      <div class="record-heading">
        <img class="record-image" src="${current.image}" alt="">
        <h3>${current.title}</h3>
      </div>
      <dl>
        <div><dt>Object number</dt><dd class="number">${current.number}</dd></div>
        <div><dt>Origin</dt><dd>Japan, ${current.date}</dd></div>
        <div><dt>Materials</dt><dd>${current.medium}</dd></div>
        <div><dt>JPEG</dt><dd class="number">${current.file}</dd></div>
        <div><dt>Image credit</dt><dd>${source} · ${license}</dd></div>
      </dl>
      <a target="_blank" rel="noopener noreferrer" href="https://www.metmuseum.org/art/collection/search/${id}">Museum record ${icon('external')}</a>`;
    byId('details').showModal();
  });

  document.querySelectorAll('.dismiss').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });

  function updateAddButtons() {
    const existing = owner(current);
    for (const exercise of exercises) {
      if (exercise.photo) continue;
      const add = byId(exercise.id).querySelector('.add');
      const text = existing ? 'Choose another photo' : 'Add this photo';
      const detail = existing ? `${current.name} is in ${existing.name}` : `${current.name} · ${current.number}`;
      add.innerHTML = `<span>${icon('plus')}${text}</span><small>${detail}</small>`;
      add.setAttribute('aria-label', `${text} for ${exercise.name}. ${detail}`);
      add.setAttribute('aria-haspopup', existing ? 'dialog' : 'false');
    }
  }

  // Keep the other note field mounted so its value, selection and undo history survive.
  function assign(exercise, photo) {
    if (!photo || owner(photo)) return;
    exercise.photo = photo;
    exercise.note = '';
    const slot = byId(exercise.id);
    slot.innerHTML = `
      <div class="assigned">
        <button type="button" class="show-assigned" aria-label="Inspect ${photo.name}, ${photo.number}">
          <img src="${photo.image}" alt="">${identifier(photo)}
        </button>
        <button type="button" class="text-button" aria-label="Change ${exercise.name} photo" aria-haspopup="dialog">Change</button>
      </div>
      <label for="${exercise.id}-note">Tracing note</label>
      <textarea id="${exercise.id}-note" rows="2" aria-label="${exercise.name} tracing note" placeholder="What should we trace?" autocomplete="off"></textarea>`;
    slot.querySelector('.show-assigned').addEventListener('click', () => {
      inspect(photo);
      thumbnails[collection.indexOf(photo)].focus({ preventScroll: true });
      byId('photos').scrollIntoView({ block: 'start' });
    });
    slot.querySelector('.text-button').addEventListener('click', () => choose(exercise));
    const note = slot.querySelector('textarea');
    note.addEventListener('input', () => {
      exercise.note = note.value;
      updateProgress();
    });
    if (current !== photo) inspect(photo);
    else {
      updateLibrary();
      updateAddButtons();
    }
    updateProgress();
    byId('message').textContent = `${photo.name} added to ${exercise.name}. Write a tracing note.`;
    if (matchMedia('(pointer: fine)').matches) note.focus({ preventScroll: true });
    if (note.getBoundingClientRect().bottom > window.innerHeight - 12) {
      slot.scrollIntoView({ block: 'nearest' });
    }
  }

  let editing = null;
  let candidate = null;
  function choose(exercise) {
    editing = exercise;
    const changing = Boolean(exercise.photo);
    byId('picker-title').textContent = changing ? `Change ${exercise.name} photo` : `Photo for ${exercise.name}`;
    byId('picker-copy').textContent = changing
      ? `Replacing the photo clears the ${exercise.name} note. The other exercise stays as it is.`
      : 'Choose a photo that isn’t already on your sheet.';
    const choices = byId('choices');
    choices.replaceChildren();
    collection.forEach(photo => {
      const button = document.createElement('button');
      const existing = owner(photo);
      button.type = 'button';
      button.className = 'choice';
      button.disabled = Boolean(existing);
      button.innerHTML = `<img src="${photo.image}" alt=""><b>${photo.name}</b>
        <span class="number">${photo.number}</span>
        ${existing ? '<span class="choice-state">' + (existing === editing ? 'Current photo' : 'In ' + existing.name) + '</span>' : ''}`;
      button.addEventListener('click', () => preview(photo));
      choices.append(button);
    });
    byId('apply').textContent = changing ? 'Replace photo' : `Add to ${exercise.name}`;
    preview(owner(current) ? null : current);
    picker.showModal();
  }

  function preview(photo) {
    candidate = photo;
    byId('apply').disabled = !candidate;
    [...byId('choices').children].forEach((button, index) => {
      button.setAttribute('aria-pressed', String(collection[index] === candidate));
    });
  }

  byId('apply').addEventListener('click', () => {
    if (!candidate || owner(candidate)) return;
    picker.close();
    assign(editing, candidate);
  });

  function isComplete(exercise) {
    return Boolean(exercise.photo && exercise.note.replace(/[\s\u200b-\u200f\u2060]/gu, ''));
  }

  function updateProgress() {
    const count = exercises.filter(isComplete).length;
    for (const exercise of exercises) {
      const ready = byId(exercise.id).parentElement.querySelector('.complete');
      ready.hidden = !isComplete(exercise);
    }
    const progress = byId('progress');
    const text = count + ' of 2 exercises complete';
    if (progress.textContent !== text) progress.textContent = text;
    download.disabled = count !== 2 || exercises[0].photo === exercises[1].photo;
  }

  download.addEventListener('click', () => {
    updateProgress();
    if (download.disabled) return;
    const sections = exercises.map(({ name, photo, note }) => [
      name,
      photo.title,
      'Object number: ' + photo.number,
      'JPEG: ' + photo.file,
      'Tracing note: ' + note.trim()
    ].join('\n'));
    const text = ['Saturday paper cuts', ...sections, `Images: ${source} (${license})\n`].join('\n\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    link.download = 'saturday-paper-cuts.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });

  exercises.forEach(exercise => {
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'add';
    add.addEventListener('click', () => {
      if (owner(current)) choose(exercise);
      else assign(exercise, current);
    });
    byId(exercise.id).append(add);
  });
  inspect(current);
})();
