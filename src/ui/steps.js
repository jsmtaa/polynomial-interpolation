// Renders path steps 2–6 from a fit result: equations, matrix, elimination,
// back substitution, polynomial and graph. Steps carry data; the sentences are written here.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const { el, text, isNegative, withoutSign, number, tag, sup, sum, matrix } = PCF.ui;
  const $ = id => document.getElementById(id);

  // Unknowns a, b, c, … with a on the highest power (slides). MAX_POINTS keeps this ≤ 26.
  const unknown = j => el('var', null, String.fromCharCode(97 + j));

  // x, x², x³ … as nodes; nothing for x⁰.
  function xPower(k) {
    if (k === 0) return [];
    return k === 1 ? [el('var', null, 'x')] : [el('var', null, 'x'), sup(k)];
  }

  function line(className, ...parts) {
    const node = el('div', className);
    node.append(...parts);
    return node;
  }

  // "a(4)³ + b(4)² + c(4) + d": the point substituted into P(x), before multiplying out.
  function substituted(xText, n) {
    const out = document.createDocumentFragment();
    for (let j = 0; j < n; j++) {
      const k = n - 1 - j;
      if (j > 0) out.append(el('span', 'op', ' + '));
      out.append(unknown(j));
      if (k > 0) {
        out.append('(', number(xText), ')');
        if (k > 1) out.append(sup(k));
      }
    }
    return out;
  }

  function renderSubstitution(result) {
    const n = result.coeffs.length;
    const general = document.createDocumentFragment();
    for (let j = 0; j < n; j++) {
      if (j > 0) general.append(el('span', 'op', ' + '));
      general.append(unknown(j), ...xPower(n - 1 - j));
    }
    const box = $('substitution');
    box.replaceChildren(line('math general', 'P(', el('var', null, 'x'), ') = ', general));

    const list = el('ol', 'equations');
    result.substitution.forEach((s, i) => {
      const item = el('li', 'equation-row');
      item.dataset.point = i;
      const yText = text(s.y);
      item.append(
        tag('P', i, i),
        line('math point', '(', number(text(s.x)), ', ', number(yText), ')'),
        line('math', substituted(text(s.x), n), ' = ', number(yText)),
        el('span', 'arrow', '→'),
        line('math', sum(s.row.map(text), j => [unknown(j)]), ' = ', number(yText))
      );
      list.append(item);
    });
    box.append(list);
  }

  // [A | y] or [A | I]: the bar always sits after the n columns of A.
  function augmentedMatrix(m, rowPoints, extra) {
    return matrix(m.map(r => r.map(text)), Object.assign({ bar: m.length, rowPoints }, extra));
  }

  // Margin note "R2 ← R2 − 3·R1" (1-based row numbers).
  function opNote(op) {
    const f = text(op.factor);
    const note = document.createDocumentFragment();
    note.append(`R${op.target + 1} ← R${op.target + 1}`, el('span', 'op', isNegative(f) ? ' + ' : ' − '));
    if (withoutSign(f) !== '1') note.append(number(withoutSign(f)), '·');
    note.append(`R${op.source + 1}`);
    return note;
  }

  // Stepper panels for a list of Step objects (Gaussian elimination or Gauss–Jordan).
  // Panels are built only when shown (see stepper.js). rowPoints[i] = the point whose
  // equation sits in row i; it changes only on swaps. Returns the final rowPoints too.
  function stepPanels(steps, rowPoints, gaussJordan) {
    const shownSteps = [];
    steps.forEach(step => {
      if (step.type === 'swap') {
        const [i, j] = step.rows;
        rowPoints = rowPoints.slice();
        [rowPoints[i], rowPoints[j]] = [rowPoints[j], rowPoints[i]];
      }
      // Elimination's starting [A | y] is already shown in path step 3.
      if (step.matrix && (gaussJordan || step.type !== 'augmented')) shownSteps.push({ step, rowPoints });
    });

    function build(k) {
      const { step, rowPoints: rp } = shownSteps[k];
      let caption = '';
      const extra = {};
      if (step.type === 'augmented') {
        caption = 'Start with [A | I]: A on the left, the identity matrix I on the right.';
      } else if (step.type === 'swap') {
        const [i, j] = step.rows;
        caption = `The pivot position in R${i + 1} holds 0, so swap R${i + 1} and R${j + 1}.`;
        extra.changed = new Set([i, j]);
        extra.notes = { [i]: `R${i + 1} ↔ R${j + 1}`, [j]: `R${i + 1} ↔ R${j + 1}` };
      } else if (step.type === 'scale') {
        const i = step.row;
        caption = `Divide R${i + 1} by its pivot so the pivot becomes 1.`;
        const note = document.createDocumentFragment();
        note.append(`R${i + 1} ← `, number(text(step.factor)), `·R${i + 1}`);
        extra.changed = new Set([i]);
        extra.notes = { [i]: note };
        extra.pivot = [i, i];
      } else if (step.type === 'eliminate') {
        const [r, c] = step.pivot;
        caption = gaussJordan
          ? `Pivot in R${r + 1}. Subtract multiples of R${r + 1} to make every other entry in column ${c + 1} zero.`
          : `Pivot: column ${c + 1} of R${r + 1}. Subtract multiples of R${r + 1} to make every entry below it zero.`;
        extra.pivot = step.pivot;
        extra.changed = new Set(step.ops.map(op => op.target));
        extra.notes = {};
        step.ops.forEach(op => { extra.notes[op.target] = opNote(op); });
      } else if (step.type === 'triangular') {
        caption = 'Every entry below the diagonal is now zero: the matrix is upper triangular.';
      } else if (step.type === 'identity') {
        caption = 'The left side is now I, so the right side is A⁻¹.';
      }
      const panel = el('div', 'step-panel');
      panel.append(el('p', 'caption', caption), augmentedMatrix(step.matrix, rp, extra));
      return panel;
    }

    return { count: shownSteps.length, build, rowPoints };
  }

  function renderElimination(result) {
    const heads = [...result.coeffs.map((_, j) => String.fromCharCode(97 + j)), 'y'];
    const start = result.substitution.map((_, i) => i);
    $('matrixForm').replaceChildren(augmentedMatrix(result.elimination[0].matrix, start, { heads }));
    const panels = stepPanels(result.elimination, start, false);
    PCF.ui.stepper($('elimination'), panels.count, panels.build);   // always holds 'triangular'
    return panels.rowPoints;
  }

  // "c = (1 − 2d) ÷ 4 = 29/20", for each unknown from the last row up.
  // rowPoints: the point behind each row of the triangular matrix; row i solves unknown i.
  function renderBack(result, rowPoints) {
    const back = result.elimination.find(s => s.type === 'back');
    const list = el('ol', 'back-lines');
    back.lines.forEach(l => {
      const item = el('li', 'math');
      item.dataset.point = rowPoints[l.unknown];
      item.append(unknown(l.unknown), ' = ');
      const terms = l.terms.filter(t => text(t.coef) !== '0');
      const diag = text(l.diag);
      if (terms.length || diag !== '1') {
        const expr = document.createDocumentFragment();
        expr.append(number(text(l.rhs)));
        terms.forEach(t => {
          const c = text(t.coef);
          expr.append(el('span', 'op', isNegative(c) ? ' + ' : ' − '));
          if (withoutSign(c) !== '1') expr.append(number(withoutSign(c)));
          expr.append(unknown(t.unknown));
        });
        if (diag !== '1') {
          item.append(...(terms.length ? ['(', expr, ')'] : [expr]), el('span', 'op', ' ÷ '), number(diag));
        } else {
          item.append(expr);
        }
        item.append(' = ');
      }
      const value = el('strong');
      value.append(number(text(l.value)));
      item.append(value);
      list.append(item);
    });
    $('backSubstitution').replaceChildren(list);
  }

  function renderEquation(result) {
    const n = result.coeffs.length;
    $('equation').classList.toggle('long', n > 6);   // smaller type keeps long equations readable
    $('equation').replaceChildren(
      el('var', null, 'y'), ' = ',
      sum(result.coeffs.map(text), j => (n - 1 - j === 0 ? null : xPower(n - 1 - j)))
    );
  }

  // Hidden section (D-006): A⁻¹ by Gauss–Jordan, computed only when opened.
  function renderInverse(result) {
    const inv = result.inverse();   // memoized by PCF.fit, so redrawing is cheap
    const panels = stepPanels(inv.steps, result.substitution.map((_, i) => i), true);
    PCF.ui.stepper($('inverseSteps'), panels.count, panels.build);

    const values = el('ol', 'back-lines');
    inv.coeffsViaInverse.forEach((c, j) => {
      const item = el('li', 'math');
      const value = el('strong');
      value.append(number(text(c)));
      item.append(unknown(j), ' = ', value);
      values.append(item);
    });
    const same = inv.coeffsViaInverse.every((c, j) => c.equals(result.coeffs[j]));
    $('inverseResult').replaceChildren(
      el('h3', null, 'A⁻¹'),
      matrix(inv.inverse.map(r => r.map(text)), {}),
      el('h3', null, 'x = A⁻¹y'),
      values,
      el('p', 'caption', same
        ? 'These are exactly the coefficients found by elimination.'
        : 'These differ from the coefficients found by elimination.')
    );
  }

  // Everything that shows numbers; redrawn as-is when the number switch changes.
  let shown = null;
  function drawNumbers() {
    renderSubstitution(shown);
    renderBack(shown, renderElimination(shown));
    renderEquation(shown);
    if ($('inverse').open) renderInverse(shown);
    drawChecks();
  }

  // Check 8 uses the inverse only if it has already been computed (D-006).
  function drawChecks() {
    $('step-check').hidden = false;
    const computed = $('inverseSteps').childElementCount > 0;
    PCF.ui.renderChecks(shown, computed ? shown.inverse().checks : null, runInverseCheck);
  }

  // The "Run the inverse check" button: opening the section computes the inverse.
  let focusCheckAfter = false;
  function runInverseCheck() {
    focusCheckAfter = true;
    $('inverse').open = true;
  }

  // Computing A⁻¹ can take a second at 25 points, so say so first and let the page paint.
  $('inverse').addEventListener('toggle', () => {
    if (!$('inverse').open || !shown || $('inverseSteps').childElementCount) return;
    $('inverseStatus').textContent = 'Computing the inverse…';
    setTimeout(() => {
      renderInverse(shown);
      $('inverseStatus').textContent = '';
      drawChecks();
      if (focusCheckAfter) $('check-inverse').focus();   // the button is gone; keep focus nearby
      focusCheckAfter = false;
    }, 30);
  });

  // points: [{ x, y }] numbers; curve: sampled [{ x, y }] for the graph;
  // xLabels: optional x → label (market months) for the graph's x-axis.
  function renderSteps(points, result, curve, xLabels) {
    ['step-equations', 'step-matrix', 'step-elimination', 'step-back', 'step-result', 'topbar']
      .forEach(id => { $(id).hidden = false; });
    document.querySelector('.path').classList.add('solved');
    // A new solve starts the steppers at step 1 and closes the inverse (it is per result).
    delete $('elimination').dataset.count;
    delete $('inverseSteps').dataset.count;
    $('inverse').open = false;
    $('inverseSteps').replaceChildren();
    $('inverseResult').replaceChildren();
    shown = result;
    drawNumbers();
    PCF.ui.drawGraph($('chart'), points, curve, xLabels);
  }

  // Number switch: reformat without solving again.
  function redrawNumbers() {
    if (shown) drawNumbers();
  }

  PCF.ui.renderSteps = renderSteps;
  PCF.ui.redrawNumbers = redrawNumbers;
})();
