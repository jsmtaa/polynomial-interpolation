'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const PCF = load();
const { Frac } = PCF;
const F = (s) => Frac.parse(String(s));

// Slide example (docs/SPEC.md).
const slidePoints = () => [[-1, 0], [0, 2], [4, 1], [2, 3]].map(([x, y]) => ({ x: F(x), y: F(y) }));

// ids of the checks that failed.
const failed = (checks) => Array.from(checks.filter((c) => !c.pass), (c) => c.id);

// A copy of the slide result with the augmented matrix and triangular matrix copied,
// so a test can tamper with them without touching anything else.
function slideResult() {
  const r = PCF.fit.fitPolynomial(slidePoints());
  const copy = (M) => M.map((row) => row.slice());
  const elimination = r.elimination.map((s) => (s.matrix ? { ...s, matrix: copy(s.matrix) } : s));
  return { ...r, coeffs: r.coeffs.slice(), elimination };
}
const augmented = (r) => r.elimination[0].matrix;
const triangular = (r) => r.elimination.find((s) => s.type === 'triangular').matrix;

test('slide example: all checks pass, in SPEC order', () => {
  const r = PCF.fit.fitPolynomial(slidePoints());
  assert.deepStrictEqual(Array.from(r.verification, (c) => c.id), ['inputs', 'distinct-x', 'vandermonde', 'pivots', 'residual', 'through-points', 'degree']);
  assert.deepStrictEqual(failed(r.verification), []);
  const through = r.verification.find((c) => c.id === 'through-points');
  assert.strictEqual(through.items.length, 4);
  assert.strictEqual(String(through.items[2].got), '1');
  assert.strictEqual(through.items[2].index, 2);

  const inv = r.inverse();
  assert.deepStrictEqual(Array.from(inv.checks, (c) => c.id), ['inverse-identity', 'inverse-agrees']);
  assert.deepStrictEqual(failed(inv.checks), []);
});

test('market set: all checks pass', () => {
  const points = PCF.data.market.points.map((p) => ({ x: F(p.x), y: F(p.y) }));
  const r = PCF.fit.fitPolynomial(points);
  assert.deepStrictEqual(failed(r.verification), []);
  assert.deepStrictEqual(failed(r.inverse().checks), []);
});

test('inputs fails when there are more points than MAX_POINTS', () => {
  const r = slideResult();
  const saved = PCF.config.MAX_POINTS;
  PCF.config.MAX_POINTS = 3;
  try {
    assert.deepStrictEqual(failed(PCF.verify.run(slidePoints(), r)), ['inputs']);
  } finally {
    PCF.config.MAX_POINTS = saved;
  }
});

test('distinct-x fails on a duplicate x', () => {
  // Point 4 becomes a copy of point 1, and the solved system says the same.
  const points = slidePoints();
  points[3] = { x: F(-1), y: F(0) };
  const r = slideResult();
  augmented(r)[3] = [-1, 1, -1, 1, 0].map(F);
  assert.deepStrictEqual(failed(PCF.verify.run(points, r)), ['distinct-x']);
});

test('vandermonde fails on a wrong matrix entry', () => {
  // Row 3 entry for d changed from 1 to 2; y changed to match, so A·c = y still holds.
  const r = slideResult();
  augmented(r)[2][3] = F(2);
  augmented(r)[2][4] = F(3);
  const checks = PCF.verify.run(slidePoints(), r);
  assert.deepStrictEqual(failed(checks), ['vandermonde']);
  const bad = checks.find((c) => c.id === 'vandermonde').items[2];
  assert.deepStrictEqual([bad.pass, String(bad.got), String(bad.expected)], [false, '2', '1']);
});

test('pivots fails on a zero pivot', () => {
  const r = slideResult();
  triangular(r)[3][3] = F(0);
  assert.deepStrictEqual(failed(PCF.verify.run(slidePoints(), r)), ['pivots']);
});

test('pivots fails on a nonzero entry below the diagonal', () => {
  const r = slideResult();
  triangular(r)[2][0] = F(5);
  assert.deepStrictEqual(failed(PCF.verify.run(slidePoints(), r)), ['pivots']);
});

test('residual fails when the solved system has a different y', () => {
  const r = slideResult();
  augmented(r)[1][4] = F(7);
  assert.deepStrictEqual(failed(PCF.verify.run(slidePoints(), r)), ['residual']);
});

test('through-points fails when a point does not lie on the curve', () => {
  const points = slidePoints();
  points[2] = { x: F(4), y: F('1.5') };
  const checks = PCF.verify.run(points, slideResult());
  assert.deepStrictEqual(failed(checks), ['through-points']);
  const items = checks.find((c) => c.id === 'through-points').items;
  assert.deepStrictEqual(Array.from(items, (it) => it.pass), [true, true, false, true]);
});

test('a wrong coefficient fails both A·c = y and P(xᵢ) = yᵢ', () => {
  // These two are the same equations once the matrix is right, so both must catch it.
  const r = slideResult();
  r.coeffs[0] = F('1/41');
  assert.deepStrictEqual(failed(PCF.verify.run(slidePoints(), r)), ['residual', 'through-points']);
});

test('degree fails on a wrong degree', () => {
  const r = slideResult();
  r.degree = 4;
  assert.deepStrictEqual(failed(PCF.verify.run(slidePoints(), r)), ['degree']);
});

test('inverse-identity fails on a wrong inverse entry', () => {
  // Column 1 of A⁻¹ multiplies y₁ = 0, so A⁻¹y (and inverse-agrees) is unchanged.
  const r = slideResult();
  const inv = r.inverse();
  const Ainv = inv.inverse.map((row) => row.slice());
  Ainv[0][0] = Ainv[0][0].add(F(1));
  assert.deepStrictEqual(failed(PCF.verify.runInverse(slidePoints(), r, { ...inv, inverse: Ainv })), ['inverse-identity']);
});

test('inverse-agrees fails when elimination gave different coefficients', () => {
  const r = slideResult();
  const inv = r.inverse();
  r.coeffs[3] = F(3);
  assert.deepStrictEqual(failed(PCF.verify.runInverse(slidePoints(), r, inv)), ['inverse-agrees']);
});
