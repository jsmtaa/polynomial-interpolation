// Step 7, the verification checklist (D-029, SPEC §6), and its summary next to the answer.
// Checks carry data (pass, per-point items); the sentences are written here.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const { el, text, number, tag } = PCF.ui;
  const $ = id => document.getElementById(id);

  // Icon and word together, so the result never depends on colour alone.
  function mark(state) {
    const labels = { pass: ['✓', 'Pass'], fail: ['✗', 'Fail'], 'not-run': ['–', 'Not run'] };
    const [icon, word] = labels[state];
    const m = el('span', 'mark ' + state);
    const i = el('span', 'mark-icon', icon);
    i.setAttribute('aria-hidden', 'true');
    m.append(i, word);
    return m;
  }

  function sentence(id, n) {
    return {
      inputs: `${n} point${n === 1 ? '' : 's'}, every value an exact number, at most ${PCF.config.MAX_POINTS} points.`,
      'distinct-x': 'No two points share an x-value.',
      vandermonde: 'Every row of A equals [xᵢⁿ⁻¹, …, xᵢ, 1], recomputed from the points.',
      pivots: 'After elimination A is upper triangular and no pivot is zero, so the solution is unique (det A ≠ 0).',
      residual: 'A·c = y exactly, row by row: every residual is 0.',
      'through-points': 'The curve passes exactly through every point: P(xᵢ) = yᵢ.',
      degree: `${n} coefficient${n === 1 ? '' : 's'}, so the degree is ${n - 1}.`,
    }[id];
  }

  // P3: P(4) = 1, y = 1. One line per point, in its colour (traceable).
  function pointLines(check, substitution) {
    const list = el('ul', 'check-items');
    check.items.forEach(item => {
      const li = el('li', 'math');
      li.dataset.point = item.index;
      li.append(
        tag('P', item.index, item.index), ' ',
        'P(', number(text(substitution[item.index].x)), ') = ', number(text(item.got)),
        item.pass ? ', y = ' : ', but y = ', number(text(item.expected)), ' ',
        mark(item.pass ? 'pass' : 'fail')
      );
      list.append(li);
    });
    return list;
  }

  // Rows that failed (matrix rows, residuals); a passing check needs no row list.
  function failedRows(check) {
    const bad = (check.items || []).filter(item => !item.pass).map(item => 'R' + (item.index + 1));
    return bad.length ? el('p', 'check-detail', 'Failed in ' + bad.join(', ') + '.') : null;
  }

  // inverseChecks: inverse().checks once the inverse has been computed, else null.
  function renderChecks(result, inverseChecks, runInverse) {
    const n = result.coeffs.length;
    const list = $('checks');
    list.replaceChildren();
    result.verification.forEach(check => {
      const li = el('li', 'check');
      li.append(mark(check.pass ? 'pass' : 'fail'), el('span', 'check-text', sentence(check.id, n)));
      const detail = check.id === 'through-points' ? pointLines(check, result.substitution) : failedRows(check);
      if (detail) li.append(detail);
      list.append(li);
    });

    // Check 8 (D-006): only when the inverse has been computed.
    const inv = el('li', 'check');
    inv.id = 'check-inverse';
    inv.tabIndex = -1;   // focus lands here after the button runs it
    const invText = 'Inverse cross-check: A·A⁻¹ = I exactly, and A⁻¹y gives the same coefficients as elimination.';
    if (inverseChecks) {
      inv.append(mark(inverseChecks.every(c => c.pass) ? 'pass' : 'fail'), el('span', 'check-text', invText));
    } else {
      const button = el('button', null, 'Run the inverse check');
      button.type = 'button';
      button.addEventListener('click', runInverse);
      inv.append(mark('not-run'), el('span', 'check-text', invText + ' It needs A⁻¹, which is computed only on request.'), button);
    }
    list.append(inv);

    const checks = result.verification.concat(inverseChecks ? [{ pass: inverseChecks.every(c => c.pass) }] : []);
    const passed = checks.filter(c => c.pass).length;
    const all = passed === checks.length;
    const link = el('a', null, `${passed} of ${checks.length} checks passed`);
    link.href = '#step-check';
    $('checkSummary').replaceChildren(mark(all ? 'pass' : 'fail'), ' ', link);
  }

  PCF.ui.renderChecks = renderChecks;
})();
