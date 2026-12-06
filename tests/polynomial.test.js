'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const { Frac, poly } = load();
const F = (s) => Frac.parse(String(s));
const SLIDE = ['1/40', '-21/40', '29/20', '2'].map(F);

test('slide example: P(xᵢ) = yᵢ exactly', () => {
  for (const [x, y] of [[-1, 0], [0, 2], [4, 1], [2, 3]]) {
    assert.ok(poly.evaluate(SLIDE, F(x)).equals(F(y)), 'P(' + x + ')');
  }
  assert.strictEqual(String(poly.evaluate(SLIDE, F('1/2'))), '831/320');
});

test('evaluate edge cases', () => {
  assert.strictEqual(String(poly.evaluate([F(7)], F(100))), '7');
  assert.strictEqual(String(poly.evaluate([F(1), F(0), F(0)], F('-3/2'))), '9/4');
});

test('sample returns count points from xMin to xMax', () => {
  const pts = poly.sample(SLIDE, -1, 4, 301);
  assert.strictEqual(pts.length, 301);
  assert.strictEqual(pts[0].x, -1);
  assert.strictEqual(pts.at(-1).x, 4);
  for (let i = 1; i < pts.length; i++) {
    assert.ok(pts[i].x > pts[i - 1].x && pts[i].x >= -1 && pts[i].x <= 4);
  }
  // Passes through the data points.
  assert.strictEqual(pts[0].y, 0);
  assert.strictEqual(pts.at(-1).y, 1);
  assert.strictEqual(poly.sample(SLIDE, 0.1, 0.7, 3)[1].x, 0.4);
  assert.strictEqual(poly.sample(SLIDE, 2, 5, 1)[0].x, 5);
});

test('sample stays accurate where float evaluation cancels (D-010)', () => {
  // (x − 1)^20 expanded: huge alternating coefficients that cancel near x = 1.
  const coeffs = [];
  let c = 1n;
  for (let k = 0; k <= 20; k++) {
    coeffs.push(Frac.of(k % 2 ? -c : c));
    c = (c * BigInt(20 - k)) / BigInt(k + 1);
  }
  const [p] = poly.sample(coeffs, 1.5, 1.5, 1);
  assert.strictEqual(p.y, 0.5 ** 20);
});
