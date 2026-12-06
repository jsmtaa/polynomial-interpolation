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

  function augmentedMatrix(m, rowPoints, extra) {
    const rows = m.map(r => r.map(text));
    return matrix(rows, Object.assign({ bar: rows[0].length - 1, rowPoints }, extra));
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

  function renderElimination(result) {
    const steps = result.elimination;
    const heads = [...result.coeffs.map((_, j) => String.fromCharCode(97 + j)), 'y'];

    // rowPoints[i] = which point's equation currently sits in row i (changes on swaps).
    let rowPoints = result.substitution.map((_, i) => i);
    $('matrixForm').replaceChildren(augmentedMatrix(steps[0].matrix, rowPoints, { heads }));

    const panels = [];
    steps.forEach(step => {
      const panel = el('div', 'step-panel');
      if (step.type === 'swap') {
        const [i, j] = step.rows;
        rowPoints = rowPoints.slice();
        [rowPoints[i], rowPoints[j]] = [rowPoints[j], rowPoints[i]];
        const notes = { [i]: `R${i + 1} ↔ R${j + 1}`, [j]: `R${i + 1} ↔ R${j + 1}` };
        panel.append(
          el('p', 'caption', `The pivot position in R${i + 1} holds 0, so swap R${i + 1} and R${j + 1}.`),
          augmentedMatrix(step.matrix, rowPoints, { changed: new Set([i, j]), notes })
        );
      } else if (step.type === 'eliminate') {
        const [r, c] = step.pivot;
        const notes = {};
        step.ops.forEach(op => { notes[op.target] = opNote(op); });
        panel.append(
          el('p', 'caption', `Pivot: column ${c + 1} of R${r + 1}. Subtract multiples of R${r + 1} to make every entry below it zero.`),
          augmentedMatrix(step.matrix, rowPoints, {
            pivot: step.pivot, changed: new Set(step.ops.map(op => op.target)), notes,
          })
        );
      } else if (step.type === 'triangular') {
        panel.append(
          el('p', 'caption', 'Every entry below the diagonal is now zero: the matrix is upper triangular.'),
          augmentedMatrix(step.matrix, rowPoints, {})
        );
      } else {
        return;   // 'augmented' is shown in step 3, 'back' in step 5
      }
      panels.push(panel);
    });
    PCF.ui.stepper($('elimination'), panels);   // always holds at least the 'triangular' step
    return rowPoints;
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
    $('equation').replaceChildren(
      el('var', null, 'y'), ' = ',
      sum(result.coeffs.map(text), j => (n - 1 - j === 0 ? null : xPower(n - 1 - j)))
    );
  }

  // Everything that shows numbers; redrawn as-is when the number switch changes.
  let shown = null;
  function drawNumbers() {
    renderSubstitution(shown);
    renderBack(shown, renderElimination(shown));
    renderEquation(shown);
  }

  // points: [{ x, y }] numbers; curve: sampled [{ x, y }] for the graph.
  function renderSteps(points, result, curve) {
    ['step-equations', 'step-matrix', 'step-elimination', 'step-back', 'step-result', 'topbar']
      .forEach(id => { $(id).hidden = false; });
    document.querySelector('.path').classList.add('solved');
    delete $('elimination').dataset.count;   // a new solve starts the stepper at step 1
    shown = result;
    drawNumbers();
    PCF.ui.drawGraph($('chart'), points, curve);
  }

  // Number switch: reformat without solving again.
  function redrawNumbers() {
    if (shown) drawNumbers();
  }

  PCF.ui.renderSteps = renderSteps;
  PCF.ui.redrawNumbers = redrawNumbers;
})();
