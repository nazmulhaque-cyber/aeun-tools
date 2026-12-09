# Debt Payoff Planner — modular source

The Vibe96 AI audit flagged the app's single 670-line inline script as a
"catch-all ui.js" (80/100). The script is now split into 8 focused modules,
and the release package is built deterministically (see `build.py`).

## Module map (load order matters)

The page `../aeun-debt-payoff-planner.html` loads these classic scripts in order.
Top-level `var` / `function` declarations are shared across the modules via
the global scope, exactly as they were inside the old single `<script>` block
(one IIFE). Every module starts with `'use strict';` to preserve the original
script's strict-mode semantics.

| # | File | Contents |
|---|------|----------|
| 1 | `dp-01-core.js` | State, persistence (`localStorage`, key `debt_payoff_planner_v1`), helpers, formatting |
| 2 | `dp-02-sim.js` | Monthly payoff simulation, strategy sort, plan runner |
| 3 | `dp-03-ui.js` | DOM helpers (`$`, toast, esc) |
| 4 | `dp-04-render.js` | Dashboard stats, debt list + timeline, summary, chart, schedule, print block |
| 5 | `dp-05-form.js` | Debt form validation, add/edit/delete |
| 6 | `dp-06-controls.js` | Strategy toggle, extra payment, demo data, clear-all, backup export/import, print |
| 7 | `dp-07-nav.js` | Sidebar view navigation + hash routing |
| 8 | `dp-08-init.js` | First render + view from URL hash |

The module bodies are verbatim slices of the old inline script (same lines, in
the same order, one indentation level removed) — only 7 blank lines were
dropped at the slice boundaries. Nothing else changed: same data model, same
`localStorage` key, same demo data (4 debts, $150/month extra, debt-free
June 2030), same payoff math, same IDs/classes (screenshots and the landing
page are unaffected). The app has no "download this app" feature, so no
download rewrite was needed.

## Editing

1. Edit the module, not the built HTML file's script tags.
2. Run `python3 build.py --check` — it verifies every module parses
   (`node --check`) and the HTML references exactly the 8 modules in order.
3. Run `python3 build.py` to re-package `dist/debt-payoff-planner-1.0.zip`
   (deterministic: two builds are byte-identical) with `dist/MANIFEST.sha256`.
4. Run `node verify-split.mjs` (serves the repo over HTTP on 127.0.0.1:8904)
   for the functional checks: demo load, add/edit/delete debt, strategy
   toggle, chart + schedule render, 1280px and 390px overflow.

## Duplicated landing page — removed

The repo previously had the landing page twice: the canonical folder
`../aeun-debt-payoff-planner/index.html` (the URL given to the Vibe96 reviewer)
and an unlinked 2.2 MB self-contained copy `../aeun-debt-payoff-planner-landing.html`
(uploaded 9 Dec 2026). The duplicate was deleted; only the folder landing
page remains.
