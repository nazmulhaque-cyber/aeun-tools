# Changelog

## 1.0.0 — 2026-12-01

Initial release.

- Visual Builder (`builder.html`): business settings (name, title, currency USD/GBP/EUR/BDT, tax/VAT rate + label, primary colour, WhatsApp number, contact email), section editor for all five section types, reorder/remove, live preview using the real widget, localStorage autosave, JSON export/import (file + paste), one-click embed code.
- Embeddable widget (`widget/calculator-widget.js`): single self-contained file, scoped injected styles, responsive, theme colour from config, live itemised breakdown, tax shown separately, WhatsApp (`wa.me`) and Email (`mailto:`) estimate buttons, `mount()` and `mountFromUrl()` APIs.
- Price-math core (`js/calc-core.js`, UMD): radio / checkbox (with optional per-option quantity) / fixed add-on / quantity / slider math, subtotal + tax + total, currency formatting with thousands separators and 2 decimals, negative prices as discounts, plain-text summary builder.
- Three presets in `js/sample-data.js`: Cleaning Service ($255.00 default total), Web Design ($2,077.00), Construction / Remodel ($153,700.00).
- Demo/landing page (`index.html`) with all presets working live.
- Tests: 29 Node tests (no dependencies) covering every option type, tax on/off, rounding, currency formatting, hand-computed preset totals, and Builder-export → widget consistency.
- Documentation: README, HowToSetup (WordPress / Wix / Squarespace / plain HTML), docs/method.md.
