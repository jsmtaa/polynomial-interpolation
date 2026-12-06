// PCF.matrix: the matrix steps of the slides, done in exact fractions (D-003).
// Each function returns its answer plus a list of Step objects (data, not text)
// that the UI turns into sentences. See ARCHITECTURE "API contract".
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const Frac = PCF.Frac;
  const ZERO = Frac.of(0);
  const ONE = Frac.of(1);

  // Steps keep a copy of the matrix at that moment. Copying the rows is enough
  // because Frac values are immutable.
  function snapshot(M) {
    return M.map((row) => row.slice());
  }

  // Row i = [xᵢ^(n−1), …, xᵢ², xᵢ, 1]: highest power first, as on the slides, so the
  // unknowns a, b, c, … come out with a multiplying the highest power.
  function vandermonde(xs) {
    const n = xs.length;
    return xs.map((x) => {
      const row = [];
      let power = ONE;
      for (let k = 0; k < n; k++) {
        row.unshift(power);
        power = power.mul(x);
      }
      return row;
    });
  }

  // D-004: swap only when the pivot is exactly zero, taking the first row below with a
  // nonzero entry. Partial pivoting (largest entry) only reduces float rounding, which
  // exact fractions don't have, so this keeps the steps the same as solving by hand.
  // Works on M in place and returns the swap step, or null if no swap was needed.
  function pivotIfZero(M, col) {
    if (!M[col][col].isZero()) return null;
    for (let r = col + 1; r < M.length; r++) {
      if (!M[r][col].isZero()) {
        [M[col], M[r]] = [M[r], M[col]];
        return { type: 'swap', rows: [col, r], matrix: snapshot(M) };
      }
    }
    throw new Error('The matrix is singular: column ' + (col + 1) + ' has no nonzero pivot. Are two x-values equal?');
  }

  // row[target] ← row[target] − factor · row[source]
  function subtractRow(M, target, source, factor) {
    M[target] = M[target].map((v, k) => v.sub(factor.mul(M[source][k])));
  }

  function gaussianEliminate(A, y) {
    const n = A.length;
    const M = A.map((row, i) => [...row, y[i]]);
    const steps = [{ type: 'augmented', matrix: snapshot(M) }];

    // Forward elimination: make every entry below the diagonal zero.
    for (let col = 0; col < n; col++) {
      const swap = pivotIfZero(M, col);
      if (swap) steps.push(swap);

      const ops = [];
      for (let r = col + 1; r < n; r++) {
        if (M[r][col].isZero()) continue; // already zero, nothing to do
        const factor = M[r][col].div(M[col][col]);
        subtractRow(M, r, col, factor);
        ops.push({ target: r, source: col, factor });
      }
      if (ops.length) steps.push({ type: 'eliminate', pivot: [col, col], ops, matrix: snapshot(M) });
    }
    steps.push({ type: 'triangular', matrix: snapshot(M) });

    // Back substitution, last row first: unknown_i = (rhs − Σ coef·unknown_j) / diag.
    // Zero coefficients are left out of `terms` because they add nothing.
    const coeffs = new Array(n);
    const lines = [];
    for (let i = n - 1; i >= 0; i--) {
      const rhs = M[i][n];
      const terms = [];
      let sum = rhs;
      for (let j = i + 1; j < n; j++) {
        if (M[i][j].isZero()) continue;
        terms.push({ coef: M[i][j], unknown: j });
        sum = sum.sub(M[i][j].mul(coeffs[j]));
      }
      coeffs[i] = sum.div(M[i][i]);
      lines.push({ unknown: i, rhs, terms, diag: M[i][i], value: coeffs[i] });
    }
    steps.push({ type: 'back', lines });

    return { coeffs, steps };
  }

  // Gauss–Jordan on [A | I]: when the left half becomes I, the right half is A⁻¹,
  // because the same row operations that turn A into I turn I into A⁻¹.
  // Per column: swap if the pivot is zero (D-004), scale the pivot row so the pivot
  // is 1, then clear the column in every other row, above and below.
  function gaussJordanInverse(A) {
    const n = A.length;
    const M = A.map((row, i) => [...row, ...A.map((_, j) => (i === j ? ONE : ZERO))]);
    const steps = [{ type: 'augmented', matrix: snapshot(M) }];

    for (let col = 0; col < n; col++) {
      const swap = pivotIfZero(M, col);
      if (swap) steps.push(swap);

      // row[col] ← factor · row[col], with factor = 1 / pivot.
      if (!M[col][col].equals(ONE)) {
        const factor = ONE.div(M[col][col]);
        M[col] = M[col].map((v) => v.mul(factor));
        steps.push({ type: 'scale', row: col, factor, matrix: snapshot(M) });
      }

      const ops = [];
      for (let r = 0; r < n; r++) {
        if (r === col || M[r][col].isZero()) continue;
        const factor = M[r][col]; // the pivot is 1, so no division is needed
        subtractRow(M, r, col, factor);
        ops.push({ target: r, source: col, factor });
      }
      if (ops.length) steps.push({ type: 'eliminate', pivot: [col, col], ops, matrix: snapshot(M) });
    }
    steps.push({ type: 'identity', matrix: snapshot(M) });

    return { inverse: M.map((row) => row.slice(n)), steps };
  }

  PCF.matrix = { vandermonde, gaussianEliminate, gaussJordanInverse };
})();
