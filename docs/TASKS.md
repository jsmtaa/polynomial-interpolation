# Task board

Status values: `todo` · `in progress` · `blocked` (give the reason) · `review` · `done`
(only the orchestrator sets `done`). Agents update only the status and notes of their
own tasks. The orchestrator adds tasks.

Order: M1 → M2 → M3–M7 (any order) → M8 → M9. U1 can start after M1. U2–U5 start after M8.

## Math agent

| ID | Status | Depends | Task | Done when |
|---|---|---|---|---|
| M1 | done: load.js reads index.html (fixed list removed after U1 landed); config values temporary (O-002) | — | Scaffolding: `src/namespace.js`, `src/config.js` (MAX_POINTS = 10 for now), `tests/load.js` per ARCHITECTURE "Loading". Until U1 rewrites `index.html`, `load.js` may take a fixed list of scripts, but it must switch to reading `index.html` once U1 lands. | `npm test` runs (even with 0 tests) |
| M2 | done: Frac per contract; decimal mode trims trailing zeros, exponent shown as e-5 / e+6 | M1 | `PCF.Frac` per the contract, including `toDecimal` per D-008 | Tests cover parsing (int, decimal, exponent, p/q, invalid), arithmetic, lowest terms, sign normalization, D-008 boundaries (10⁻⁴, 10⁶), huge values |
| M3 | done: slide example exact; it needs two zero-pivot swaps, both checked in tests | M2 | `matrix.vandermonde`, `matrix.gaussianEliminate` with Step data, pivoting per D-004 | **Slide example** gives exactly 1/40, −21/40, 29/20, 2. A zero-pivot case produces a `swap` step. Singular input throws. |
| M4 | done: scale step means row ← factor · row (factor = 1/pivot), see Requests | M3 | `matrix.gaussJordanInverse` | A·A⁻¹ = I exactly, and A⁻¹y equals the elimination result for the slide example and for random cases |
| M5 | done: evaluate by Horner; sample converts each x exactly with Frac.fromNumber, evaluates, then converts | M2 | `PCF.poly.evaluate`, `PCF.poly.sample` (D-010) | P(xᵢ) = yᵢ exactly for the slide example. `sample` returns `count` points in [xMin, xMax]. |
| M6 | done: messages name the row and field; duplicates compared as fractions (0.5 = 1/2) | M2 | `PCF.validate.parsePoints` | Each error case has a test and a clear message |
| M7 | done: partial Fisher–Yates; points come out in shuffled (unsorted) order | M2 | `PCF.random.randomPoints`, Fisher–Yates (D-011) | Distinct x, within range, correct decimals. Throws on impossible settings. A comment explains why Fisher–Yates is unbiased. |
| M8 | done: slide example end to end; inverse() lazy and memoized (tested with a call counter) | M3–M7 | `PCF.fit.fitPolynomial` (leave out `verification`: O-001) | Slide example end to end. `inverse()` is lazy (not computed until called). |
| M9 | done: tools/benchmark.js (seeded, 20 s budget per input style); table and proposal in report, config unchanged (O-002) | M8 | **Benchmark** for O-002: time `fitPolynomial` and `inverse()` for n = 5…60 with realistic inputs (manual-style decimals, random-mode ranges, market-scale values like 58.1234). Put the script in `tools/`. | A table of n vs time and fraction size, plus a **proposal** for MAX_POINTS, WARN_DEGREE, and RANDOM_LIMITS, reported to the orchestrator. Rendering cost gets checked with ui later. |
| M10 | done: tools/make-market.js → data/market.js (23 points, Monthly Average only); test checks file = tool output and spot values; Preparation log text in report | M8 | `tools/` script: raw HTML (D-022) → `data/market.js` per `docs/DATA.md`, range per D-023 given as a setting (O-005 is open). Fill in the Preparation log. | `data/market.js` has 23 points, 2025-01 (x = 1) to 2026-11 (x = 23), y exactly as printed in the raw file. A test checks a few values against the raw file. Raw file: `data/raw/bsp-php-usd-2022-01-to-2026-11.html` (Excel-exported HTML, declares windows-1252). |
| M11 | done: verify.run (checks 1–7) and verify.runInverse (check 8); each check has an isolating tamper test | M8 | `src/math/verify.js`: `PCF.verify.run` and `verification` in `fitPolynomial`; check 8 in `inverse()` (D-029, contract). | Slide example: all pass. For each check, a test with a tampered result (wrong coeff, wrong matrix entry, zero pivot, duplicate x, …) makes exactly that check fail. |

## UI agent

| ID | Status | Depends | Task | Done when |
|---|---|---|---|---|
| U1 | done | M1 | Apply the design in `docs/DESIGN.md` (D-024): fonts into `vendor/fonts/`, design system and page shell (the numbered path, matrix/fraction/stepper styles). Split the old `index.html`: markup in `index.html`, CSS in `styles/main.css`, Chart.js 4.4.1 into `vendor/`, script tags in the ARCHITECTURE order, UI code in `src/ui/`. The old inline math is removed once M8 exists. Until then it can stay in a temporary `src/ui/legacy-math.js`. | Page works by double-click with no network and no console errors. Note (ui): done in headless Edge; still solves with temporary `src/ui/legacy-math.js` (floats) until M8. Round 2 (D-026) items 6–10 built. |
| U2 | review | M8 | Input: manual table taking text (fractions allowed) → `validate.parsePoints`. Random controls (n, ranges within `config.RANDOM_LIMITS`). Market mode from `PCF.data.market` (label sample data). Degree warning (D-014). | Each mode fills the table and solves. Errors show inline. |
| U3 | review | M8 | Steps: substitution in both forms (slide 3), augmented matrix, elimination steps with pivot highlight, back substitution. **Global fraction/decimal toggle** (D-007, D-008). | Slide example reads like the slides. The toggle reformats everything without solving again. Note (ui): the number switch (D-025/D-026) was built in U1; at M8 only `text()` in `src/ui/view.js` changes to Frac. |
| U4 | review | M8 | Hidden "Inverse (Gauss–Jordan)" section (`<details>`). Calls `result.inverse()` only when opened (D-006). | Closed: inverse is never computed. Open: steps are shown and x = A⁻¹y matches. |
| U5 | review | M8 | Result: equation text (following the toggle), graph from `poly.sample`, month labels in market mode | Slide example graph passes through the 4 points |
| U6 | in progress | M11 | Verification checklist display (D-029, SPEC §6): its own step on the path and route, Pass/Fail with icon + word, per-point lines in point colours (traceable), a summary next to the answer ("7 of 7 checks passed"), check 8 "not run" + button until the inverse is computed. | Slide example: all pass. A forced failure (dev only, e.g. from a test page or console) shows Fail clearly. |
| U7 | review | — | Graph: the curve must pass visibly through every dot. Sample each gap between consecutive x-values separately with `PCF.poly.sample` and join them, so every xᵢ is a sample point. | Slide example, market and a 25-point random set: the line goes through the centre of every dot. |

## Orchestrator

| ID | Status | Task |
|---|---|---|
| X1 | blocked | `git init` and first commit. Blocked: git is not installed on this machine. |
| X2 | todo | Review and integrate each `review` task, then commit |
| X3 | todo | Remove the old single-file code once U1–U5 are done |
| X4 | blocked | Online hosting (O-007) |

## Requests

Cross-agent requests and contract-change proposals go here, as
`- [from → to] request (task ID)`. The orchestrator resolves them.

- [math → orchestrator] Contract clarification for the `scale` step: add "means row[i] ← factor · row[i]" (factor = 1/pivot), as implemented in M4. The contract gives the fields but not the meaning. (M4) **Resolved:** added to the contract.
- [math → orchestrator] Contract addition: `PCF.verify.runInverse(points, result, inv) → Check[]` (check 8). `inverse()` calls it to fill `checks`; it is a separate function so tests can pass a tampered inverse, like `run`. Also note for `vandermonde` items: `got`/`expected` are the first entry where the row differs (the first entry when the row matches). (M11) **Resolved:** added to the contract.
