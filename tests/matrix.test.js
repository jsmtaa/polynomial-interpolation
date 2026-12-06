'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const { Frac, matrix } = load();
const F = (s) => Frac.parse(String(s));
// Array.from makes plain arrays of this realm; arrays made inside the vm context
// have a different prototype and would fail deepStrictEqual.
const strs = (arr) => Array.from(arr, String);
const grid = (M) => Array.from(M, strs);

// Slide example (docs/SPEC.md): points (−1, 0), (0, 2), (4, 1), (2, 3).
const SLIDE_X = [-1, 0, 4, 2].map(F);
const SLIDE_Y = [0, 2, 1, 3].map(F);

test('vandermonde puts the highest power first', () => {
  assert.deepStrictEqual(grid(matrix.vandermonde(SLIDE_X)), [
    ['-1', '1', '-1', '1'],
    ['0', '0', '0', '1'],
    ['64', '16', '4', '1'],
    ['8', '4', '2', '1'],
  ]);
  assert.deepStrictEqual(grid(matrix.vandermonde([F('1/2')])), [['1']]);
  assert.deepStrictEqual(grid(matrix.vandermonde([F('1/2'), F(3)])), [['1/2', '1'], ['3', '1']]);
});

test('slide example: coefficients are exactly 1/40, -21/40, 29/20, 2', () => {
  const { coeffs, steps } = matrix.gaussianEliminate(matrix.vandermonde(SLIDE_X), SLIDE_Y);
  assert.deepStrictEqual(strs(coeffs), ['1/40', '-21/40', '29/20', '2']);
  assert.strictEqual(steps[0].type, 'augmented');
  assert.deepStrictEqual(grid(steps[0].matrix)[2], ['64', '16', '4', '1', '1']);
  assert.strictEqual(steps.at(-2).type, 'triangular');
  assert.strictEqual(steps.at(-1).type, 'back');
});

test('slide example: step data', () => {
  const { steps } = matrix.gaussianEliminate(matrix.vandermonde(SLIDE_X), SLIDE_Y);
  assert.deepStrictEqual(Array.from(steps, (s) => s.type), ['augmented', 'eliminate', 'swap', 'eliminate', 'swap', 'triangular', 'back']);

  // Column 1: row 2 has 0 there already, so only rows 3 and 4 get an operation.
  const first = steps[1];
  assert.deepStrictEqual([...first.pivot], [0, 0]);
  assert.deepStrictEqual(Array.from(first.ops, (o) => [o.target, o.source, String(o.factor)]), [[2, 0, '-64'], [3, 0, '-8']]);
  assert.deepStrictEqual(grid(first.matrix)[2], ['0', '80', '-60', '65', '1']);

  // Row 2 is [0, 0, 0, 1 | 2], so column 2 has a zero pivot and needs a swap (D-004).
  // The same row then lands on the column-3 pivot, so a second swap follows.
  assert.deepStrictEqual([...steps[2].rows], [1, 2]);
  assert.deepStrictEqual([...steps[4].rows], [2, 3]);

  // Every entry below the diagonal is zero at the end.
  const T = steps[5].matrix;
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) assert.ok(T[i][j].isZero());

  // Back substitution goes from the last unknown up, and each line is consistent.
  const lines = steps[6].lines;
  assert.deepStrictEqual(Array.from(lines, (l) => l.unknown), [3, 2, 1, 0]);
  const value = {};
  for (const l of lines) {
    let sum = l.rhs;
    for (const t of l.terms) sum = sum.sub(t.coef.mul(value[t.unknown]));
    assert.ok(sum.div(l.diag).equals(l.value));
    value[l.unknown] = l.value;
  }
});

test('snapshots are not changed by later steps', () => {
  const { steps } = matrix.gaussianEliminate(matrix.vandermonde(SLIDE_X), SLIDE_Y);
  assert.strictEqual(String(steps[0].matrix[2][0]), '64');
});

test('zero pivot produces a swap with the first nonzero row below', () => {
  // x = 0 first gives row [0, 0, 1], so the first pivot is zero.
  const xs = [0, 1, 2].map(F);
  const ys = [1, 2, 5].map(F); // y = x² + 1
  const { coeffs, steps } = matrix.gaussianEliminate(matrix.vandermonde(xs), ys);
  assert.strictEqual(steps[1].type, 'swap');
  assert.deepStrictEqual([...steps[1].rows], [0, 1]);
  assert.deepStrictEqual(grid(steps[1].matrix)[0], ['1', '1', '1', '2']);
  assert.deepStrictEqual(strs(coeffs), ['1', '0', '1']);
});

test('one point gives a constant', () => {
  const { coeffs } = matrix.gaussianEliminate(matrix.vandermonde([F(5)]), [F('7/3')]);
  assert.deepStrictEqual(strs(coeffs), ['7/3']);
});

test('singular input throws', () => {
  const A = matrix.vandermonde([1, 1, 2].map(F)); // duplicate x
  assert.throws(() => matrix.gaussianEliminate(A, [1, 2, 3].map(F)), /singular/);
  assert.throws(() => matrix.gaussianEliminate([[F(0), F(0)], [F(0), F(1)]], [F(1), F(1)]), /singular/);
});
