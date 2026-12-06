'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const strs = (arr) => Array.from(arr, String);

// Slide example (docs/SPEC.md → Acceptance example), points in the order given.
function slidePoints(Frac) {
  return [[-1, 0], [0, 2], [4, 1], [2, 3]].map(([x, y]) => ({ x: Frac.of(x), y: Frac.of(y) }));
}

test('slide example end to end', () => {
  const PCF = load();
  const r = PCF.fit.fitPolynomial(slidePoints(PCF.Frac));
  assert.strictEqual(r.degree, 3);
  assert.deepStrictEqual(strs(r.coeffs), ['1/40', '-21/40', '29/20', '2']);
  assert.deepStrictEqual(Array.from(r.coeffs, (c) => c.toDecimal()), ['0.025', '-0.525', '1.45', '2']);

  // Substitution (slide 3): (4, 1) → 64a + 16b + 4c + d = 1.
  assert.strictEqual(r.substitution.length, 4);
  assert.deepStrictEqual(strs(r.substitution[2].row), ['64', '16', '4', '1']);
  assert.strictEqual(String(r.substitution[2].x), '4');
  assert.strictEqual(String(r.substitution[2].y), '1');

  assert.strictEqual(r.elimination[0].type, 'augmented');
  assert.strictEqual(r.elimination.at(-1).type, 'back');

  // P(xᵢ) = yᵢ exactly.
  for (const p of slidePoints(PCF.Frac)) assert.ok(PCF.poly.evaluate(r.coeffs, p.x).equals(p.y));

  const inv = r.inverse();
  assert.deepStrictEqual(strs(inv.coeffsViaInverse), ['1/40', '-21/40', '29/20', '2']);
  assert.strictEqual(inv.inverse.length, 4);
  assert.strictEqual(inv.steps.at(-1).type, 'identity');
});

test('inverse() is lazy and memoized (D-006)', () => {
  const PCF = load();
  let calls = 0;
  const original = PCF.matrix.gaussJordanInverse;
  PCF.matrix.gaussJordanInverse = (A) => {
    calls++;
    return original(A);
  };
  const r = PCF.fit.fitPolynomial(slidePoints(PCF.Frac));
  assert.strictEqual(calls, 0, 'not computed by fitPolynomial');
  const first = r.inverse();
  assert.strictEqual(calls, 1);
  assert.strictEqual(r.inverse(), first);
  assert.strictEqual(calls, 1, 'computed only once');
});

test('one point gives degree 0', () => {
  const PCF = load();
  const r = PCF.fit.fitPolynomial([{ x: PCF.Frac.of(3), y: PCF.Frac.parse('2.5') }]);
  assert.strictEqual(r.degree, 0);
  assert.deepStrictEqual(strs(r.coeffs), ['5/2']);
  assert.deepStrictEqual(strs(r.inverse().coeffsViaInverse), ['5/2']);
});
