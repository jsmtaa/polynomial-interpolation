'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const PCF = load();
const { parsePoints } = PCF.validate;
const rows = (...pairs) => pairs.map(([x, y]) => ({ x, y }));

test('valid input becomes exact points in the order entered', () => {
  const { points, error } = parsePoints(rows(['-1', '0'], [' 0 ', '2'], ['4', '1/3'], ['2.5', '-1.5e-3']));
  assert.strictEqual(error, null);
  assert.deepStrictEqual(Array.from(points, (p) => [String(p.x), String(p.y)]), [['-1', '0'], ['0', '2'], ['4', '1/3'], ['5/2', '-3/2000']]);
});

test('no points', () => {
  assert.deepStrictEqual(parsePoints([]).error, 'Enter at least one point.');
});

test('too many points', () => {
  const max = PCF.config.MAX_POINTS;
  const many = Array.from({ length: max + 1 }, (_, i) => ({ x: String(i), y: '1' }));
  const r = parsePoints(many);
  assert.strictEqual(r.error, 'At most ' + max + ' points are allowed.');
  assert.strictEqual(r.points.length, 0);
  assert.strictEqual(parsePoints(many.slice(0, max)).error, null);
});

test('empty value names the row and field', () => {
  assert.strictEqual(parsePoints(rows(['1', '2'], ['', '3'])).error, 'Row 2: x is empty.');
  assert.strictEqual(parsePoints(rows(['1', '  '])).error, 'Row 1: y is empty.');
  assert.strictEqual(parsePoints([{ x: '1' }]).error, 'Row 1: y is empty.');
});

test('not a number names the row and field', () => {
  assert.strictEqual(parsePoints(rows(['1', '2'], ['2', '3'], ['abc', '1'])).error, 'Row 3, x: "abc" is not a number.');
  assert.strictEqual(parsePoints(rows(['1', '2,5'])).error, 'Row 1, y: "2,5" is not a number.');
});

test('zero denominator', () => {
  assert.strictEqual(parsePoints(rows(['1', '2/0'])).error, 'Row 1, y: "2/0" divides by zero.');
});

test('duplicate x, also when written differently', () => {
  assert.strictEqual(parsePoints(rows(['1', '2'], ['3', '4'], ['1', '5'])).error, 'Rows 1 and 3 have the same x-value. Each x may appear only once.');
  assert.strictEqual(parsePoints(rows(['0.5', '2'], ['1/2', '4'])).error, 'Rows 1 and 2 have the same x-value. Each x may appear only once.');
  // Equal y-values are fine.
  assert.strictEqual(parsePoints(rows(['1', '2'], ['2', '2'])).error, null);
});
