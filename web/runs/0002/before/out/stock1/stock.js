(() => {
  const query = document.getElementById('query');
  const onlyAvailable = document.getElementById('available');
  const order = document.getElementById('order');
  const reset = document.getElementById('reset');
  const clearSearch = document.getElementById('clear-search');
  const heading = document.getElementById('length-heading');
  const stockTemplate = document.getElementById('stock-row');
  const results = document.getElementById('results');
  const summary = document.getElementById('summary');
  const empty = document.getElementById('empty');
  const hint = document.getElementById('empty-hint');
  const inventory = document.querySelector('.inventory');

  const selection = new Map();
  const addAll = document.getElementById('add-all');
  const openList = document.getElementById('open-list');
  const panel = document.getElementById('pull-list');
  const shelves = document.getElementById('shelves');
  const shelfTemplate = document.getElementById('shelf');
  const listTemplate = document.getElementById('pull-row');
  const clearList = document.getElementById('clear-list');
  const undo = document.getElementById('undo');
  const back = document.getElementById('back');
  let matches = [];
  let cleared = [];

  // Keep the visual scale constant as the set of matches changes.
  const maxLength = Math.max(...rolls.map(roll => roll.dm));
  const metres = dm => (dm / 10).toFixed(1) + ' m';
  const rollCount = count => count + (count === 1 ? ' roll' : ' rolls');
  const normalise = value => value.toLowerCase().replace(/[\s/\u2010-\u2015-]+/g, '');
  const searchIndex = new Map(rolls.map(roll => [
    roll.id, [roll.fabric, roll.colour, roll.id, roll.location].map(normalise)
  ]));

  function fabricRow(roll, template) {
    const row = template.content.firstElementChild.cloneNode(true);
    const swatch = row.querySelector('.swatch');
    swatch.classList.add(roll.weave);
    swatch.style.setProperty('--dye', roll.dye);
    row.querySelector('.name').textContent = roll.fabric;
    row.querySelector('.colour').textContent = roll.colour;
    row.querySelector('.roll-id').textContent = roll.id;
    row.querySelector('.quantity').textContent = metres(roll.dm);
    return row;
  }

  function renderRoll(roll) {
    const row = fabricRow(roll, stockTemplate);
    if (roll.available) {
      const button = row.querySelector('.add');
      button.value = roll.id;
      button.addEventListener('click', event => {
        addRolls([roll]);
        // Stay on this row when a keyboard action disables its button.
        if (event.detail === 0) {
          const cell = button.parentElement;
          cell.tabIndex = -1;
          cell.focus({ preventScroll: true });
        }
      });
    } else {
      row.querySelector('.action').textContent = '—';
    }
    row.querySelector('.location').textContent = roll.location;
    const status = row.querySelector('.status span');
    status.textContent = roll.available ? 'Available' : 'Allocated';
    status.classList.add(roll.available ? 'available' : 'allocated');
    row.querySelector('.scale').style.setProperty('--length', (100 * roll.dm / maxLength) + '%');
    return row;
  }

  function updateList() {
    let total = 0;
    for (const roll of selection.values()) total += roll.dm;
    const description = rollCount(selection.size) + ' · ' + metres(total);
    document.getElementById('list-total').textContent = description;
    document.getElementById('panel-total').textContent = description;

    for (const button of results.querySelectorAll('.add')) {
      const added = selection.has(button.value);
      button.disabled = added;
      button.querySelector('span').textContent = added ? 'Added' : 'Add';
      button.setAttribute('aria-label', added
        ? 'Added ' + button.value + ' to pull list'
        : 'Add ' + button.value + ' to pull list');
    }

    const available = matches.filter(roll => roll.available);
    const remaining = available.filter(roll => !selection.has(roll.id)).length;
    addAll.disabled = !remaining;
    document.getElementById('bulk-count').textContent = remaining ? ' (' + remaining + ')' : '';
    const label = remaining ? 'Add all available' : available.length ? 'All available added' : 'No available rolls';
    document.getElementById('bulk-label').textContent = label;
    addAll.setAttribute('aria-label', remaining
      ? 'Add all available to pull list, ' + rollCount(remaining) + ' from these results'
      : label);
    if (panel.open) renderList();
    return description;
  }

  function addRolls(candidates) {
    const before = selection.size;
    for (const roll of candidates) {
      if (roll.available) selection.set(roll.id, roll);
    }
    const added = selection.size - before;
    const description = updateList();
    if (added && !panel.open) {
      document.getElementById('list-update').textContent =
        rollCount(added) + ' added to pull list. ' + description + ' in total.';
    }
  }

  function removeRoll(roll, index) {
    selection.delete(roll.id);
    updateList();
    const buttons = shelves.querySelectorAll('.remove');
    (buttons[index] || buttons[index - 1] || back).focus();
  }

  function renderList() {
    clearList.hidden = !selection.size;
    document.getElementById('empty-list').hidden = selection.size > 0;
    undo.hidden = !cleared.length;

    // Keep rolls on the same shelf together, independent of the stock sort.
    const sorted = [...selection.values()].sort((a, b) =>
      a.location.localeCompare(b.location, 'en-GB', { numeric: true }) || a.id.localeCompare(b.id, 'en-GB')
    );
    const groups = new Map();
    sorted.forEach((roll, index) => {
      if (!groups.has(roll.location)) {
        const group = shelfTemplate.content.firstElementChild.cloneNode(true);
        group.querySelector('h3 span').textContent = roll.location;
        groups.set(roll.location, group);
      }
      const item = fabricRow(roll, listTemplate);
      const remove = item.querySelector('.remove');
      remove.setAttribute('aria-label', 'Remove ' + roll.id + ' from pull list');
      remove.title = 'Remove ' + roll.id;
      remove.addEventListener('click', () => removeRoll(roll, index));
      groups.get(roll.location).querySelector('ul').append(item);
    });
    shelves.replaceChildren(...groups.values());
  }

  addAll.addEventListener('click', event => {
    addRolls(matches);
    if (event.detail === 0) openList.focus({ preventScroll: true });
  });
  openList.addEventListener('click', () => {
    cleared = [];
    renderList();
    panel.showModal();
    panel.querySelector('.panel-body').scrollTop = 0;
  });
  document.getElementById('close-list').addEventListener('click', () => panel.close());
  back.addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) panel.close();
  });
  panel.addEventListener('close', () => {
    if (panel.open) return;
    cleared = [];
    shelves.replaceChildren();
    document.getElementById('list-update').textContent = '';
  });
  clearList.addEventListener('click', () => {
    cleared = [...selection.values()];
    selection.clear();
    updateList();
    undo.focus();
  });
  undo.addEventListener('click', () => {
    const previous = cleared;
    cleared = [];
    addRolls(previous);
    shelves.querySelector('.remove').focus();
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
    updateList();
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
    if (panel.open || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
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
