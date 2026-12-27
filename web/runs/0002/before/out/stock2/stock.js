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

  const openList = document.getElementById('open-list');
  const pullTotals = document.getElementById('pull-totals');
  const preview = document.getElementById('preview');
  const addMatches = document.getElementById('add-matches');
  const update = document.getElementById('pull-update');
  const dialog = document.getElementById('pull-list');
  const listTotals = document.getElementById('list-totals');
  const shelves = document.getElementById('shelves');
  const shelfTemplate = document.getElementById('shelf');
  const pullTemplate = document.getElementById('pull-row');
  const emptyList = document.getElementById('empty-list');
  const clearList = document.getElementById('clear-list');
  const undoClear = document.getElementById('undo-clear');

  // Only roll IDs belong to the list. Stock quantities and availability never change.
  const pullIds = new Set();
  let matches = [];
  let cleared = [];

  // Keep the visual scale constant as the set of matches changes.
  const maxLength = Math.max(...rolls.map(roll => roll.dm));
  const metres = dm => (dm / 10).toFixed(1) + ' m';
  const normalise = value => value.toLowerCase().replace(/[\s/\u2010-\u2015-]+/g, '');
  const searchIndex = new Map(rolls.map(roll => [
    roll.id, [roll.fabric, roll.colour, roll.id, roll.location].map(normalise)
  ]));

  function colourSwatch(swatch, roll) {
    swatch.classList.add(roll.weave);
    swatch.style.setProperty('--dye', roll.dye);
  }

  function fillDetails(row, roll) {
    colourSwatch(row.querySelector('.swatch'), roll);
    row.querySelector('.quantity').textContent = metres(roll.dm);
    row.querySelector('.name').textContent = roll.fabric;
    row.querySelector('.colour').textContent = roll.colour;
    row.querySelector('.roll-id').textContent = roll.id;
  }

  function renderRoll(roll) {
    const row = template.content.firstElementChild.cloneNode(true);
    fillDetails(row, roll);
    row.querySelector('.location').textContent = roll.location;
    const status = row.querySelector('.status span');
    status.textContent = roll.available ? 'Available' : 'Allocated';
    status.classList.add(roll.available ? 'available' : 'allocated');
    const action = row.querySelector('.pull-action');
    if (roll.available) {
      const button = action.querySelector('button');
      button.dataset.roll = roll.id;
      button.addEventListener('click', () => addRolls([roll]));
    } else {
      action.textContent = '—';
      action.classList.add('unavailable');
    }
    row.querySelector('.scale').style.setProperty('--length', (100 * roll.dm / maxLength) + '%');
    return row;
  }

  function addRolls(items) {
    const before = pullIds.size;
    for (const roll of items) {
      if (roll.available) pullIds.add(roll.id);
    }
    const added = pullIds.size - before;
    if (!added) return;
    renderPull();
    const label = added === 1 ? '1 roll' : added + ' rolls';
    update.textContent = label + ' added. Pull list: ' + pullTotals.textContent;
  }

  function renderPull() {
    const selected = rolls.filter(roll => pullIds.has(roll.id));
    const length = selected.reduce((sum, roll) => sum + roll.dm, 0);
    const count = selected.length === 1 ? '1 roll' : selected.length + ' rolls';
    pullTotals.textContent = count + ' · ' + metres(length);
    listTotals.textContent = pullTotals.textContent;

    preview.replaceChildren(...selected.slice(0, 5).map(roll => {
      const swatch = document.createElement('span');
      swatch.className = 'swatch';
      colourSwatch(swatch, roll);
      return swatch;
    }));
    if (selected.length > 5) preview.append('+' + (selected.length - 5));

    const available = matches.filter(roll => roll.available);
    const remaining = available.filter(roll => !pullIds.has(roll.id)).length;
    addMatches.disabled = !remaining;
    addMatches.querySelector('span').textContent = remaining
      ? 'Add all available (' + remaining + ')'
      : available.length ? 'All available added' : 'None available';
    addMatches.title = remaining ? 'Add available rolls from these results' : '';

    // Keep existing buttons in place so focus and scroll position survive an addition.
    for (const button of results.querySelectorAll('.add-roll')) {
      const id = button.dataset.roll;
      const added = pullIds.has(id);
      button.setAttribute('aria-disabled', String(added));
      button.tabIndex = added ? -1 : 0;
      button.setAttribute('aria-label', added ? 'Added ' + id + ' to pull list' : 'Add ' + id + ' to pull list');
      button.querySelector('path').setAttribute('d', added ? 'm4 12 5 5L20 6' : 'M12 5v14M5 12h14');
      button.querySelector('span').textContent = added ? 'Added' : 'Add';
    }
    if (dialog.open) renderShelves(selected);
  }

  function renderShelves(selected) {
    clearList.disabled = !selected.length;
    emptyList.hidden = selected.length > 0;
    undoClear.hidden = !cleared.length;
    shelves.replaceChildren();
    // A stable shelf order keeps neighbouring rolls together across different searches.
    const compare = new Intl.Collator('en-GB', { numeric: true });
    selected.sort((a, b) => compare.compare(a.location, b.location) || compare.compare(a.id, b.id));
    let currentShelf;
    let group;
    for (const [index, roll] of selected.entries()) {
      if (roll.location !== currentShelf) {
        currentShelf = roll.location;
        group = shelfTemplate.content.firstElementChild.cloneNode(true);
        group.querySelector('h3').id = 'shelf-' + index;
        group.querySelector('h3 span').textContent = currentShelf;
        group.querySelector('ul').setAttribute('aria-labelledby', 'shelf-' + index);
        shelves.append(group);
      }
      const row = pullTemplate.content.firstElementChild.cloneNode(true);
      fillDetails(row, roll);
      const remove = row.querySelector('button');
      remove.setAttribute('aria-label', 'Remove ' + roll.id + ' from pull list');
      remove.addEventListener('click', () => {
        pullIds.delete(roll.id);
        renderPull();
        const buttons = shelves.querySelectorAll('button');
        const next = buttons[Math.min(index, buttons.length - 1)];
        (next || document.getElementById('back-results')).focus();
      });
      group.querySelector('ul').append(row);
    }
  }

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
    renderPull();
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

  addMatches.addEventListener('click', event => {
    addRolls(matches);
    if (!event.detail) openList.focus({ preventScroll: true });
  });
  openList.addEventListener('click', () => {
    cleared = [];
    // Set the native dialog's return target even in browsers that don't focus on tap.
    openList.focus({ preventScroll: true });
    dialog.showModal();
    renderPull();
    dialog.querySelector('.list-body').scrollTop = 0;
  });
  document.getElementById('close-list').addEventListener('click', () => dialog.close());
  document.getElementById('back-results').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });
  clearList.addEventListener('click', () => {
    cleared = [...pullIds];
    pullIds.clear();
    renderPull();
    undoClear.focus();
  });
  undoClear.addEventListener('click', () => {
    for (const id of cleared) pullIds.add(id);
    cleared = [];
    renderPull();
    clearList.focus();
  });

  document.addEventListener('keydown', event => {
    if (dialog.open) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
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
