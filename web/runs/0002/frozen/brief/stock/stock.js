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

  // Keep the visual scale constant as the set of matches changes.
  const maxLength = Math.max(...rolls.map(roll => roll.dm));
  const metres = dm => (dm / 10).toFixed(1) + ' m';
  const normalise = value => value.toLowerCase().replace(/[\s/\u2010-\u2015-]+/g, '');
  const searchIndex = new Map(rolls.map(roll => [
    roll.id, [roll.fabric, roll.colour, roll.id, roll.location].map(normalise)
  ]));

  function renderRoll(roll) {
    const row = template.content.firstElementChild.cloneNode(true);
    const swatch = row.querySelector('.swatch');
    swatch.classList.add(roll.weave);
    swatch.style.setProperty('--dye', roll.dye);
    row.querySelector('.name').textContent = roll.fabric;
    row.querySelector('.colour').textContent = roll.colour;
    row.querySelector('.roll-id').textContent = roll.id;
    row.querySelector('.location').textContent = roll.location;
    const status = row.querySelector('.status span');
    status.textContent = roll.available ? 'Available' : 'Allocated';
    status.classList.add(roll.available ? 'available' : 'allocated');
    row.querySelector('.quantity').textContent = metres(roll.dm);
    row.querySelector('.scale').style.setProperty('--length', (100 * roll.dm / maxLength) + '%');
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
    const matches = rolls.filter(roll =>
      (!onlyAvailable.checked || roll.available) &&
      terms.every(term => searchIndex.get(roll.id).some(field => field.includes(term)))
    ).sort((a, b) => direction * (a.dm - b.dm) || a.id.localeCompare(b.id, 'en-GB'));

    clearSearch.hidden = !query.value;
    reset.disabled = !query.value && !onlyAvailable.checked && order.value === 'desc';
    heading.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
    order.parentElement.classList.toggle('ascending', direction === 1);
    renderSummary(matches);
    results.replaceChildren(...matches.map(renderRoll));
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
