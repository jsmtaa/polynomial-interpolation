'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./load');
const tool = require('../tools/make-market');

const PCF = load();
const market = PCF.data.market;

test('data/market.js is exactly what the tool generates from the raw file', () => {
  const onDisk = fs.readFileSync(path.join(__dirname, '..', tool.OUT_FILE), 'utf8');
  assert.strictEqual(onDisk, tool.build(), 'run: node tools/make-market.js');
});

test('23 points, 2025-01 (x = 1) to 2026-11 (x = 23), D-023', () => {
  assert.strictEqual(market.isSample, false);
  assert.strictEqual(market.points.length, 23);
  assert.deepStrictEqual({ ...market.points[0] }, { label: '2025-01', x: '1', y: '58.3906' });
  assert.deepStrictEqual({ ...market.points[22] }, { label: '2026-11', x: '23', y: '63.5581' });
  market.points.forEach((p, i) => assert.strictEqual(p.x, String(i + 1)));
});

test('values match the Monthly Average block of the raw file, not End-of-Period', () => {
  const byLabel = Object.fromEntries(market.points.map((p) => [p.label, p.y]));
  // Read by hand from the raw file (Monthly Average rows).
  assert.strictEqual(byLabel['2025-01'], '58.3906'); // End-of-Period would be 58.3620
  assert.strictEqual(byLabel['2025-05'], '55.6246');
  assert.strictEqual(byLabel['2025-12'], '58.8488');
  assert.strictEqual(byLabel['2026-03'], '59.4069');
  assert.strictEqual(byLabel['2026-11'], '63.5581'); // End-of-Period would be 63.6820
});

test('every y keeps its printed 4 decimals and parses exactly', () => {
  for (const p of market.points) {
    assert.match(p.y, /^\d+\.\d{4}$/);
    const f = PCF.Frac.parse(p.y);
    assert.strictEqual(f.mul(PCF.Frac.of(10000)).toString(), p.y.replace('.', '').replace(/^0+/, ''));
  }
});

test('the market dataset solves exactly at n = 23', () => {
  const points = market.points.map((p) => ({ x: PCF.Frac.parse(p.x), y: PCF.Frac.parse(p.y) }));
  const r = PCF.fit.fitPolynomial(points);
  assert.strictEqual(r.degree, 22);
  for (const p of points) assert.ok(PCF.poly.evaluate(r.coeffs, p.x).equals(p.y));
});
