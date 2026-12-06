// TEMPORARY (task U1): the float math from the old single-file index.html, kept only so
// the page keeps working until the exact math pipeline lands (task M8). Delete this file
// then and switch src/ui/app.js to PCF.fit.fitPolynomial.
// Steps are emitted in the same shape as the API contract's Step objects, but with
// plain JS numbers instead of Frac, so the rendering code carries over to M8.
(function () {
  'use strict';
  const PCF = globalThis.PCF;

  // Row i = [x_i^(n-1), ..., x_i, 1]: highest power first, as on the slides.
  function vandermonde(xs) {
    const n = xs.length;
    return xs.map(x => xs.map((_, j) => Math.pow(x, n - 1 - j)));
  }

  const snapshot = M => M.map(r => r.slice());

  // Gaussian elimination on [A | y]. Pivoting per D-004: swap only when the pivot is
  // zero, so the steps match solving by hand (the old code used partial pivoting).
  function gaussianEliminate(A, y) {
    const n = A.length;
    const M = A.map((row, i) => [...row, y[i]]);
    const steps = [{ type: 'augmented', matrix: snapshot(M) }];

    for (let col = 0; col < n; col++) {
      let p = col;
      while (p < n && Math.abs(M[p][col]) < 1e-12) p++;
      if (p === n) throw new Error('The matrix is singular (are there duplicate x-values?).');
      if (p !== col) {
        [M[col], M[p]] = [M[p], M[col]];
        steps.push({ type: 'swap', rows: [col, p], matrix: snapshot(M) });
      }
      const ops = [];
      for (let r = col + 1; r < n; r++) {
        const factor = M[r][col] / M[col][col];
        if (factor === 0) continue;
        for (let k = col; k <= n; k++) M[r][k] -= factor * M[col][k];
        M[r][col] = 0;   // exact zero instead of float noise like -1e-17
        ops.push({ target: r, source: col, factor });
      }
      if (ops.length) steps.push({ type: 'eliminate', pivot: [col, col], ops, matrix: snapshot(M) });
    }
    steps.push({ type: 'triangular', matrix: snapshot(M) });

    // Back substitution, last row first: unknown_i = (rhs − Σ coef·unknown_j) / diag
    const coeffs = new Array(n).fill(0);
    const lines = [];
    for (let i = n - 1; i >= 0; i--) {
      let sum = M[i][n];
      const terms = [];
      for (let j = i + 1; j < n; j++) {
        sum -= M[i][j] * coeffs[j];
        terms.push({ coef: M[i][j], unknown: j });
      }
      coeffs[i] = sum / M[i][i];
      lines.push({ unknown: i, rhs: M[i][n], terms, diag: M[i][i], value: coeffs[i] });
    }
    steps.push({ type: 'back', lines });
    return { coeffs, steps };
  }

  // Horner's method, coefficients highest power first.
  function evaluate(c, x) {
    return c.reduce((acc, ci) => acc * x + ci, 0);
  }

  function sample(coeffs, xMin, xMax, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const x = xMin + (xMax - xMin) * i / (count - 1);
      out.push({ x, y: evaluate(coeffs, x) });
    }
    return out;
  }

  // Returns an error sentence, or null if the points are usable.
  function validatePoints(points) {
    const max = PCF.config.MAX_POINTS;
    if (points.length < 1) return 'Enter at least one point.';
    if (points.length > max) return `At most ${max} points are allowed.`;
    const bad = points.findIndex(p => !Number.isFinite(p.x) || !Number.isFinite(p.y));
    if (bad >= 0) return `Point ${bad + 1}: x and y must both be numbers.`;
    const seen = new Set();
    for (const p of points) {
      if (seen.has(p.x)) return `Two points have x = ${p.x}. A function can't have two y-values for one x.`;
      seen.add(p.x);
    }
    return null;
  }

  function fitPolynomial(points) {
    const xs = points.map(p => p.x);
    const A = vandermonde(xs);
    const { coeffs, steps } = gaussianEliminate(A, points.map(p => p.y));
    return {
      degree: points.length - 1,
      coeffs,
      substitution: points.map((p, i) => ({ x: p.x, y: p.y, row: A[i] })),
      elimination: steps,
    };
  }

  // Float → "p/q" text by continued fractions, so the page can already show stacked
  // fractions. The exact Frac.toString() replaces this at M8.
  function toFractionText(v) {
    if (Math.abs(v) < 1e-12) return '0';
    const sign = v < 0 ? '-' : '';
    let x = Math.abs(v), h0 = 1, h1 = 0, k0 = 0, k1 = 1;
    for (let i = 0; i < 20; i++) {
      const a = Math.floor(x);
      [h0, h1] = [a * h0 + h1, h0];
      [k0, k1] = [a * k0 + k1, k0];
      if (Math.abs(h0 / k0 - Math.abs(v)) < 1e-9 * Math.max(1, Math.abs(v)) || x - a < 1e-12) break;
      x = 1 / (x - a);
    }
    return sign + (k0 === 1 ? String(h0) : h0 + '/' + k0);
  }

  // Old random mode (biased shuffle replaced by Fisher–Yates in M7).
  function randomPoints(n) {
    const xs = [];
    for (let x = -10; x <= 10; x++) xs.push(x);
    xs.sort(() => Math.random() - 0.5);
    return xs.slice(0, n).map(x => ({ x, y: Math.round(Math.random() * 200 - 100) / 10 }));
  }

  // Placeholder market data until data/market.js exists (M10).
  const marketSample = {
    label: 'Sample data (placeholder), 5 days',
    points: [{ x: 1, y: 182.5 }, { x: 2, y: 184.1 }, { x: 3, y: 181.9 }, { x: 4, y: 186.3 }, { x: 5, y: 188.0 }],
  };

  PCF.legacy = { fitPolynomial, sample, validatePoints, toFractionText, randomPoints, marketSample };
})();
