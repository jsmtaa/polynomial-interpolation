'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');

const { Frac } = load();
const F = (s) => Frac.parse(s);
const str = (f) => f.toString();

test('parse integers, decimals, exponents, fractions', () => {
  assert.strictEqual(str(F('4')), '4');
  assert.strictEqual(str(F(' -7 ')), '-7');
  assert.strictEqual(str(F('+3')), '3');
  assert.strictEqual(str(F('-2.5')), '-5/2');
  assert.strictEqual(str(F('.5')), '1/2');
  assert.strictEqual(str(F('5.')), '5');
  assert.strictEqual(str(F('58.1234')), '290617/5000');
  assert.strictEqual(str(F('1.5e-3')), '3/2000');
  assert.strictEqual(str(F('2E3')), '2000');
  assert.strictEqual(str(F('1/3')), '1/3');
  assert.strictEqual(str(F('6/-4')), '-3/2');
  assert.strictEqual(str(F('-6 / -4')), '3/2');
  assert.strictEqual(str(F('0/5')), '0');
});

test('parse rejects invalid text with a short message', () => {
  for (const bad of ['', ' ', 'abc', '1/2/3', '1.2/3', '--1', '.', 'e5', '1e', '1,5', '0x10', 'Infinity', 'NaN', '1 2']) {
    assert.throws(() => F(bad), /is not a number/, JSON.stringify(bad));
  }
  assert.throws(() => F('1/0'), /divides by zero/);
  assert.throws(() => F('1e5000'), /too large or too small/);
});

test('of and fromNumber', () => {
  assert.strictEqual(str(Frac.of(5)), '5');
  assert.strictEqual(str(Frac.of(-12n)), '-12');
  assert.throws(() => Frac.of(1.5));
  assert.strictEqual(str(Frac.fromNumber(0.5)), '1/2');
  assert.strictEqual(str(Frac.fromNumber(-3)), '-3');
  // 0.1 is not exactly 1/10 as a float; fromNumber must give the float's exact value.
  assert.strictEqual(str(Frac.fromNumber(0.1)), '3602879701896397/36028797018963968');
  assert.strictEqual(Frac.fromNumber(5e-324).den, 2n ** 1074n);
  assert.throws(() => Frac.fromNumber(NaN));
  assert.throws(() => Frac.fromNumber(Infinity));
});

test('lowest terms and sign normalization', () => {
  const f = F('10/-4');
  assert.strictEqual(f.num, -5n);
  assert.strictEqual(f.den, 2n);
  assert.strictEqual(F('0/-7').den, 1n);
  assert.ok(Object.isFrozen(f));
});

test('arithmetic', () => {
  assert.strictEqual(str(F('1/2').add(F('1/3'))), '5/6');
  assert.strictEqual(str(F('1/2').sub(F('1/3'))), '1/6');
  assert.strictEqual(str(F('2/3').mul(F('9/4'))), '3/2');
  assert.strictEqual(str(F('2/3').div(F('-4/9'))), '-3/2');
  assert.strictEqual(str(F('2/3').neg()), '-2/3');
  assert.strictEqual(str(F('1/3').add(F('2/3'))), '1');
  assert.throws(() => F('1').div(F('0')), /Division by zero/);
});

test('comparisons', () => {
  assert.ok(F('0').isZero());
  assert.ok(!F('1/9').isZero());
  assert.ok(F('2/4').equals(F('1/2')));
  assert.strictEqual(F('1/3').cmp(F('1/2')), -1);
  assert.strictEqual(F('1/2').cmp(F('0.5')), 0);
  assert.strictEqual(F('-1').cmp(F('-2')), 1);
  assert.strictEqual(F('-3/7').sign(), -1);
  assert.strictEqual(F('0').sign(), 0);
  assert.strictEqual(F('3/7').sign(), 1);
});

test('toDecimal: plain values (D-008)', () => {
  const d = (s) => F(s).toDecimal();
  assert.strictEqual(d('0'), '0');
  assert.strictEqual(d('2'), '2');
  assert.strictEqual(d('1/40'), '0.025');
  assert.strictEqual(d('-21/40'), '-0.525');
  assert.strictEqual(d('29/20'), '1.45');
  assert.strictEqual(d('1/3'), '0.333333');
  assert.strictEqual(d('2/3'), '0.666667');
  assert.strictEqual(d('-2/3'), '-0.666667');
  assert.strictEqual(d('123456.4'), '123456');
  assert.strictEqual(d('9.9999996'), '10');
  assert.strictEqual(F('1/3').toDecimal(3), '0.333');
  assert.strictEqual(F('123456').toDecimal(3), '123000');
});

test('toDecimal: scientific boundaries at 1e-4 and 1e6 (D-008)', () => {
  const d = (s) => F(s).toDecimal();
  assert.strictEqual(d('0.0001'), '0.0001');
  assert.strictEqual(d('0.00012345678'), '0.000123457');
  assert.strictEqual(d('0.0000999999'), '9.99999e-5');
  assert.strictEqual(d('0.0000123456789'), '1.23457e-5');
  assert.strictEqual(d('-0.00001'), '-1e-5');
  // Rounds up to 1.00000e-4, so it is shown in plain form.
  assert.strictEqual(d('0.00009999996'), '0.0001');
  assert.strictEqual(d('999999'), '999999');
  assert.strictEqual(d('999999.4'), '999999');
  // Rounds up to 1.00000e6, so it is shown in scientific form.
  assert.strictEqual(d('999999.7'), '1e+6');
  assert.strictEqual(d('1000000'), '1e+6');
  assert.strictEqual(d('-1234567'), '-1.23457e+6');
});

test('huge and tiny values stay exact and format without floats', () => {
  const big = new Frac(10n ** 400n * 3n + 1n, 7n);
  assert.strictEqual(big.toDecimal(), '4.28571e+399');
  const tiny = new Frac(1n, 3n * 10n ** 400n);
  assert.strictEqual(tiny.toDecimal(), '3.33333e-401');
  assert.strictEqual(big.mul(tiny).toString(), new Frac(10n ** 400n * 3n + 1n, 21n * 10n ** 400n).toString());
  assert.strictEqual(big.toNumber(), Infinity);
  assert.strictEqual(tiny.toNumber(), 0);
  // num and den both beyond float range, value ordinary.
  assert.strictEqual(new Frac(10n ** 400n, 4n * 10n ** 400n).toNumber(), 0.25);
  assert.strictEqual(new Frac(2n * 10n ** 400n + 1n, 3n * 10n ** 400n).toNumber(), 2 / 3);
});

test('toNumber gives the nearest float', () => {
  assert.strictEqual(F('1/40').toNumber(), 0.025);
  assert.strictEqual(F('-29/20').toNumber(), -1.45);
  assert.strictEqual(F('1/3').toNumber(), 1 / 3);
  assert.strictEqual(F('0.1').toNumber(), 0.1);
  assert.strictEqual(F('0').toNumber(), 0);
  assert.strictEqual(Frac.fromNumber(Math.PI).toNumber(), Math.PI);
});
