// Limits and thresholds in one place so the UI and the math read the same numbers.
// Values decided in D-028 from the M9 benchmark (tools/benchmark.js).
(function () {
  'use strict';
  const PCF = globalThis.PCF;

  PCF.config = {
    MAX_POINTS: 25, // D-028: slowest realistic input still solves in about 1 s; covers the 23-month market set
    WARN_DEGREE: 10, // D-028: Runge swinging is clearly visible from here (D-014 warns, never blocks)
    RANDOM_LIMITS: {
      maxN: 25, // D-028: same as MAX_POINTS
      minX: -100, // D-028: the x range the benchmark measured; wider x makes fractions bigger and slower
      maxX: 100, // D-028: see minX
      minY: -100, // D-028: keeps random y on a readable scale
      maxY: 100, // D-028: see minY
      maxDecimals: 2, // D-028: like typed values; more decimals make fractions bigger
    },
  };
})();
