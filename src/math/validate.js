// PCF.validate: turns the text the user typed into exact points, or one clear error.
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  const Frac = PCF.Frac;

  function parsePoints(rows) {
    const fail = (error) => ({ points: [], error });
    const max = PCF.config.MAX_POINTS;

    if (rows.length < 1) return fail('Enter at least one point.');
    if (rows.length > max) return fail('At most ' + max + ' points are allowed.');

    const points = [];
    for (let i = 0; i < rows.length; i++) {
      const point = {};
      for (const field of ['x', 'y']) {
        const text = String(rows[i][field] ?? '').trim();
        if (text === '') return fail('Row ' + (i + 1) + ': ' + field + ' is empty.');
        try {
          point[field] = Frac.parse(text);
        } catch (err) {
          return fail('Row ' + (i + 1) + ', ' + field + ': ' + err.message);
        }
      }
      points.push(point);
    }

    // Compared as fractions, so "0.5" and "1/2" count as the same x.
    // Two points with one x would need two y-values there, which no function has,
    // and the matrix would have two equal rows (singular).
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        if (points[i].x.equals(points[j].x)) {
          return fail('Rows ' + (i + 1) + ' and ' + (j + 1) + ' have the same x-value. Each x may appear only once.');
        }
      }
    }
    return { points, error: null };
  }

  PCF.validate = { parsePoints };
})();
