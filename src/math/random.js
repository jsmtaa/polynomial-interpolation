// PCF.random: random points with distinct integer x-values (D-011).
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const Frac = PCF.Frac;

  // Whole number from 0 to k − 1, each equally likely.
  function randomIndex(k) {
    return Math.floor(Math.random() * k);
  }

  function checkSettings({ n, minX, maxX, minY, maxY, decimals }) {
    const L = PCF.config.RANDOM_LIMITS;
    if (![n, minX, maxX, minY, maxY, decimals].every(Number.isInteger)) {
      throw new Error('Random settings must be whole numbers.');
    }
    if (n < 1 || n > L.maxN) throw new Error('Number of points must be from 1 to ' + L.maxN + '.');
    if (minX < L.minX || maxX > L.maxX) throw new Error('x must stay between ' + L.minX + ' and ' + L.maxX + '.');
    if (minY < L.minY || maxY > L.maxY) throw new Error('y must stay between ' + L.minY + ' and ' + L.maxY + '.');
    if (minX > maxX || minY > maxY) throw new Error('The minimum must not be larger than the maximum.');
    if (decimals < 0 || decimals > L.maxDecimals) throw new Error('Decimal places must be from 0 to ' + L.maxDecimals + '.');
    if (maxX - minX + 1 < n) throw new Error('The x range holds only ' + (maxX - minX + 1) + ' whole numbers, fewer than ' + n + ' points.');
  }

  function randomPoints(settings) {
    checkSettings(settings);
    const { n, minX, maxX, minY, maxY, decimals } = settings;

    const xs = [];
    for (let x = minX; x <= maxX; x++) xs.push(x);

    // Fisher–Yates, stopped after n positions. Position i gets a uniform pick from the
    // xs not used yet (indexes i..end). So any ordered choice of n distinct x-values has
    // probability 1/N · 1/(N−1) · … · 1/(N−n+1), the same for all: unbiased. The old
    // sort(() => Math.random() − 0.5) was not, because sorting assumes a consistent order.
    for (let i = 0; i < n; i++) {
      const j = i + randomIndex(xs.length - i);
      [xs[i], xs[j]] = [xs[j], xs[i]];
    }

    // y = k / 10^decimals with k a whole number, so y has at most `decimals` decimal
    // places and is exact. k is uniform over every such value from minY to maxY.
    const scale = 10 ** decimals;
    return xs.slice(0, n).map((x) => {
      const k = minY * scale + randomIndex((maxY - minY) * scale + 1);
      return { x: Frac.of(x), y: new Frac(BigInt(k), BigInt(scale)) };
    });
  }

  PCF.random = { randomPoints };
})();
