'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

test('config holds the D-028 limits', () => {
  const { config } = load();
  assert.strictEqual(config.MAX_POINTS, 25);
  assert.strictEqual(config.WARN_DEGREE, 10);
  assert.deepStrictEqual({ ...config.RANDOM_LIMITS }, { maxN: 25, minX: -100, maxX: 100, minY: -100, maxY: 100, maxDecimals: 2 });
});

test('the market set (23 points) passes parsePoints', () => {
  const PCF = load();
  const { points, error } = PCF.validate.parsePoints(PCF.data.market.points);
  assert.strictEqual(error, null);
  assert.strictEqual(points.length, 23);
});
