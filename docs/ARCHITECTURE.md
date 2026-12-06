# Architecture

## File layout (target)

```
index.html                 page markup + <script> tags in load order          [ui]
styles/main.css            all styling                                         [ui]
vendor/chart.umd.min.js    Chart.js 4.4.1, stored locally (D-017)              [ui]
vendor/fonts/              .woff2 fonts + licence files (D-024)                [ui]
src/namespace.js           creates the global PCF object                       [math]
src/config.js              PCF.config: limits and thresholds                   [math]
src/math/fraction.js       PCF.Frac: exact rational numbers (BigInt)           [math]
src/math/matrix.js         PCF.matrix: Vandermonde, elimination, inverse       [math]
src/math/polynomial.js     PCF.poly: exact evaluation, graph sampling          [math]
src/math/validate.js       PCF.validate: parse and check user input            [math]
src/math/random.js         PCF.random: Fisher–Yates random points              [math]
src/math/fit.js            PCF.fit: the full pipeline used by the UI           [math]
src/math/verify.js         PCF.verify: the verification checklist (D-029)      [math]
data/market.js             PCF.data.market: the stored dataset (docs/DATA.md)  [math]
data/raw/                  raw files downloaded by the user (no agent edits)   [user]
src/ui/*.js                rendering and event wiring (internal to ui)         [ui]
tests/load.js              loads the math scripts into Node for tests          [math]
tests/*.test.js            node:test tests                                     [math]
tools/                     Node scripts, e.g. raw CSV → data/market.js         [math]
```

Until task U1 lands, the old single-file `index.html` remains the working app.

## Ownership

| Agent | Paths |
|---|---|
| orchestrator | `CLAUDE.md`, `README.md`, `package.json`, `.gitignore`, `docs/`, `.claude/` |
| math | `src/namespace.js`, `src/config.js`, `src/math/`, `tests/`, `tools/`, `data/` (except `data/raw/`) |
| ui | `index.html`, `styles/`, `src/ui/`, `vendor/` |

## Loading (D-018)

Classic scripts, in this order in `index.html`:

1. `vendor/chart.umd.min.js`
2. `src/namespace.js`
3. `src/config.js`
4. `src/math/fraction.js`, `matrix.js`, `polynomial.js`, `validate.js`, `random.js`, `verify.js`, `fit.js`
5. `data/market.js`
6. `src/ui/*.js` (ui decides the order among these)

Rules for each script file:

- Wrap the whole file in an IIFE: `(function () { 'use strict'; ... })();`. All classic
  scripts share one global scope, so a top-level `const` in two files would collide.
- The only global a file may touch is `PCF`, via `globalThis.PCF`. Don't use `window`:
  the tests run in Node.
- `src/namespace.js` does `globalThis.PCF = globalThis.PCF || {};`.

Tests: `tests/load.js` reads `index.html`, takes the `<script src>` paths in order,
**skips `vendor/` and `src/ui/`**, runs the rest in one `node:vm` context, and returns
that context's `PCF`. The tests therefore always load exactly what the page loads.

## API contract (math → ui)

This is the boundary between the agents. Changes go through the orchestrator (see
`CLAUDE.md`, rule 2). All math values are `Frac`, never JS numbers, except for graph
sampling. Row and column indexes are **0-based** in data; the UI displays them 1-based.

### `PCF.config`

```
MAX_POINTS        number   limit on points (temporary 10 until O-002 is decided)
WARN_DEGREE       number   degree at which the UI shows the warning (D-014)
RANDOM_LIMITS     { maxN, minX, maxX, minY, maxY, maxDecimals }  allowed range of random settings
```

### `PCF.Frac` — immutable exact fraction

```
Frac.parse(text: string) → Frac
    Accepts integers "4", decimals "-2.5" / "1.5e-3", fractions "p/q" with integer p and q.
    Throws Error with a short, user-facing message if the text is invalid or q = 0.
Frac.of(n: number | bigint) → Frac        n must be an integer (throws otherwise)
Frac.fromNumber(v: number) → Frac         exact value of a finite float (for graph sample x's)
f.num, f.den : bigint                     lowest terms, den > 0
f.add(g) f.sub(g) f.mul(g) f.div(g) f.neg() → Frac     (div by zero throws)
f.isZero() → boolean    f.equals(g) → boolean    f.cmp(g) → -1 | 0 | 1    f.sign() → -1 | 0 | 1
f.toString() → string          "p/q" or "p"                     (D-008, fraction mode)
f.toDecimal(sig = 6) → string  per D-008, computed exactly      (D-008, decimal mode)
f.toNumber() → number          nearest float (graphs only)
```

### `PCF.matrix`

```
vandermonde(xs: Frac[]) → Frac[][]
    Row i = [xᵢ^(n−1), …, xᵢ², xᵢ, 1]  (highest power first, D-001 / slides)

gaussianEliminate(A: Frac[][], y: Frac[]) → { coeffs: Frac[], steps: Step[] }
    Pivoting per D-004. Throws Error("singular...") if no nonzero pivot exists.

gaussJordanInverse(A: Frac[][]) → { inverse: Frac[][], steps: Step[] }
```

`Step` objects. Every `matrix` is a **snapshot** taken at that moment (an augmented
n × (n+1) matrix for elimination, n × 2n `[A | I]` for the inverse):

```
{ type: 'augmented',  matrix }
{ type: 'swap',       rows: [i, j], matrix }
{ type: 'scale',      row: i, factor: Frac, matrix }                     (Gauss–Jordan only)
                      row[i] ← factor · row[i], with factor = 1/pivot
{ type: 'eliminate',  pivot: [r, c], ops: [{ target: i, source: r, factor: Frac }], matrix }
                      each op means: row[target] ← row[target] − factor · row[source]
{ type: 'triangular', matrix }                                           (elimination done)
{ type: 'back',       lines: [{ unknown: i, rhs: Frac,
                                terms: [{ coef: Frac, unknown: j }],
                                diag: Frac, value: Frac }] }
                      unknown_i = (rhs − Σ coef·unknown_j) / diag = value
{ type: 'identity',   matrix }                                           (Gauss–Jordan done)
```

Steps carry **data, not text**: the UI writes the sentences and formats numbers through
the fraction/decimal toggle (D-007).

### `PCF.poly`

```
evaluate(coeffs: Frac[], x: Frac) → Frac            exact, Horner's method; coeffs highest power first
sample(coeffs: Frac[], xMin: number, xMax: number, count: number) → [{ x: number, y: number }]
    for the graph; evaluates exactly, then converts (D-010)
```

### `PCF.validate`

```
parsePoints(rows: [{ x: string, y: string }]) → { points: [{ x: Frac, y: Frac }], error: string | null }
    Checks: at least 1 point, at most config.MAX_POINTS, every value parses, distinct x.
    error is a user-facing sentence (mention the row number when relevant).
```

### `PCF.random`

```
randomPoints({ n, minX, maxX, minY, maxY, decimals }) → [{ x: Frac, y: Frac }]
    Distinct integer x via Fisher–Yates (D-011); y with `decimals` decimal places.
    Throws Error if the x range holds fewer than n integers or settings exceed config.RANDOM_LIMITS.
```

### `PCF.fit`

```
fitPolynomial(points: [{ x: Frac, y: Frac }]) → {
  degree:        number                  n − 1
  coeffs:        Frac[]                  highest power first (a, b, c, …)
  substitution:  [{ x: Frac, y: Frac, row: Frac[] }]   row = that point's row of A (slide 3 step)
  elimination:   Step[]                  from gaussianEliminate
  inverse():     { inverse, steps, coeffsViaInverse: Frac[] }   lazy and memoized (D-006)
  verification:  Check[]                 checks 1–7 of SPEC §6, computed in fitPolynomial
}
```

`inverse()` also returns `checks: Check[]` (check 8: ids `inverse-identity`,
`inverse-agrees`).

`PCF.verify.run(points, result) → Check[]` computes checks 1–7 from the points and a
result. It is separate so tests can pass a tampered result and see a check **fail**.
`PCF.verify.runInverse(points, result, inv) → Check[]` computes check 8 the same way
(`inv` is the `{ inverse }` from Gauss–Jordan); `inverse()` calls it.

```
Check = { id: 'inputs' | 'distinct-x' | 'vandermonde' | 'pivots' | 'residual'
              | 'through-points' | 'degree' | 'inverse-identity' | 'inverse-agrees',
          pass: boolean,
          items?: [{ index: i, pass: boolean, got: Frac, expected: Frac }] }
          items: per-row / per-point detail where it applies (vandermonde, residual,
          through-points); index is 0-based
          vandermonde items: got/expected are the first entry of that row that differs,
          or the row's first entry when the row matches
```

Checks carry data, not text: the UI writes the sentences (as with Step).

### `PCF.data.market`

Defined in `docs/DATA.md`.
