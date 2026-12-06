// Small building blocks for the page: elements, numbers, point colours, matrices.
// Everything is built with createElement/textContent, never innerHTML, so typed
// values can't inject markup.
(function () {
  'use strict';
  const PCF = globalThis.PCF;

  // Number of colours in the point palette (--p0 … --p6 in styles/main.css).
  const PALETTE_SIZE = 7;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // One place that turns a value into display text, following the number switch:
  // decimals by default (D-025, format per D-008) or fractions, which number() draws stacked.
  // Until M8 the values are floats from legacy-math.js; at M8 this becomes
  // Frac.toDecimal() / Frac.toString().
  function text(v) {
    // shortcut: treats float noise below 1e-12 as 0; goes away with exact Frac at M8.
    if (Math.abs(v) < 1e-12) return '0';
    if (PCF.ui.numberMode === 'fraction') return PCF.legacy.toFractionText(v).replace(/^-/, '−');
    const a = Math.abs(v);
    const s = a < 1e-4 || a >= 1e6
      ? v.toExponential(5).replace(/\.?0+e/, 'e').replace('e+', 'e')   // 1.23457e-5
      : String(Number(v.toPrecision(6)));                              // trims trailing zeros
    return s.replace(/^-/, '−');   // typographic minus for the sign only
  }

  // Sign handling works on the display text, so the UI never does arithmetic on values.
  const isNegative = s => s.startsWith('−');
  const withoutSign = s => (isNegative(s) ? s.slice(1) : s);

  // "p/q" is drawn stacked (numerator over denominator, D-024). A hidden "/" keeps it
  // readable for screen readers.
  function number(s) {
    const slash = s.indexOf('/');
    if (slash < 0) return el('span', 'num', s);
    const wrap = el('span', 'num');
    if (isNegative(s)) wrap.append(el('span', 'sign', '−'));
    const frac = el('span', 'frac');
    frac.append(
      el('span', 'frac-top', withoutSign(s.slice(0, slash))),
      el('span', 'sr-only', '/'),
      el('span', 'frac-bottom', s.slice(slash + 1))
    );
    wrap.append(frac);
    return wrap;
  }

  // Point i (0-based) keeps one colour everywhere; the label is always shown too.
  function tag(prefix, pointIndex, rowNumber) {
    return el('span', 'tag pc-' + (pointIndex % PALETTE_SIZE), prefix + (rowNumber + 1));
  }

  function sup(k) {
    return el('sup', null, String(k));
  }

  // A sum like "−a + b − (1/40)c + d" from coefficient texts and their symbols.
  // symbol(j) returns the nodes written after coefficient j (null for a plain constant).
  // Zero terms are skipped and a coefficient of 1 is not written, as by hand.
  function sum(coefTexts, symbol) {
    const out = document.createDocumentFragment();
    let first = true;
    coefTexts.forEach((c, j) => {
      if (c === '0') return;
      const sym = symbol(j);
      const neg = isNegative(c);
      if (!first) out.append(el('span', 'op', neg ? ' − ' : ' + '));
      else if (neg) out.append(el('span', 'op', '−'));
      const abs = withoutSign(c);
      const term = el('span', 'term');   // keeps "0.525x²" together when the line wraps
      if (abs !== '1' || !sym) term.append(number(abs));
      if (sym) term.append(...sym);
      out.append(term);
      first = false;
    });
    if (first) out.append(number('0'));
    return out;
  }

  // Bracketed matrix (D-024). opts:
  //   bar        column index where the augmented bar goes (e.g. n for [A | y])
  //   rowPoints  point index behind each row, for the row tag colours
  //   heads      optional column headings shown above the brackets
  //   pivot      [r, c] cell to circle
  //   changed    Set of row indexes to highlight
  //   notes      { row: Node } margin notes beside rows
  function matrix(rows, opts) {
    const n = rows.length;
    const k = rows[0].length;
    const top = opts.heads ? 2 : 1;   // first grid row of the matrix body
    const grid = el('div', 'matrix');
    grid.setAttribute('role', 'table');
    grid.style.gridTemplateColumns = `auto 0.6em repeat(${k}, auto) 0.6em auto`;

    // Each row is a display:contents wrapper (for the table roles) whose children are
    // placed on the grid directly.
    const addRow = () => {
      const row = el('div', 'matrix-row');
      row.setAttribute('role', 'row');
      grid.append(row);
      return row;
    };
    const place = (parent, node, gridRow, gridCol, role) => {
      node.style.gridRow = String(gridRow);
      node.style.gridColumn = String(gridCol);
      if (role) node.setAttribute('role', role);
      parent.append(node);
    };

    if (opts.heads) {
      const headRow = addRow();
      opts.heads.forEach((h, j) => {
        place(headRow, el('span', 'matrix-head' + (j === opts.bar ? ' aug' : ''), h), 1, j + 3, 'columnheader');
      });
    }

    rows.forEach((values, i) => {
      const r = top + i;
      const row = addRow();
      row.dataset.point = opts.rowPoints[i];   // for hover tracing; follows the point through swaps
      const changed = opts.changed && opts.changed.has(i);
      place(row, tag('R', opts.rowPoints[i], i), r, 1, 'rowheader');
      values.forEach((v, j) => {
        const cell = el('span', 'cell' + (j === opts.bar ? ' aug' : '') + (changed ? ' changed' : ''));
        const num = number(v);
        if (opts.pivot && opts.pivot[0] === i && opts.pivot[1] === j) {
          num.classList.add('pivot');
          num.title = 'pivot';
        }
        cell.append(num);
        place(row, cell, r, j + 3, 'cell');
      });
      if (opts.notes && opts.notes[i]) {
        const note = el('span', 'margin-note');
        note.append(opts.notes[i]);
        place(row, note, r, k + 4, 'cell');
      }
    });

    // The two brackets span every body row.
    ['open', 'close'].forEach((side, s) => {
      const b = el('span', 'bracket ' + side);
      b.setAttribute('aria-hidden', 'true');
      b.style.gridRow = `${top} / ${top + n}`;
      b.style.gridColumn = String(s === 0 ? 2 : k + 3);
      grid.append(b);
    });

    const scroll = el('div', 'matrix-scroll');
    scroll.append(grid);
    return scroll;
  }

  PCF.ui = PCF.ui || {};
  PCF.ui.numberMode = 'decimal';   // 'decimal' | 'fraction', set by the number switch
  Object.assign(PCF.ui, { PALETTE_SIZE, el, text, isNegative, withoutSign, number, tag, sup, sum, matrix });
})();
