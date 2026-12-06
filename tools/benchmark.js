// Benchmark for O-002 (task M9): how fast is exact solving as n grows, and how big
// do the fractions get? Run: node tools/benchmark.js [maxN]
// Uses a seeded generator so every run measures the same inputs.
'use strict';
const { load } = require('../tests/load');

const PCF = load();
const { Frac } = PCF;
const maxN = Number(process.argv[2] || 60);
const only = process.argv[3];
// Larger n only gets slower, so an input style stops once one solve takes longer than this.
const BUDGET_MS = 20000;

// mulberry32: a small seeded random generator (Math.random can't be seeded).
function seeded(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A value k / 10^decimals with k a random whole number, written as text like the user would.
function decimalText(rand, min, max, decimals) {
  const scale = 10 ** decimals;
  const k = Math.round(min * scale) + Math.floor(rand() * ((max - min) * scale + 1));
  return Frac.parse((k / scale).toFixed(decimals));
}

// n distinct values from the grid min, min + step, …, max (partial Fisher–Yates).
function distinct(rand, n, min, max, decimals) {
  const scale = 10 ** decimals;
  const all = [];
  for (let k = min * scale; k <= max * scale; k++) all.push(k);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rand() * (all.length - i));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, n).map((k) => Frac.parse((k / scale).toFixed(decimals)));
}

const INPUTS = {
  // Typed by hand: x with 1 decimal in [-20, 20], y with 2 decimals in [-100, 100].
  manual: (rand, n) => distinct(rand, n, -20, 20, 1).map((x) => ({ x, y: decimalText(rand, -100, 100, 2) })),
  // Random mode at the current limits: integer x in [-100, 100], y with 2 decimals in [-100, 100].
  random: (rand, n) => distinct(rand, n, -100, 100, 0).map((x) => ({ x, y: decimalText(rand, -100, 100, 2) })),
  // Market data: x = 1..n (month index), y like 58.1234.
  market: (rand, n) => Array.from({ length: n }, (_, i) => ({ x: Frac.of(i + 1), y: decimalText(rand, 55, 60, 4) })),
};

function digits(f) {
  return String(f.num < 0n ? -f.num : f.num).length + String(f.den).length;
}

function time(fn) {
  const start = process.hrtime.bigint();
  const value = fn();
  return { value, ms: Number(process.hrtime.bigint() - start) / 1e6 };
}

const sizes = [5, 10, 15, 20, 23, 25, 30, 35, 40, 45, 50, 55, 60].filter((n) => n <= maxN);
console.log('| input | n | fit ms | inverse ms | max coeff digits | max matrix entry digits | step text (chars, fractions) |');
console.log('|---|---|---|---|---|---|---|');
for (const [name, make] of Object.entries(INPUTS)) {
  if (only && name !== only) continue;
  for (const n of sizes) {
    const points = make(seeded(n), n);
    const fit = time(() => PCF.fit.fitPolynomial(points));
    const inv = time(() => fit.value.inverse());
    const r = fit.value;

    let maxEntry = 0;
    let chars = 0; // rough size of what the UI would render for the elimination steps
    for (const step of r.elimination) {
      for (const row of step.matrix || []) {
        for (const v of row) {
          maxEntry = Math.max(maxEntry, digits(v));
          chars += String(v).length;
        }
      }
    }
    const maxCoeff = Math.max(...r.coeffs.map(digits));

    // Exactness check: P(xᵢ) = yᵢ for every point.
    if (!points.every((p) => PCF.poly.evaluate(r.coeffs, p.x).equals(p.y))) throw new Error('not exact at n = ' + n);

    console.log('| ' + [name, n, fit.ms.toFixed(1), inv.ms.toFixed(1), maxCoeff, maxEntry, chars].join(' | ') + ' |');
    if (fit.ms + inv.ms > BUDGET_MS) {
      console.log('| ' + name + ' | stopped: over ' + BUDGET_MS / 1000 + ' s |');
      break;
    }
  }
}
