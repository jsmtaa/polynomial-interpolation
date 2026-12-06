// PCF.verify: the verification checklist of SPEC §6 (D-029). Every check is an exact
// equality (D-003), so a pass proves the answer for this input; there is no tolerance.
// Each check recomputes from the points instead of re-reading the value it checks.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const Frac = PCF.Frac;

  // Row i of M times the vector v.
  function rowTimes(row, v) {
    return v.reduce((sum, vk, k) => sum.add(row[k].mul(vk)), Frac.of(0));
  }

  function item(index, got, expected) {
    return { index, pass: got.equals(expected), got, expected };
  }

  // Checks 1–7. `result` is what fitPolynomial returned (without `verification`).
  function run(points, result) {
    const n = points.length;
    const xs = points.map((p) => p.x);
    const rebuilt = PCF.matrix.vandermonde(xs);
    // The augmented matrix [A | y] that elimination actually started from.
    const solved = result.elimination[0].matrix;

    // 1. Inputs.
    const inputs = n >= 1 && n <= PCF.config.MAX_POINTS && points.every((p) => p.x instanceof Frac && p.y instanceof Frac);

    // 2. Distinct x: two equal x would make two equal rows, so no unique polynomial.
    let distinct = true;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (xs[i].equals(xs[j])) distinct = false;

    // 3. A rebuilt from the x's equals the A that was solved. Each item shows the first
    // entry where the row differs (or the first entry, when the row matches).
    const vandermonde = rebuilt.map((row, i) => {
      const k = Math.max(0, row.findIndex((v, j) => !v.equals(solved[i][j])));
      return item(i, solved[i][k], row[k]);
    });

    // 4. Upper triangular with every pivot nonzero, so det A (the product of the
    // pivots, up to sign from swaps) is not 0 and the solution is unique.
    const T = result.elimination.find((s) => s.type === 'triangular').matrix;
    let pivots = true;
    for (let i = 0; i < n; i++) {
      if (T[i][i].isZero()) pivots = false;
      for (let j = 0; j < i; j++) if (!T[i][j].isZero()) pivots = false;
    }

    // 5. A·c = y for the system that was solved, multiplied out here.
    const residual = solved.map((row, i) => item(i, rowTimes(row, result.coeffs), row[n]));

    // 6. P(xᵢ) = yᵢ for the points themselves, by Horner's method.
    const through = points.map((p, i) => item(i, PCF.poly.evaluate(result.coeffs, p.x), p.y));

    // 7. n coefficients, degree n − 1.
    const degree = result.coeffs.length === n && result.degree === n - 1;

    const all = (items) => items.every((it) => it.pass);
    return [
      { id: 'inputs', pass: inputs },
      { id: 'distinct-x', pass: distinct },
      { id: 'vandermonde', pass: all(vandermonde), items: vandermonde },
      { id: 'pivots', pass: pivots },
      { id: 'residual', pass: all(residual), items: residual },
      { id: 'through-points', pass: all(through), items: through },
      { id: 'degree', pass: degree },
    ];
  }

  // Check 8, run only when the inverse is computed (D-006). `inv` is { inverse, … }.
  function runInverse(points, result, inv) {
    const A = PCF.matrix.vandermonde(points.map((p) => p.x));
    const y = points.map((p) => p.y);
    const Ainv = inv.inverse;

    // A·A⁻¹ = I, every entry.
    const identity = A.every((row, i) =>
      Ainv.every((_, j) => rowTimes(row, Ainv.map((r) => r[j])).equals(Frac.of(i === j ? 1 : 0)))
    );
    // A⁻¹y, multiplied out here, equals the coefficients from elimination.
    const agrees = Ainv.every((row, i) => rowTimes(row, y).equals(result.coeffs[i]));

    return [
      { id: 'inverse-identity', pass: identity },
      { id: 'inverse-agrees', pass: agrees },
    ];
  }

  PCF.verify = { run, runInverse };
})();
