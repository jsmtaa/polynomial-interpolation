// PCF.Frac: exact rational numbers p/q with BigInt numerator and denominator (D-003).
// Every math value in the program is a Frac, so no rounding ever happens while solving.
(function () {
  'use strict';
  const PCF = globalThis.PCF;

  // Typing "1e999999999" would make a number with a billion digits and freeze the page.
  const MAX_EXPONENT = 1000;

  function abs(n) {
    return n < 0n ? -n : n;
  }

  // Euclid's algorithm: gcd(a, b) = gcd(b, a mod b).
  function gcd(a, b) {
    a = abs(a);
    b = abs(b);
    while (b !== 0n) [a, b] = [b, a % b];
    return a;
  }

  function pow10(k) {
    return 10n ** BigInt(k);
  }

  // The first `sig` significant digits of |value| (rounded half up) and the
  // power of ten of the first digit, computed with BigInt only (no floats).
  // For 0.0123456 with sig = 3: { digits: '123', exp: -2 }.
  function sigDigits(f, sig) {
    const n = abs(f.num);
    const d = f.den;
    // Guess the exponent from the digit counts, then correct it so 10^exp <= n/d < 10^(exp+1).
    let exp = String(n).length - String(d).length;
    const atLeast = (e) => (e >= 0 ? n >= d * pow10(e) : n * pow10(-e) >= d);
    while (!atLeast(exp)) exp--;
    while (atLeast(exp + 1)) exp++;

    // m = round(n/d · 10^(sig-1-exp)), an integer with `sig` digits.
    const k = sig - 1 - exp;
    const top = k >= 0 ? n * pow10(k) : n;
    const bottom = k >= 0 ? d : d * pow10(-k);
    let m = (2n * top + bottom) / (2n * bottom);
    // Rounding up can add a digit (9.999995 → 10.0000).
    if (m === pow10(sig)) {
      m /= 10n;
      exp++;
    }
    return { digits: String(m), exp };
  }

  class Frac {
    // Always stored in lowest terms with den > 0, so equal values have equal num and den.
    constructor(num, den = 1n) {
      if (den === 0n) throw new Error('Division by zero.');
      if (den < 0n) {
        num = -num;
        den = -den;
      }
      const g = gcd(num, den);
      this.num = g > 1n ? num / g : num;
      this.den = g > 1n ? den / g : den;
      Object.freeze(this);
    }

    static of(n) {
      if (typeof n === 'bigint') return new Frac(n);
      if (!Number.isInteger(n)) throw new Error(n + ' is not an integer.');
      return new Frac(BigInt(n));
    }

    // Exact value of a float. Doubling a float is exact, so after k doublings
    // v·2^k is an integer and v = (v·2^k) / 2^k with no rounding.
    static fromNumber(v) {
      if (!Number.isFinite(v)) throw new Error(v + ' is not a finite number.');
      let den = 1n;
      while (!Number.isInteger(v)) {
        v *= 2;
        den *= 2n;
      }
      return new Frac(BigInt(v), den);
    }

    static parse(text) {
      const s = String(text).trim();
      const bad = new Error('"' + s + '" is not a number.');

      const frac = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
      if (frac) {
        if (BigInt(frac[2]) === 0n) throw new Error('"' + s + '" divides by zero.');
        return new Frac(BigInt(frac[1]), BigInt(frac[2]));
      }

      // Decimal "-2.5" = -25 / 10; exponent "1.5e-3" multiplies by 10^-3.
      const dec = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
      if (!dec) throw bad;
      const [, sign, whole, fracDigits = '', expText = '0'] = dec;
      if (whole === '' && fracDigits === '') throw bad;
      const exp = Number(expText) - fracDigits.length;
      if (Math.abs(Number(expText)) > MAX_EXPONENT) throw new Error('"' + s + '" is too large or too small.');
      let num = BigInt((whole || '0') + fracDigits);
      if (sign === '-') num = -num;
      return exp >= 0 ? new Frac(num * pow10(exp)) : new Frac(num, pow10(-exp));
    }

    add(g) {
      return new Frac(this.num * g.den + g.num * this.den, this.den * g.den);
    }
    sub(g) {
      return new Frac(this.num * g.den - g.num * this.den, this.den * g.den);
    }
    mul(g) {
      return new Frac(this.num * g.num, this.den * g.den);
    }
    div(g) {
      if (g.num === 0n) throw new Error('Division by zero.');
      return new Frac(this.num * g.den, this.den * g.num);
    }
    neg() {
      return new Frac(-this.num, this.den);
    }

    isZero() {
      return this.num === 0n;
    }
    sign() {
      return this.num > 0n ? 1 : this.num < 0n ? -1 : 0;
    }
    cmp(g) {
      return this.sub(g).sign();
    }
    equals(g) {
      return this.num === g.num && this.den === g.den;
    }

    toString() {
      return this.den === 1n ? String(this.num) : this.num + '/' + this.den;
    }

    // D-008: `sig` significant digits; scientific notation when |v| < 1e-4 or |v| >= 1e6.
    // The thresholds are checked after rounding, so 999999.7 shows as 1e+6, not 1000000.
    toDecimal(sig = 6) {
      if (this.num === 0n) return '0';
      const sign = this.num < 0n ? '-' : '';
      const { digits, exp } = sigDigits(this, sig);
      const trim = (s) => s.replace(/0+$/, '');

      if (exp < -4 || exp >= 6) {
        const rest = trim(digits.slice(1));
        return sign + digits[0] + (rest ? '.' + rest : '') + 'e' + (exp < 0 ? '-' : '+') + Math.abs(exp);
      }
      let whole, fraction;
      if (exp >= 0) {
        const padded = digits.padEnd(exp + 1, '0');
        whole = padded.slice(0, exp + 1);
        fraction = padded.slice(exp + 1);
      } else {
        whole = '0';
        fraction = '0'.repeat(-exp - 1) + digits;
      }
      fraction = trim(fraction);
      return sign + whole + (fraction ? '.' + fraction : '');
    }

    // Nearest float, for the graph only. Going through a 20-digit decimal string
    // avoids Number(num) overflowing when num or den has hundreds of digits.
    toNumber() {
      if (this.num === 0n) return 0;
      const { digits, exp } = sigDigits(this, 20);
      return Number((this.num < 0n ? '-' : '') + digits[0] + '.' + digits.slice(1) + 'e' + exp);
    }
  }

  PCF.Frac = Frac;
})();
