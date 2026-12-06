# Market data

Status: **raw file saved** (2026-12-06, from the file timestamp), waiting for M10. Dataset decided (D-022): BSP Table 12,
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

(empty: fill in when the data is prepared)
