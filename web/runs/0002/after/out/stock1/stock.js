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

  const bulk = document.getElementById('add-matches');
  const matchCount = document.getElementById('match-count');
  const openPull = document.getElementById('open-pull');
  const pullCount = document.getElementById('pull-count');
  const pull = document.getElementById('pull');
  const pullTotal = document.getElementById('pull-total');
  const pullItems = document.getElementById('pull-items');
  const pullTemplate = document.getElementById('pull-row');
  const pullEmpty = document.getElementById('pull-empty');
  const clearPull = document.getElementById('clear-pull');
  const undoClear = document.getElementById('undo-clear');
  const back = document.getElementById('back-to-results');

  // A roll can appear in several searches. Its ID belongs in the list only once.
  const pullList = new Map();
  let matches = [];
  let cleared = [];

  // Keep the visual scale constant as the set of matches changes.
  const maxLength = Math.max(...rolls.map(roll => roll.dm));
  const metres = dm => (dm / 10).toFixed(1) + ' m';
  const normalise = value => value.toLowerCase().replace(/[\s/\u2010-\u2015-]+/g, '');
  const searchIndex = new Map(rolls.map(roll => [
    roll.id, [roll.fabric, roll.colour, roll.id, roll.location].map(normalise)
  ]));

  const describe = roll => roll.id + ', ' + roll.fabric + ', ' + roll.colour;

  function fillDetails(row, roll) {
    const swatch = row.querySelector('.swatch');
    swatch.classList.add(roll.weave);
    swatch.style.setProperty('--dye', roll.dye);
    row.querySelector('.name').textContent = roll.fabric;
    row.querySelector('.colour').textContent = roll.colour;
    row.querySelector('.roll-id').textContent = roll.id;
    row.querySelector('.location').textContent = roll.location;
    row.querySelector('.quantity').textContent = metres(roll.dm);
  }

  function renderRoll(roll) {
    const row = template.content.firstElementChild.cloneNode(true);
    fillDetails(row, roll);
    const status = row.querySelector('.status span');
    status.textContent = roll.available ? 'Available' : 'Allocated';
    status.classList.add(roll.available ? 'available' : 'allocated');
    row.querySelector('.scale').style.setProperty('--length', (100 * roll.dm / maxLength) + '%');
    const button = row.querySelector('.add-roll');
    if (roll.available) {
      button.dataset.id = roll.id;
      button.dataset.label = describe(roll);
      button.addEventListener('click', () => addRolls([roll]));
    } else {
      button.remove();
    }
    return row;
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
    updateActions();
    empty.hidden = matches.length > 0;
    inventory.hidden = !matches.length;
    hint.textContent = onlyAvailable.checked
      ? 'Turn off “Available only” to include allocated rolls, or change your search.'
      : 'Try another fabric, colour, roll ID or location.';
  }

  function eligible(roll) {
    return roll.available && !pullList.has(roll.id);
  }

  // Keep the active button in place after adding so Tab continues down the ledger.
  function setInactive(button, inactive) {
    button.setAttribute('aria-disabled', String(inactive));
    button.tabIndex = inactive ? -1 : 0;
  }

  function updateActions() {
    const available = matches.filter(roll => roll.available).length;
    const count = matches.filter(eligible).length;
    setInactive(bulk, !count);
    if (!matches.length) matchCount.textContent = 'No matching rolls';
    else if (!available) matchCount.textContent = 'None in results';
    else if (!count) matchCount.textContent = available === 1 ? 'Already on list' : 'All ' + available + ' on list';
    else matchCount.textContent = count + (count < available ? ' more in results' : ' in these results');

    for (const button of results.querySelectorAll('.add-roll')) {
      const { id, label } = button.dataset;
      const added = pullList.has(id);
      setInactive(button, added);
      button.querySelector('span').textContent = added ? 'On list' : 'Add';
      button.querySelector('path').setAttribute('d', added ? 'm4 12 5 5L20 6' : 'M5 12h14M12 5v14');
      button.setAttribute('aria-label', added ? 'On list, ' + label : 'Add ' + label + ' to pull list');
    }
  }

  function updateTotals() {
    const dm = [...pullList.values()].reduce((sum, roll) => sum + roll.dm, 0);
    const count = pullList.size + (pullList.size === 1 ? ' roll' : ' rolls');
    pullCount.textContent = count + ' · ' + metres(dm);
    pullTotal.textContent = pullCount.textContent + ' total';
    pullItems.hidden = !pullList.size;
    pullEmpty.hidden = !!pullList.size;
    clearPull.hidden = !pullList.size;
    undoClear.hidden = !cleared.length;
  }

  function addRolls(rollsToAdd) {
    const additions = rollsToAdd.filter(eligible);
    if (!additions.length) return;
    for (const roll of additions) pullList.set(roll.id, roll);
    const added = additions.length === 1 ? additions[0].id : additions.length + ' rolls';
    changedList('Added ' + added + ' to pull list.');
  }

  function changedList(message) {
    updateActions();
    updateTotals();
    // Only the modal's own status is available while the background is inert.
    const status = document.getElementById(pull.open ? 'removed' : 'added');
    status.textContent = message + ' ' + pullTotal.textContent;
  }

  function renderPullRow(roll) {
    const item = pullTemplate.content.firstElementChild.cloneNode(true);
    fillDetails(item, roll);
    const remove = item.querySelector('button');
    remove.setAttribute('aria-label', 'Remove ' + describe(roll) + ' from pull list');
    remove.addEventListener('click', () => {
      const neighbour = item.nextElementSibling || item.previousElementSibling;
      item.remove();
      pullList.delete(roll.id);
      changedList('Removed ' + roll.id + '.');
      (neighbour ? neighbour.querySelector('button') : back).focus();
    });
    return item;
  }

  function showItems() {
    const byShelf = [...pullList.values()].sort((a, b) =>
      a.location.localeCompare(b.location, 'en-GB', { numeric: true }) || a.id.localeCompare(b.id, 'en-GB')
    );
    pullItems.replaceChildren(...byShelf.map(renderPullRow));
  }

  bulk.addEventListener('click', () => addRolls(matches));
  openPull.addEventListener('click', () => {
    showItems();
    openPull.focus({ preventScroll: true });
    pull.showModal();
    pullItems.parentElement.scrollTop = 0;
  });
  clearPull.addEventListener('click', () => {
    cleared = [...pullList.values()];
    pullList.clear();
    pullItems.replaceChildren();
    changedList('List cleared.');
    undoClear.focus();
  });
  undoClear.addEventListener('click', () => {
    for (const roll of cleared) pullList.set(roll.id, roll);
    cleared = [];
    showItems();
    changedList('List restored.');
    clearPull.focus();
  });
  pull.addEventListener('close', () => {
    if (pull.open) return;
    pullItems.replaceChildren();
    document.getElementById('removed').textContent = '';
    document.getElementById('added').textContent = '';
    cleared = [];
    undoClear.hidden = true;
  });
  back.addEventListener('click', () => pull.close());
  document.getElementById('close-pull').addEventListener('click', () => pull.close());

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
    if (pull.open || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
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
  updateTotals();
})();
