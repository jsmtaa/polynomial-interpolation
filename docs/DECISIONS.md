# Decisions

Decided items (D-xxx) are final until the user changes them. Open items (O-xxx) must not
be decided by agents. Only the orchestrator edits this file, on the user's instruction.
To change a decision: mark the old one `superseded by D-yyy` and add the new one.

## Decided

| ID | Decision | Why |
|---|---|---|
| D-001 | **Interpolation**, not regression: degree n−1 through all n points. | The professor's slides define the problem this way. |
| D-002 | The **matrix method** is the core of the project. Methods that skip the matrix (Newton, barycentric, splines, big-data handling) are set aside as a possible future extension. | The purpose of the project is to show matrix processes and linear algebra. |
| D-003 | **Exact rational arithmetic** (BigInt fractions) for solving and verifying. Floating-point numbers are used only for drawing the graph. | Removes rounding error completely. With floats and x = 1..n, verification fails from n = 10 (see Measurements). Also matches solving by hand with fractions. |
| D-004 | Pivoting: **swap rows only when the pivot is zero** (use the first row below with a nonzero entry). | Partial pivoting exists to reduce float rounding, which exact arithmetic doesn't have. This keeps the steps the same as solving by hand. |
| D-005 | Show the **substitution step** (each point → one equation, in both forms) before the matrix. | This is how slide 3 does it. |
| D-006 | Gaussian elimination + back substitution is the main method. **A⁻¹ by Gauss–Jordan** is in a section that is **hidden by default** and **computed only when opened** (lazy). | Matches the slides' x = A⁻¹b without slowing every solve. Computing the inverse takes more work than elimination, so the visible method stays elimination. |
| D-007 | *Superseded by D-025.* A **toggle switches all displayed numbers** (coefficients, matrices, steps) between exact fractions and decimals. Default: fractions. | The user wants both forms available. Applying the toggle everywhere keeps the display consistent. |
| D-008 | Number display. **Fraction mode:** `p/q` in lowest terms, or an integer. **Decimal mode:** 6 significant digits, switching to scientific notation (`1.23457e-5`) when \|v\| < 10⁻⁴ or \|v\| ≥ 10⁶. Decimals are computed **from the exact fraction**, never through a float. | Fixed decimal places hide tiny coefficients: the old program showed them as 0. Computing from the fraction avoids float overflow and underflow for huge numerators or denominators. |
| D-009 | **No rescaling of x.** The equation is in the original x. | Rescaling only fixes float rounding, which D-003 removes. |
| D-010 | Graph points are computed by **evaluating P exactly** at each sample x and only then converting to a float. | Float evaluation of high-degree polynomials can lose all accuracy through cancellation. |
| D-011 | Random mode: the user picks n and the x and y ranges. x-values are distinct integers chosen by a **Fisher–Yates shuffle**. Upper limits come from the benchmark (O-002). | Unbiased: every choice of x-values is equally likely, which can be proven. The old `sort(() => Math.random() - 0.5)` was biased. |
| D-012 | Manual input accepts **integers, decimals, and fractions** (`p/q`). | Exact arithmetic means typed fractions are kept exactly. |
| D-013 | Points stay **in the order entered**. No sorting. | Matches the slides, where (4, 1) comes before (2, 3). |
| D-014 | At high degree, show a **warning** ("the curve may swing strongly between points"). It never blocks solving. The threshold comes from the benchmark (O-002). | Runge's phenomenon is a property of the data. The user should see it, not be stopped by it. |
| D-015 | Market data: **monthly averages**, stored as a **`.js` file** in the repo. The user downloads the raw data. x = month index 1..n, and the graph labels the x-axis with month names. | `.js` loads offline on `file://` while `fetch()` does not. Monthly averages smooth out single-day spikes. Month indexes keep x small. |
| D-016 | **No explanation or presentation sections** on the site. | The presentation is a separate slideshow. |
| D-017 | Runs **locally** (double-click) and **online** for classmates. Chart.js is **stored in the repo** (vendored). | Works without internet during the defense. The hosting choice is O-007. |
| D-018 | **Split into files**, loaded as **classic scripts** that share one global namespace, `PCF`. | Easier to organize and test. ES modules are blocked on `file://`. |
| D-019 | Tests use **Node's built-in test runner**, with the slide example as a required test. | No dependencies, and it proves the program reproduces the professor's own example. |
| D-020 | The project uses **git**. The orchestrator commits. | History to fall back on, and evidence of iteration. |
| D-021 | The program interpolates **the raw points it is given**. Summarizing, splitting, or windowing data is the user's responsibility. For the market dataset, the project author is the user and documents the preparation in `docs/DATA.md`. | Summarizing requires knowing what the data means. The program would have to guess. |
| D-022 | Market dataset (was O-003): **BSP Table 12, Philippine Peso per US Dollar, monthly average** (PHP per USD, 4 decimals). Raw file: the Table 12 web page (`https://www.bsp.gov.ph/statistics/external/tab12_pus_data.aspx`) saved by the user as HTML. We use BSP's published monthly averages and do no averaging of our own. | Official central-bank source. BSP already publishes monthly averages (D-015), so there are no preparation choices to defend. The HTML page is the exact table the data was read from (checked value by value on 2026-12-06) and can be parsed in plain Node.js. |
| D-023 | Market range (was O-004): **2025-01 to 2026-11, 23 points**, x = 1..23 (D-015). | Recent and continuous, with no hand-picked months to justify. Degree 22 shows the swinging between points (D-014) while staying readable. |
| D-024 | Visual style (was O-006): **"worked solution on graph paper"**, light theme, per `docs/DESIGN.md`: point colour thread, real bracketed matrices with stacked fractions, elimination stepper with margin notes, numbered path, graph as the payoff. Fonts Fraunces, Atkinson Hyperlegible, IBM Plex Mono, stored in `vendor/fonts/` (OFL). | The user wants it distinct, beginner-friendly, and direct. Following one colour per point makes the matrix rows traceable back to the points, which is the core idea of the method. Fonts are stored locally to keep it offline (D-017). |
| D-025 | Same toggle as D-007, but the **default is decimals** (D-008 format). Fraction mode (stacked fractions) stays available. Solving stays exact (D-003). Swapped rows keep their point's colour (confirmed by the user, 2026-12-06). | The user tested the page: stacked fractions make larger matrices look too complicated; decimals are the standard, easier reading. Exact arithmetic underneath is unchanged, so nothing is lost. |
| D-026 | Design round 2 per `docs/DESIGN.md` items 6–10: hover-to-trace a point, answer first (points + graph at the top), logo mark, sticky progress route, decimal/fraction switch. Skipped: fading zeros, handwritten notes, print layout, click-to-add points. UI guardrails: typeui fundamentals skill (`.claude/skills/typeui-fundamentals`). | Chosen by the user after the first test. Hover-tracing makes the colour thread interactive, which helps beginners follow one point through the method. Answer first puts the result where it is seen. |
| D-027 | Colour refinement per `docs/DESIGN.md` items 11–14: colour budget, Okabe–Ito-based point palette, ink-blue accent separate from the points, lifted panels. Considered and not chosen: typeui "riso" and "terracotta" styles. | Checked against the typeui fundamentals: 7 strong point colours plus a rust accent competed for attention, the rust was close to two point colours, and several point colours were hard to tell apart with colour blindness. Okabe–Ito is a published colour-blind-safe palette. |
| D-028 | Limits (was O-002): **MAX_POINTS = 25**, **WARN_DEGREE = 10**, **RANDOM_LIMITS = { maxN: 25, minX: −100, maxX: 100, minY: −100, maxY: 100, maxDecimals: 2 }**. No fraction speed-up for now. | From the M9 benchmark (see Measurements, 2026-12-06): the answer is always exact, so the limit is about time. At 25 points the slowest realistic input solves in about 0.5–1 s; at 30 the hidden inverse takes 3–6 s and at 40 the solve takes 5–8 s. 25 covers the 23-month market set (D-023) with room. The warning starts at degree 10 because that is where Runge swinging becomes clearly visible for evenly spaced x, so the market set (degree 22) shows it (D-014). The random x range is the one the benchmark measured (wider x makes the fractions bigger and slower); y stays in [−100, 100] for a readable graph scale; 2 decimals matches typed values, since more decimals make the fractions bigger. |
| D-029 | Verification (was O-001): an exact **checklist** shown on the page with Pass/Fail per check (SPEC §6): inputs, distinct x, matrix rebuilt, nonzero pivots, A·c = y, P(xᵢ) = yᵢ per point, degree, and the inverse cross-check when the inverse is computed. Tests must show each check can **fail** on a tampered result. | The user wants the answer proven technically and visibly. Exact arithmetic makes every check an equality, so a pass is a proof for that input, not a tolerance. A check that can never fail proves nothing, hence the tampering tests. |

## Open

| ID | Question | Notes |
|---|---|---|
| O-005 | **Market sub-range:** can the user pick which months to fit? | Undecided (user left it open on 2026-12-06). Until decided, `data/market.js` holds only the D-023 range. The converter takes the range as a setting, so including more months later is a re-run, not a rewrite. |
| O-007 | **Hosting** for classmates (e.g. GitHub Pages). | Static site, so any static host works. |
| O-008 | **Deadline.** | Not given yet. |

## Measurements

**2026-12-05: float solver from the original `index.html`.** Known polynomials with
coefficients in [−1, 1], solved by Gaussian elimination with partial pivoting and
checked by the program's own PASS test.

| n (degree) | Condition number, x = 1..n | PASS | Condition number, x in [−1, 1] | PASS |
|---|---|---|---|---|
| 6 (5) | 1.2e6 | yes | 1.9e2 | yes |
| 9 (8) | 6.4e10 | yes | 6.6e3 | yes |
| 10 (9) | 3.3e12 | **no** | 2.1e4 | yes |
| 13 (12) | 7.8e17 | no (error 0.26) | 5.9e5 | yes (error 4e-12) |
| 20 (19) | 3.1e31 | no (error 7e11) | 1.8e9 | yes (error 2e-9) |

Conclusion: with floats, the old limit of 10 points was already at the failure point for
day or month numbers. This led to D-003.

**2026-12-06: exact solver benchmark (task M9, `node tools/benchmark.js`).** Single runs
on Node 24, milliseconds; timings vary up to about 3× between runs. Every run was exact
(P(xᵢ) = yᵢ checked). Inputs: *typed* = x with 1 decimal in [−20, 20], y with 2 decimals
in [−100, 100]; *random* = integer x in [−100, 100], y with 2 decimals; *market* = x = 1..n,
y like 58.1234.

| n | typed: solve / inverse | random: solve / inverse | market: solve / inverse |
|---|---|---|---|
| 10 | 10 / 11 | 7 / 7 | 1.5 / 3 |
| 20 | 188 / 510 | 194 / 530 | 19 / 47 |
| 23 | 376 / 1,504 | 607 / 456 | 105–499 / 224–346 |
| 25 | 552 / 661 | 1,117 / 1,022 | 60 / 142 |
| 30 | 1,378 / 2,998 | 1,037 / 2,698 | 176 / 952 |
| 40 | 8,145 / 17,895 | 5,511 / 8,231 | 915 / 2,149 |
| 50 | 32,592 / 89,475 | (stopped at 45) | 6,948 / 10,364 |

About 90% of the time is spent in the gcd of large BigInt fractions. The numbers grow
because exact elimination keeps every digit, which is the price of D-003.
Conclusion: D-028 (25 points).
