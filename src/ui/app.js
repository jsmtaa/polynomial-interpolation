// Step 1 (the point table and input modes) and the Solve button.
// Until M8 this solves with the temporary src/ui/legacy-math.js.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const { el, tag } = PCF.ui;
  const $ = id => document.getElementById(id);
  const MAX_POINTS = PCF.config.MAX_POINTS;

  function showError(message) {
    $('inputError').textContent = message || '';
  }

  function addRow(x, y) {
    const rows = $('pointRows');
    if (rows.rows.length >= MAX_POINTS) {
      showError(`At most ${MAX_POINTS} points are allowed.`);
      return;
    }
    const tr = el('tr');
    const label = el('th');
    label.scope = 'row';
    const xInput = el('input', 'px');
    const yInput = el('input', 'py');
    [xInput, yInput].forEach(input => {
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
    });
    xInput.value = x === undefined ? '' : String(x);
    yInput.value = y === undefined ? '' : String(y);
    const remove = el('button', 'remove', '×');
    remove.type = 'button';
    remove.addEventListener('click', () => { tr.remove(); renumber(); });

    const cells = [el('td'), el('td'), el('td')];
    cells[0].append(xInput);
    cells[1].append(yInput);
    cells[2].append(remove);
    tr.append(label, ...cells);
    rows.append(tr);
    renumber();
  }

  // Labels, colours and accessible names follow the row's position.
  function renumber() {
    [...$('pointRows').rows].forEach((tr, i) => {
      tr.dataset.point = i;
      tr.cells[0].replaceChildren(tag('P', i, i));
      tr.querySelector('.px').setAttribute('aria-label', `x of point ${i + 1}`);
      tr.querySelector('.py').setAttribute('aria-label', `y of point ${i + 1}`);
      tr.querySelector('.remove').setAttribute('aria-label', `Remove point ${i + 1}`);
    });
  }

  function setPoints(points) {
    $('pointRows').replaceChildren();
    points.forEach(p => addRow(p.x, p.y));
  }

  // Empty or non-numeric text becomes NaN, which validatePoints rejects.
  function readPoints() {
    const toNumber = s => (s.trim() === '' ? NaN : Number(s));
    return [...$('pointRows').rows].map(tr => ({
      x: toNumber(tr.querySelector('.px').value),
      y: toNumber(tr.querySelector('.py').value),
    }));
  }

  function solve() {
    const points = readPoints();
    const error = PCF.legacy.validatePoints(points);
    showError(error);
    if (error) return;
    try {
      const result = PCF.legacy.fitPolynomial(points);
      const xs = points.map(p => p.x);
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      const pad = (hi - lo || 2) * 0.1;   // a little room left and right of the points
      PCF.ui.renderSteps(points, result, PCF.legacy.sample(result.coeffs, lo - pad, hi + pad, 300));
    } catch (e) {
      showError(e.message);
    }
  }

  document.querySelectorAll('input[name=mode]').forEach(radio => {
    radio.addEventListener('change', () => {
      $('randomControls').hidden = radio.value !== 'random';
      $('marketControls').hidden = radio.value !== 'market';
    });
  });
  $('randomCount').max = MAX_POINTS;
  $('addRowBtn').addEventListener('click', () => addRow());
  $('solveBtn').addEventListener('click', solve);
  $('generateBtn').addEventListener('click', () => {
    const n = Number($('randomCount').value);
    if (!(Number.isInteger(n) && n >= 1 && n <= MAX_POINTS)) {
      showError(`Pick between 1 and ${MAX_POINTS} points.`);
      return;
    }
    showError('');
    setPoints(PCF.legacy.randomPoints(n));
  });
  // Number switch (D-025, D-026): reformats every number without solving again.
  const switchButtons = document.querySelectorAll('.number-switch button');
  switchButtons.forEach(button => {
    button.addEventListener('click', () => {
      PCF.ui.numberMode = button.dataset.mode;
      switchButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      PCF.ui.redrawNumbers();
    });
  });
  $('loadMarketBtn').addEventListener('click', () => {
    const data = PCF.legacy.marketSample;
    $('marketInfo').textContent = data.label;
    setPoints(data.points);
  });

  // Start with the slide example so the whole path is visible right away.
  setPoints([{ x: -1, y: 0 }, { x: 0, y: 2 }, { x: 4, y: 1 }, { x: 2, y: 3 }]);
  solve();
})();
