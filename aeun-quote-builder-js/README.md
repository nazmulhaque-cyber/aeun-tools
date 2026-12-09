# Quote Builder v2 — modular source

This folder is the **modular source** for `../aeun-quote-builder.html`, the
Quote Builder app sold on Vibe96. It exists because the Vibe96 AI audit
flagged the old single-file app as a "god-file" (one ~950-line inline script)
with no reproducible build. The app is now split into modules, and the release
package is built deterministically (see `build.py`).

## Module map (load order matters)

The page `../aeun-quote-builder.html` loads these classic scripts in order.
Top-level `var` / `function` declarations are shared across the modules via
the global scope, exactly as they were inside the old single `<script>` block.
Every module starts with `'use strict';` to preserve the original script's
strict-mode semantics.

| # | File | Contents |
|---|------|----------|
| 1 | `qb-01-core.js` | State, persistence (`localStorage`, key `aeun_quote_builder_v1`), helpers, exact money math |
| 2 | `qb-02-ui.js` | Modal, navigation, "download this app", night mode |
| 3 | `qb-03-dashboard.js` | Dashboard view |
| 4 | `qb-04-quotes.js` | Quotes list + quote editor |
| 5 | `qb-05-invoices.js` | Invoices view + quote-to-invoice conversion |
| 6 | `qb-06-clients-library.js` | Clients view + item library view |
| 7 | `qb-07-print-settings.js` | Print document, settings, sample data, app init (first-run seeding) |
| 8 | `qb-08-v2.js` | v2 patch: loader, success/error toasts (overrides v1 `toast()`), view skeletons, empty-state restore, mobile bottom nav + More sheet |

The module bodies are verbatim slices of the old inline script (same lines, in
the same order), except:

- `qb-02-ui.js` — `downloadApp()` was rewritten. The old version downloaded
  `document.documentElement.outerHTML`, which only works when the whole app is
  one file. The new version fetches the 8 modules and inlines them back into
  a single standalone file, so the downloaded copy still works on its own.
  It needs the hosted demo (same-origin fetch); if fetch fails it shows an
  error toast instead of downloading a broken copy.

Nothing else changed: same data model, same `localStorage` keys, same demo
data, same money math, same IDs/classes (screenshots and the landing page are
unaffected).

## Editing

1. Edit the module, not the built HTML file's script tags.
2. Run `python3 build.py --check` — it verifies every module parses
   (`node --check`), that the HTML references exactly these 8 modules in
   order, and that the deterministic package rebuilds byte-identically.
3. Re-verify in Chromium before pushing (see the `proof/` scripts in the
   Vibe96 fix pack, or `build.py --check` for the static checks only).
   `verify-split.mjs` (in this folder) is the Playwright suite that verified
   the split: 14/14 checks against the served repo copy, including the
   "Download this app" standalone-file test.

## Reproducible build

`python3 build.py` packages the release into `dist/`:

- `quote-builder-2.0.zip` — `aeun-quote-builder.html` + the 8 modules +
  this README, added in fixed (sorted) order.
- `MANIFEST.sha256` — SHA-256 of every packaged file.
- Deterministic by construction: fixed file order, fixed ZIP timestamps
  (1980-01-01), fixed permissions, no absolute paths, no generated
  timestamps in any output. Running the build twice produces a byte-identical
  ZIP (`build.py --check` verifies this).

No other build step exists: there are no dependencies, no bundler, no
minifier, no network calls. The app is plain HTML + CSS + JS.
