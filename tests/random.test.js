'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const PCF = load();
const { Frac, random } = PCF;
const L = PCF.config.RANDOM_LIMITS;
const ok = { n: 5, minX: -10, maxX: 10, minY: -10, maxY: 10, decimals: 1 };

test('distinct integer x within range, y within range with the right decimals', () => {
  for (let run = 0; run < 200; run++) {
    const pts = random.randomPoints(ok);
    assert.strictEqual(pts.length, 5);
    const xs = pts.map((p) => String(p.x));
    assert.strictEqual(new Set(xs).size, 5);
    for (const p of pts) {
      assert.strictEqual(p.x.den, 1n);
      assert.ok(p.x.cmp(Frac.of(-10)) >= 0 && p.x.cmp(Frac.of(10)) <= 0);
      assert.ok(p.y.cmp(Frac.of(-10)) >= 0 && p.y.cmp(Frac.of(10)) <= 0);
      assert.strictEqual(10n % p.y.den, 0n, 'at most 1 decimal: ' + p.y);
    }
  }
});

test('every x in a full range is used', () => {
  const pts = random.randomPoints({ ...ok, n: 3, minX: 4, maxX: 6, decimals: 0 });
  assert.deepStrictEqual(Array.from(pts, (p) => Number(p.x.num)).sort(), [4, 5, 6]);
  for (const p of pts) assert.strictEqual(p.y.den, 1n);
});

test('shuffle is roughly uniform', () => {
  // Pick 1 of 4 x-values 8000 times; each should come up about 2000 times.
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (let i = 0; i < 8000; i++) counts[random.randomPoints({ ...ok, n: 1, minX: 1, maxX: 4 })[0].x.num]++;
  for (const c of Object.values(counts)) assert.ok(c > 1700 && c < 2300, JSON.stringify(counts));
});

test('throws on impossible or out-of-limit settings', () => {
  assert.throws(() => random.randomPoints({ ...ok, n: 5, minX: 1, maxX: 4 }), /only 4 whole numbers/);
  assert.throws(() => random.randomPoints({ ...ok, n: 0 }), /Number of points/);
  assert.throws(() => random.randomPoints({ ...ok, n: L.maxN + 1, minX: L.minX, maxX: L.maxX }), /Number of points/);
  assert.throws(() => random.randomPoints({ ...ok, minX: L.minX - 1 }), /x must stay/);
  assert.throws(() => random.randomPoints({ ...ok, maxY: L.maxY + 1 }), /y must stay/);
  assert.throws(() => random.randomPoints({ ...ok, minY: 5, maxY: 1 }), /minimum/);
  assert.throws(() => random.randomPoints({ ...ok, decimals: L.maxDecimals + 1 }), /Decimal places/);
  assert.throws(() => random.randomPoints({ ...ok, n: 2.5 }), /whole numbers/);
});
