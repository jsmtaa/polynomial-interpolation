'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

test('config is loaded with the contract fields', () => {
  const { config } = load();
  assert.strictEqual(typeof config.MAX_POINTS, 'number');
  assert.strictEqual(typeof config.WARN_DEGREE, 'number');
  for (const k of ['maxN', 'minX', 'maxX', 'minY', 'maxY', 'maxDecimals']) {
    assert.strictEqual(typeof config.RANDOM_LIMITS[k], 'number', k);
  }
});
