// PCF.poly: evaluating the fitted polynomial, exactly, and sampling it for the graph.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const Frac = PCF.Frac;

  // Horner's method, coeffs highest power first: ((a·x + b)·x + c)·x + d.
  // n − 1 multiplications instead of computing every power separately.
  function evaluate(coeffs, x) {
    return coeffs.reduce((acc, c) => acc.mul(x).add(c), Frac.of(0));
  }

  // D-010: each sample x is turned into its exact fraction, P is evaluated exactly,
  // and only the result is converted to a float. Evaluating a high-degree polynomial
  // in floats can cancel away every correct digit.
  function sample(coeffs, xMin, xMax, count) {
    const points = [];
    for (let i = 0; i < count; i++) {
      // The last x is set to xMax directly so float rounding can't push it past the end.
      const x = i === count - 1 ? xMax : xMin + ((xMax - xMin) * i) / (count - 1);
      points.push({ x, y: evaluate(coeffs, Frac.fromNumber(x)).toNumber() });
    }
    return points;
  }

  PCF.poly = { evaluate, sample };
})();
