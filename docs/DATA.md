# Market data

Status: **prepared** (2026-12-06), see the Preparation log. Dataset decided (D-022): BSP Table 12,
monthly averages. Range decided (D-023): 2025-01 to 2026-11, 23 points. Raw file:
`data/raw/bsp-php-usd-2022-01-to-2026-11.html` (the Table 12 page saved as "Webpage, HTML only").

## Provenance rules

- The raw download goes in `data/raw/` **unchanged**, named
  `<source>-<what>-<from>-to-<to>.<ext>`, e.g. `bsp-php-usd-2025-01-to-2026-11.csv`.
  No agent edits raw files.
- `data/market.js` is **generated** from the raw file by a script in `tools/`. Do not
  edit it by hand, so the conversion can be repeated and defended.
- Every preparation choice (averaging, rounding, months left out) is written down in
  this file under "Preparation log".

## Format of `data/market.js`

```js
(function () {
  'use strict';
  const PCF = globalThis.PCF;
  PCF.data = PCF.data || {};
  PCF.data.market = {
    title: 'Philippine peso per US dollar, monthly average',
    unit: 'PHP per USD',
    source: 'Bangko Sentral ng Pilipinas, Table 12: Philippine Peso per US Dollar Exchange Rate',
    sourceUrl: 'https://www.bsp.gov.ph/statistics/external/tab12_pus_data.aspx',
    downloaded: 'YYYY-MM-DD',
    rawFile: 'data/raw/<file name>',
    method: 'Monthly averages as published by BSP (4 decimal places); no averaging or rounding by us',
    isSample: false,            // true only for placeholder data
    points: [
      // x and y are strings so they parse exactly with PCF.Frac.parse
      { label: '2025-01', x: '1', y: '58.1234' },
    ],
  };
})();
```

Until real data exists, `data/market.js` may hold placeholder points with
`isSample: true`. The UI must then label them clearly as sample data.

## Preparation log

**2026-12-06: data/market.js generated** by `node tools/make-market.js` from
`data/raw/bsp-php-usd-2022-01-to-2026-11.html` (BSP Table 12 page,
https://www.bsp.gov.ph/statistics/external/tab12_pus_data.aspx, downloaded 2026-12-06, saved unchanged).

- The page is read as windows-1252, as it declares.
- Only the **Monthly Average** block is used: the 12 month rows between the "Monthly Average"
  and "End-of-Period" headings. End-of-Period and the yearly Average, % Appreciation and
  Volatility rows are ignored.
- Range (D-023, set by `FROM`/`TO` in the script because O-005 is open): **2025-01 to
  2026-11, 23 months**, x = 1..23 in month order. No month is missing in this range.
- y-values are copied **exactly as printed** (4 decimal places, as text). No averaging,
  rounding or other changes by us.
- `tests/market.test.js` checks that `data/market.js` equals the tool's output and
  spot-checks values against the raw file (e.g. 2025-01 = 58.3906, 2026-11 = 63.5581).
