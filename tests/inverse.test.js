'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const { Frac, matrix } = load();
const F = (s) => Frac.parse(String(s));
const grid = (M) => Array.from(M, (row) => Array.from(row, String));

function mul(A, B) {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s.add(v.mul(B[k][j])), F(0))));
}
function mulVec(A, v) {
  return A.map((row) => row.reduce((s, a, k) => s.add(a.mul(v[k])), F(0)));
}
function identity(n) {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? '1' : '0')));
}

// Checks A·A⁻¹ = I exactly and A⁻¹y = the elimination result.
function check(xs, ys) {
  const A = matrix.vandermonde(xs.map(F));
  const y = ys.map(F);
  const { inverse, steps } = matrix.gaussJordanInverse(A);
  assert.deepStrictEqual(grid(mul(A, inverse)), identity(xs.length));
  assert.deepStrictEqual(grid(mul(inverse, A)), identity(xs.length));
  const viaInverse = Array.from(mulVec(inverse, y), String);
  const viaElimination = Array.from(matrix.gaussianEliminate(A, y).coeffs, String);
  assert.deepStrictEqual(viaInverse, viaElimination);
  return { inverse, steps };
}

test('slide example: A·A⁻¹ = I and A⁻¹y = (1/40, -21/40, 29/20, 2)', () => {
  const { steps } = check([-1, 0, 4, 2], [0, 2, 1, 3]);
  const A = matrix.vandermonde([-1, 0, 4, 2].map(F));
  const y = [0, 2, 1, 3].map(F);
  assert.deepStrictEqual(Array.from(mulVec(matrix.gaussJordanInverse(A).inverse, y), String), ['1/40', '-21/40', '29/20', '2']);
  // [A | I] is 4 × 8 at every step; the last step shows I on the left.
  assert.strictEqual(steps[0].type, 'augmented');
  assert.strictEqual(steps[0].matrix[0].length, 8);
  const last = steps.at(-1);
  assert.strictEqual(last.type, 'identity');
  assert.deepStrictEqual(grid(last.matrix.map((row) => row.slice(0, 4))), identity(4));
});

test('step types: scale only when the pivot is not 1, swap on a zero pivot', () => {
  const { steps } = matrix.gaussJordanInverse([[F(0), F(2)], [F(3), F(1)]]);
  assert.deepStrictEqual(Array.from(steps, (s) => s.type), ['augmented', 'swap', 'scale', 'scale', 'eliminate', 'identity']);
  assert.strictEqual(String(steps[2].factor), '1/3');
  assert.strictEqual(steps[2].row, 0);
  assert.strictEqual(String(steps[3].factor), '1/2');
  // Eliminating column 2 clears the row above the pivot.
  assert.deepStrictEqual(Array.from(steps[4].ops, (o) => [o.target, o.source, String(o.factor)]), [[0, 1, '1/3']]);
});

test('random-style cases agree with elimination', () => {
  check([3], ['7/2']);
  check([1, 2, 3, 4, 5, 6], ['58.1234', '58.5', '57.9', '58.25', '59.0001', '58.7']);
  check([-5, 7, 0, 2, -1], [-3.5, 4.25, 0, 9, -8]);
  check(['1/2', '-1/3', '5/4', '0', '2'], ['1/7', '2', '-3/5', '0', '1']);
  check([10, -9, 4, 1, -2, 6, 0, -7], [1, -1, 2, -2, 3, -3, 4, -4]);
});

test('singular input throws', () => {
  assert.throws(() => matrix.gaussJordanInverse([[F(1), F(2)], [F(2), F(4)]]), /singular/);
});
