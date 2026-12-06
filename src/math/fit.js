// PCF.fit: the whole pipeline the UI calls, in the order of the slides:
// substitution → matrix form → Gaussian elimination → verification → (on request) the inverse.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const Frac = PCF.Frac;

  function fitPolynomial(points) {
    const A = PCF.matrix.vandermonde(points.map((p) => p.x));
    const y = points.map((p) => p.y);
    const { coeffs, steps } = PCF.matrix.gaussianEliminate(A, y);

    // D-006: the inverse takes more work than elimination and sits in a section that is
    // closed by default, so it is computed only the first time it is asked for.
    let inverseResult = null;
    function inverse() {
      if (!inverseResult) {
        const { inverse: Ainv, steps: invSteps } = PCF.matrix.gaussJordanInverse(A);
        // x = A⁻¹y: each coefficient is one row of A⁻¹ times y.
        const coeffsViaInverse = Ainv.map((row) => row.reduce((sum, v, k) => sum.add(v.mul(y[k])), Frac.of(0)));
        inverseResult = { inverse: Ainv, steps: invSteps, coeffsViaInverse };
        inverseResult.checks = PCF.verify.runInverse(points, result, inverseResult);
      }
      return inverseResult;
    }

    const result = {
      degree: points.length - 1,
      coeffs,
      substitution: points.map((p, i) => ({ x: p.x, y: p.y, row: A[i] })),
      elimination: steps,
      inverse,
    };
    result.verification = PCF.verify.run(points, result);
    return result;
  }

  PCF.fit = { fitPolynomial };
})();
