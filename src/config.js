// Limits and thresholds in one place so the UI and the math read the same numbers.
// All values are temporary until O-002 is decided from the benchmark (task M9).
(function () {
  'use strict';
  const PCF = globalThis.PCF;

  PCF.config = {
    MAX_POINTS: 10,
    WARN_DEGREE: 8,   // D-014: warn (never block) from this degree up
    RANDOM_LIMITS: {
      maxN: 10,
      minX: -100,
      maxX: 100,
      minY: -100,
      maxY: 100,
      maxDecimals: 2,
    },
  };
})();
