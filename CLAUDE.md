# Polynomial Curve Fitting — guide for every agent

Read this file first, then the docs it points to. Every agent in this repo follows these rules.

## What this project is

A website that takes n points and finds the polynomial of degree n−1 that passes through
all of them (**interpolation**), solved with **matrices**, exactly as in the professor's
slides. The purpose is to show matrix processes and applications of linear algebra.
It is a solo school project that must be **defended**: every choice needs a reason,
recorded in `docs/DECISIONS.md`.

## Docs (read before you work)

| File | What it holds |
|---|---|
| `docs/SPEC.md` | What the program must do, step by step, plus the acceptance example |
| `docs/ARCHITECTURE.md` | File layout, who owns what, the API contract between math and UI |
| `docs/DECISIONS.md` | Decided (D-xxx) and open (O-xxx) decisions, plus measurements |
| `docs/TASKS.md` | Task board: IDs, owners, status, dependencies, acceptance criteria |
| `docs/DESIGN.md` | Visual design brief for the UI (D-024) |
| `docs/DATA.md` | Format and provenance rules for the stored market data |

## Agents

| Agent | Owns (may edit) | Definition |
|---|---|---|
| **orchestrator** (main session) | `CLAUDE.md`, `docs/`, `.claude/`, `README.md`, `package.json`, git, integration | — |
| **math** (logic / "backend") | `src/namespace.js`, `src/config.js`, `src/math/`, `tests/`, `tools/`, `data/` (except `data/raw/`) | `.claude/agents/math.md` |
| **ui** | `index.html`, `src/ui/`, `styles/`, `vendor/` | `.claude/agents/ui.md` |

`data/raw/` holds files the user downloads by hand. No agent edits them.

**Adding an agent:** create `.claude/agents/<name>.md` (copy an existing one), add a row
above, give it paths in `docs/ARCHITECTURE.md` → Ownership. Only the orchestrator does this.

## Rules for all agents

1. **Stay in your paths.** Need a change in someone else's file? Add it under
   "Requests" in `docs/TASKS.md` and continue with other work or stop.
2. **The API contract is the boundary.** `docs/ARCHITECTURE.md` → "API contract" defines
   what math provides and UI consumes. Do not change it on your own; propose the change
   under "Requests" in `docs/TASKS.md` and wait for the orchestrator.
3. **Decided means decided; open means don't.** Implement D-xxx decisions as written. If
   a task depends on an open O-xxx decision, mark the task `blocked` and say why.
4. **Work by task ID.** Set the status in `docs/TASKS.md` when you start (`in progress`)
   and finish (`review`). Only the orchestrator sets `done`.
5. **Finish with a report:** what changed (files), how you verified it (commands and
   results), and anything not verified or left over.
6. **Must run offline by double-clicking `index.html`:** classic `<script src>` tags
   only. No ES modules, no `fetch()` of local files, no CDN links (browsers block these
   on `file://`, or they need internet).
7. **No new dependencies** (npm packages, libraries) without orchestrator approval.
   Node.js is used only for tests and tools, never at runtime.
8. **Do not commit.** The orchestrator reviews and commits.
9. **Write code a student can defend.** Plain, readable code. Comments explain *why*,
   not *what*. No cleverness that can't be explained in a sentence.

## Commands

- Run the app: open `index.html` in a browser (double-click). No server needed.
- Run tests: `npm test` (Node.js 20 or later; no install step, no dependencies).
