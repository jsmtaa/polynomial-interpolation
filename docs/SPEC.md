# Specification

Source of truth: the professor's slides, "Polynomial Curve Fitting".

> Objective: Given the n points {(x₁, y₁), (x₂, y₂), …, (xₙ, yₙ)}, determine a polynomial
> function y = P(x) that will pass through the given points.

n points with distinct x-values → exactly one polynomial of degree at most n−1 passes
through all of them. This is **interpolation**, not regression (see D-001).

## Program flow

The program shows the same steps as the slides, in this order.

### 1. Input (three modes)

- **Manual:** a table of points. Each value may be an integer (`4`), a decimal (`-2.5`),
  or a fraction (`1/3`) (D-012). Points stay in the order entered (D-013).
- **Random:** the user picks how many points and the ranges for x and y. x-values are
  distinct, chosen with a Fisher–Yates shuffle (D-011).
- **Market data:** one stored Philippine dataset, loaded from a file in the repo (D-015,
  `docs/DATA.md`). Tentative: BSP peso–dollar rate, monthly averages (O-003).

Invalid input (empty, not a number, duplicate x, too many points) gives a clear message
and no result. At high degree the program shows a **warning** but still solves (D-014).

### 2. Substitution (slide 3)

For each point, substitute into P(x) = ax³ + bx² + cx + d (generalized to degree n−1) and
show the equation in both forms, as on the slides:

```
(4, 1):  a(4)³ + b(4)² + c(4) + d = 1   →   64a + 16b + 4c + d = 1
```

### 3. Matrix form

Write the system as **Ax = y** and show the augmented matrix **[A | y]**.

### 4. Gaussian elimination + back substitution

Show every row operation and the matrix after it, using exact fractions (D-003). Then
solve from the last row upward, showing each unknown's calculation.

### 5. Inverse (hidden by default)

A collapsed section that, when opened, computes **A⁻¹ by Gauss–Jordan elimination**,
shows its steps, and shows x = A⁻¹y giving the same coefficients, matching the slides'
"x = A⁻¹b" (D-006).

### 6. Verification (D-029)

A checklist on the page, each check marked **Pass** or **Fail** (word and icon, not colour
only). All checks are exact (D-003), so "pass" means exactly equal, not "close enough".

1. **Inputs:** n points, every value an exact number, n ≤ MAX_POINTS.
2. **Distinct x-values:** no two points share an x (otherwise no unique polynomial).
3. **Matrix built correctly:** every row of A equals [xᵢ^(n−1), …, xᵢ, 1], recomputed.
4. **Unique solution:** after elimination A is upper triangular and every pivot is
   nonzero (so det A ≠ 0).
5. **Solution solves the system:** A·c = y exactly, row by row (residual 0).
6. **Curve through every point:** P(xᵢ) = yᵢ exactly for each point, one line per point
   in its point colour.
7. **Degree:** n coefficients, degree n − 1.
8. **Inverse cross-check** (only when the inverse is computed, D-006): A·A⁻¹ = I and
   A⁻¹y equals the elimination coefficients. Until then it shows "not run" with a button
   that runs it.

### 7. Result

- The equation y = P(x). Coefficients switch between **exact fractions** and
  **decimals** with a toggle (D-007, D-008).
- A graph of P(x) with the input points marked (D-010). In market mode the x-axis shows
  month names (D-015).

## Notation

- Unknown coefficients are named a, b, c, … with **a multiplying the highest power**,
  as on the slides.
- The right-hand side vector is called **y**. The slides call it b, which clashes with
  the coefficient b.

## Acceptance example (from the slides)

Points, in this order: (−1, 0), (0, 2), (4, 1), (2, 3)

Expected: **P(x) = (1/40)x³ − (21/40)x² + (29/20)x + 2**
(decimal: 0.025x³ − 0.525x² + 1.45x + 2).

Check: P(−1) = 0, P(0) = 2, P(4) = 1, P(2) = 3.

## Out of scope

- Regression or least squares (the slides' scatter-and-line sketch is the contrast case).
- Piecewise interpolation or splines (output is many polynomials, not one).
- Methods that skip the matrix (Newton, barycentric). Possible future extension (D-002).
- Summarizing, windowing, or picking out parts of the user's data. That is the user's
  job (D-021).
- Forecasting outside the data range.
- Presentation or explanation content on the site. The presentation is a separate
  slideshow (D-016).
