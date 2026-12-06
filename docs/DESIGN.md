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
5. **The graph as the payoff.** Faint graph-paper grid, the curve in ink, the points as
   coloured dots (the colour thread), the equation shown large above it with real
   superscripts.

## Look

- **Background:** warm off-white paper (around `#FBF8F1`). A faint grid only on the graph
  and matrix panels, never behind body text.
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
