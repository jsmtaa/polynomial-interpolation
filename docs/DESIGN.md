# Design brief (D-024)

The user's brief: simple, but **distinct**, not the usual student project. Light (not dark
mode). Clean and well formatted. Understandable by **beginners**. Fonts that are not the
basic ones. Direct, no filler, but with **charm**.

## Concept: "the worked solution on graph paper"

The page reads like a neat, worked solution in a math notebook: warm paper, ink, one
accent colour, and margin notes. It borrows *ideas* (not looks) from math tools:

| Idea | Taken from |
|---|---|
| A clean graph that is the visual payoff | Desmos |
| The solution as a sequence of clear steps | Wolfram\|Alpha step-by-step |
| Friendly, plain-language one-liners for beginners | Brilliant |
| **One colour per object, kept everywhere it appears** | 3Blue1Brown |
| Notes in the margin next to the thing they describe | Distill.pub |

## Signature elements (these make it unique; build all of them)

1. **Point colour thread.** Each point Pᵢ gets a colour from a fixed palette. The same
   colour marks it in the input table, its substitution equation, its row tag in every
   matrix, and its dot on the graph. A beginner can follow "point 2" from start to end.
   Colour is never the only cue: the label `P2` / `R2` is always shown too. Past the
   palette length, colours repeat; the labels keep it unambiguous.
2. **Real matrices.** Tall bracket borders, columns aligned, a vertical bar for the
   augmented part `[A | y]`. In fraction mode, fractions are **stacked** (numerator
   over denominator), not `p/q`. Built with HTML/CSS, no math-typesetting library.
3. **Elimination as a stepper.** One step at a time with Previous / Next and a "show all"
   option. The changed row is highlighted, the pivot is circled, and the row operation
   (`R2 ← R2 − 3·R1`) is written as a **margin note** beside the row it changed. This
   keeps 20+ point problems readable instead of a wall of matrices.
4. **The path.** The page sections are numbered steps (1 Points → 2 Equations →
   3 Matrix → 4 Elimination → 5 Back substitution → 6 Polynomial & graph), joined by a
   thin vertical line like a route map. Each step has **one plain sentence** under its
   title (e.g. "Each point gives one equation."). These are labels, not explanation
   sections (D-016 still holds).
5. **The graph as the payoff.** The chart's own faint grid, the curve in ink, the points as
   coloured dots (the colour thread), the equation shown large above it with real
   superscripts.

## Round 2 additions (D-026, chosen by the user 2026-12-06)

6. **Hover to trace a point.** Hovering or focusing anything that belongs to Pᵢ (its
   table row, equation, matrix row tag/row, back-substitution line where it applies,
   graph dot) highlights Pᵢ everywhere and fades the others. Works with keyboard focus
   too, not only the mouse.
7. **Answer first.** On wide screens, points (step 1) and the graph with the equation sit
   side by side at the top; the working (steps 2–5) follows below. On narrow screens it
   stacks: points, answer, working.
8. **Logo mark.** A small inline SVG next to the title: a curve through 3 dots in point
   colours. Decorative, so `aria-hidden`.
9. **Progress route.** A small sticky route (1 · 2 · 3 · 4 · 5 · 6) showing the step in
   view; each number is a link to that step.
10. **Number switch.** A two-part button `0.025 | 1/40` that switches all numbers between
    decimals (default, D-025) and stacked fractions (D-007 toggle, task U3).

Every new element follows the typeui fundamentals in `.claude/skills/typeui-fundamentals/`
where this brief is silent. This brief wins on concrete choices.

## Round 3: colour refinement (D-027, chosen by the user 2026-12-06)

Checked against the typeui fundamentals (colour pillar). Keep the notebook look; fix:

11. **Colour budget.** One strong colour leads. Point colours appear only on small marks
    (tags, dots, row markers, the traced row), not on whole lines of text.
12. **Colour-blind-safe point palette.** Based on the Okabe–Ito palette, each colour
    darkened along its own hue until it is at least 4.5:1 on paper and on the highlight.
13. **Accent separate from the points.** One deep ink-blue for actions and the pivot,
    a hue no point colour uses (replaces the rust accent).
14. **Lifted panels.** Matrix and graph panels clearly separate from the paper (a
    slightly different surface and a soft edge), still light and calm.

## Look

- **Background:** warm off-white paper (around `#FBF8F1`). A faint grid only on the matrix
  panels, never behind body text. The graph uses only the chart's own gridlines (one grid).
- **Ink:** deep navy-black for text. **One accent colour** for actions and the pivot.
  The point palette is separate, chosen to be readable on the paper colour.
- **Fonts** (all SIL Open Font License, stored in `vendor/fonts/` as `.woff2` with their
  licence files, loaded with `@font-face`; no CDN):
  - Headings: **Fraunces**, a soft serif with character.
  - Body and controls: **Atkinson Hyperlegible**, designed for readability (beginners).
  - Numbers, matrices, equations: **IBM Plex Mono**, so matrix columns line up.
  If a font can't be obtained, fall back to a system stack and report it.
- Generous spacing, one column for the steps, max reading width. Works at narrow widths:
  matrices scroll sideways.

## Avoid

Dark mode. Purple/blue gradients. Glassmorphism. Generic Bootstrap-style card grids.
Emoji as decoration. Hero banners, taglines, marketing text, filler footers. Animations
that don't explain anything (a short highlight when a row changes is fine).

## Accessibility (never cut)

Text contrast at least WCAG AA on the paper colour. Colour never the only cue. Real
`<button>`s and `<label>`s. Keyboard works for the stepper.
