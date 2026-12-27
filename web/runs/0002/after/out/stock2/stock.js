(() => {
  const query = document.getElementById('query');
  const onlyAvailable = document.getElementById('available');
  const order = document.getElementById('order');
  const reset = document.getElementById('reset');
  const clearSearch = document.getElementById('clear-search');
  const heading = document.getElementById('length-heading');
  const template = document.getElementById('stock-row');
  const results = document.getElementById('results');
  const summary = document.getElementById('summary');
  const empty = document.getElementById('empty');
  const hint = document.getElementById('empty-hint');
  const inventory = document.querySelector('.inventory');

  const addMatches = document.getElementById('add-matches');
  const addCount = document.getElementById('add-count');
  const addScope = document.getElementById('add-scope');
  const listTotal = document.getElementById('list-total');
  const added = document.getElementById('added');
  const openList = document.getElementById('open-list');
  const dialog = document.getElementById('pull-list');
  const dialogTotal = document.getElementById('dialog-total');
  const pickedRows = document.getElementById('picked-rolls');
  const pullTemplate = document.getElementById('pull-row');
  const clearList = document.getElementById('clear-list');
  const back = document.getElementById('back-results');

  // Keep the pull list independent of the current search and the stock records.
  const picked = new Map();
  let matches = [];
  let cleared = [];

  // Keep the visual scale constant as the set of matches changes.
  const maxLength = Math.max(...rolls.map(roll => roll.dm));
  const metres = dm => (dm / 10).toFixed(1) + ' m';
  const normalise = value => value.toLowerCase().replace(/[\s/\u2010-\u2015-]+/g, '');
  const searchIndex = new Map(rolls.map(roll => [
    roll.id, [roll.fabric, roll.colour, roll.id, roll.location].map(normalise)
  ]));

  function makeRow(source, roll) {
    const row = source.content.firstElementChild.cloneNode(true);
    const swatch = row.querySelector('.swatch');
    swatch.classList.add(roll.weave);
    swatch.style.setProperty('--dye', roll.dye);
    row.querySelector('.name').textContent = roll.fabric;
    row.querySelector('.colour').textContent = roll.colour;
    row.querySelector('.roll-id').textContent = roll.id;
    row.querySelector('.location').textContent = roll.location;
    row.querySelector('.quantity').textContent = metres(roll.dm);
    return row;
  }

  function renderRoll(roll) {
    const row = makeRow(template, roll);
    const status = row.querySelector('.status span');
    status.textContent = roll.available ? 'Available' : 'Allocated';
    status.classList.add(roll.available ? 'available' : 'allocated');
    row.querySelector('.scale').style.setProperty('--length', (100 * roll.dm / maxLength) + '%');
    if (roll.available) {
      row.querySelector('.add-roll').addEventListener('click', () => addRolls([roll]));
    } else {
      row.querySelector('.pull-action').textContent = '—';
    }
    return row;
  }

  const rollCount = n => n + (n === 1 ? ' roll' : ' rolls');
  const describe = roll => [roll.fabric, roll.colour, roll.id].join(', ');
  const canAdd = roll => roll.available && !picked.has(roll.id);

  function syncPullList() {
    const length = [...picked.values()].reduce((dm, roll) => dm + roll.dm, 0);
    const total = rollCount(picked.size) + ' · ' + metres(length);
    listTotal.textContent = total;
    dialogTotal.textContent = total;

    // Keep the buttons in place, including the one that currently has focus.
    matches.forEach((roll, index) => {
      if (!roll.available) return;
      const button = results.rows[index].querySelector('.add-roll');
      const onList = picked.has(roll.id);
      button.setAttribute('aria-disabled', String(onList));
      button.title = onList ? 'On list' : 'Add to pull list';
      button.setAttribute('aria-label', button.title + ': ' + describe(roll));
      button.querySelector('span').textContent = onList ? 'On list' : 'Add';
    });
    const count = matches.filter(canAdd).length;
    const hasAvailable = matches.some(roll => roll.available);
    addMatches.setAttribute('aria-disabled', String(!count));
    if (count) {
      addCount.textContent = (count === 1 ? 'Add 1' : 'Add all ' + count) + ' available';
    } else {
      addCount.textContent = hasAvailable ? 'All available added' : 'No available rolls';
    }
    addScope.textContent = hasAvailable ? 'from these results' : 'in these results';
  }

  function addRolls(candidates) {
    const additions = candidates.filter(canAdd);
    if (!additions.length) return;
    for (const roll of additions) picked.set(roll.id, roll);
    syncPullList();
    const label = additions.length === 1 ? describe(additions[0]) : rollCount(additions.length);
    added.textContent = 'Added ' + label + '. Pull list: ' + listTotal.textContent;
  }

  function renderPickedRoll(roll) {
    const item = makeRow(pullTemplate, roll);
    const remove = item.querySelector('.remove-roll');
    remove.setAttribute('aria-label', 'Remove from pull list: ' + describe(roll));
    remove.title = 'Remove ' + roll.id;
    remove.addEventListener('focus', () => {
      // Keep the ID and shelf visible along with the keyboard focus ring.
      if (remove.matches(':focus-visible')) item.scrollIntoView({ block: 'nearest' });
    });
    remove.addEventListener('click', () => {
      const neighbour = item.nextElementSibling || item.previousElementSibling;
      picked.delete(roll.id);
      item.remove();
      syncPullList();
      clearList.hidden = !picked.size;
      (neighbour ? neighbour.querySelector('.remove-roll') : back).focus();
    });
    return item;
  }

  function renderPickedRows() {
    const byShelf = [...picked.values()].sort((a, b) =>
      a.location.localeCompare(b.location, 'en-GB', { numeric: true }) || a.id.localeCompare(b.id, 'en-GB')
    );
    pickedRows.replaceChildren(...byShelf.map(renderPickedRoll));
    clearList.hidden = !picked.size && !cleared.length;
    clearList.textContent = cleared.length ? 'Undo clear' : 'Clear list';
  }

  addMatches.addEventListener('click', () => addRolls(matches));
  openList.addEventListener('click', () => {
    cleared = [];
    added.textContent = '';
    renderPickedRows();
    openList.focus({ preventScroll: true });
    dialog.showModal();
    pickedRows.parentElement.scrollTop = 0;
  });
  document.getElementById('close-list').addEventListener('click', () => dialog.close());
  back.addEventListener('click', () => dialog.close());
  clearList.addEventListener('click', () => {
    if (cleared.length) {
      for (const roll of cleared) picked.set(roll.id, roll);
      cleared = [];
    } else {
      cleared = [...picked.values()];
      picked.clear();
    }
    syncPullList();
    renderPickedRows();
  });

  function renderSummary(matches) {
    const total = matches.reduce((value, roll) => value + roll.dm, 0);
    const free = matches.reduce((value, roll) => value + (roll.available ? roll.dm : 0), 0);
    const count = matches.length === rolls.length ? rolls.length : matches.length + ' of ' + rolls.length;
    const metrics = [[count, 'rolls'], [metres(total), 'total'], [metres(free), 'available']];
    summary.replaceChildren(...metrics.map(([amount, label]) => {
      const item = document.createElement('span');
      const number = document.createElement('strong');
      number.textContent = amount;
      item.append(number, ' ' + label);
      return item;
    }));
  }

  function render() {
    // Prefer phrases such as “Old gold” over matching both words inside “Marigold”.
    // For mixed queries, keep shelf numbers attached to their label.
    const phrase = normalise(query.value);
    const hasPhrase = phrase && rolls.some(roll =>
      searchIndex.get(roll.id).some(field => field.includes(phrase))
    );
    const terms = hasPhrase ? [phrase] : query.value.trim().replace(/\bshelf\s+(\d+)\b/gi, 'shelf$1')
      .split(/\s+/).map(normalise).filter(Boolean);
    if (!terms.length && query.value.trim()) terms.push(query.value.trim());
    const direction = order.value === 'asc' ? 1 : -1;
    matches = rolls.filter(roll =>
      (!onlyAvailable.checked || roll.available) &&
      terms.every(term => searchIndex.get(roll.id).some(field => field.includes(term)))
    ).sort((a, b) => direction * (a.dm - b.dm) || a.id.localeCompare(b.id, 'en-GB'));

    clearSearch.hidden = !query.value;
    reset.disabled = !query.value && !onlyAvailable.checked && order.value === 'desc';
    heading.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
    order.parentElement.classList.toggle('ascending', direction === 1);
    renderSummary(matches);
    results.replaceChildren(...matches.map(renderRoll));
    syncPullList();
    empty.hidden = matches.length > 0;
    inventory.hidden = !matches.length;
    hint.textContent = onlyAvailable.checked
      ? 'Turn off “Available only” to include allocated rolls, or change your search.'
      : 'Try another fabric, colour, roll ID or location.';
  }

  function resetAll() {
    query.value = '';
    onlyAvailable.checked = false;
    order.value = 'desc';
    render();
    query.focus();
  }

  query.addEventListener('input', render);
  onlyAvailable.addEventListener('change', render);
  order.addEventListener('change', render);
  clearSearch.addEventListener('click', () => {
    query.value = '';
    render();
    query.focus();
  });
  reset.addEventListener('click', resetAll);
  document.getElementById('show-all').addEventListener('click', resetAll);

  document.addEventListener('keydown', event => {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
    if (event.key === '/' && !event.target.matches('input, textarea, select, [contenteditable]')) {
      event.preventDefault();
      query.focus();
    }
    if (event.key === 'Escape' && event.target === query && query.value) {
      event.preventDefault();
      clearSearch.click();
    }
  });

  render();
})();
