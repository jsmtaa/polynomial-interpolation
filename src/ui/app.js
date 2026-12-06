// Step 1 (the point table and the three input modes) and the Solve button.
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
      input.type = 'text';   // text, not number: fractions like 1/3 are allowed (D-012)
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

  // Month labels for the graph's x-axis while the market data is in the table (D-015).
  let marketLabels = null;

  // points: [{ x, y }] as strings (typed, market) or Frac (random).
  function setPoints(points) {
    $('pointRows').replaceChildren();
    points.forEach(p => addRow(p.x, p.y));
  }

  function readRows() {
    return [...$('pointRows').rows].map(tr => ({
      x: tr.querySelector('.px').value,
      y: tr.querySelector('.py').value,
    }));
  }

  // "2025-01" → "Jan 2025"
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthName = label => `${MONTHS[Number(label.slice(5, 7)) - 1]} ${label.slice(0, 4)}`;

  function solveNow() {
    const parsed = PCF.validate.parsePoints(readRows());
    showError(parsed.error);
    if (parsed.error) return;
    try {
      const result = PCF.fit.fitPolynomial(parsed.points);
      // Floats only for the graph (D-003, D-010). The curve covers the points' x-range
      // only: no forecasting outside the data (SPEC, out of scope).
      const points = parsed.points.map(p => ({ x: p.x.toNumber(), y: p.y.toNumber() }));
      // Sample each gap between neighbouring x-values on its own, so every input x is
      // itself a sample and the line passes through the centre of every dot (U7).
      const xs = points.map(p => p.x).sort((a, b) => a - b);
      const curve = xs.length === 1 ? points : [];
      for (let i = 1; i < xs.length; i++) {
        const gap = PCF.poly.sample(result.coeffs, xs[i - 1], xs[i], 40);
        curve.push(...(i === 1 ? gap : gap.slice(1)));   // neighbours share their end point
      }
      PCF.ui.renderSteps(points, result, curve, marketLabels);

      const warn = result.degree >= PCF.config.WARN_DEGREE;
      $('degreeWarning').hidden = !warn;
      $('degreeWarning').textContent = warn
        ? `Degree ${result.degree}: at this degree the curve may swing strongly between the points.`
        : '';
    } catch (e) {
      showError(e.message);
    }
  }

  // Solving 25 points takes about a second, so show that it is working and let the page
  // paint before the work starts.
  function solve() {
    $('solveBtn').disabled = true;
    $('solveBtn').textContent = 'Solving…';
    setTimeout(() => {
      solveNow();
      $('solveBtn').disabled = false;
      $('solveBtn').textContent = 'Solve';
    }, 30);
  }

  document.querySelectorAll('input[name=mode]').forEach(radio => {
    radio.addEventListener('change', () => {
      $('randomControls').hidden = radio.value !== 'random';
      $('marketControls').hidden = radio.value !== 'market';
    });
  });

  // Random settings are limited by config (D-028); the inputs show the allowed range.
  const LIMITS = PCF.config.RANDOM_LIMITS;
  $('randomCount').max = LIMITS.maxN;
  ['randomMinX', 'randomMaxX'].forEach(id => { $(id).min = LIMITS.minX; $(id).max = LIMITS.maxX; });
  ['randomMinY', 'randomMaxY'].forEach(id => { $(id).min = LIMITS.minY; $(id).max = LIMITS.maxY; });
  $('randomDecimals').max = LIMITS.maxDecimals;

  $('addRowBtn').addEventListener('click', () => addRow());
  $('solveBtn').addEventListener('click', solve);
  // Any edit means the table is no longer the market data.
  $('pointRows').addEventListener('input', () => { marketLabels = null; });

  $('generateBtn').addEventListener('click', () => {
    const value = id => Number($(id).value);
    try {
      const points = PCF.random.randomPoints({
        n: value('randomCount'),
        minX: value('randomMinX'), maxX: value('randomMaxX'),
        minY: value('randomMinY'), maxY: value('randomMaxY'),
        decimals: value('randomDecimals'),
      });
      marketLabels = null;
      setPoints(points.map(p => ({ x: p.x.toString(), y: p.y.toDecimal(20) })));
      solve();
    } catch (e) {
      showError(e.message);
    }
  });

  $('loadMarketBtn').addEventListener('click', () => {
    const data = PCF.data.market;
    const info = $('marketInfo');
    info.replaceChildren(
      el('strong', null, data.title + (data.isSample ? ' (sample data)' : '')),
      el('br'),
      `${data.points.length} months, ${data.points[0].label} to ${data.points[data.points.length - 1].label}; ` +
        `x = month number, y in ${data.unit}. Source: `
    );
    const link = el('a', null, data.source);
    link.href = data.sourceUrl;
    info.append(link, '.');
    setPoints(data.points);
    marketLabels = new Map(data.points.map(p => [Number(p.x), monthName(p.label)]));
    solve();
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

  // Start with the slide example so the whole path is visible right away.
  setPoints([{ x: '-1', y: '0' }, { x: '0', y: '2' }, { x: '4', y: '1' }, { x: '2', y: '3' }]);
  solveNow();
})();
