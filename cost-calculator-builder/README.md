# Cost Calculator Builder

A framework-free **HTML / CSS / JavaScript** package that lets a business owner create a **price-estimate calculator** for their own website — and lets visitors get an instant, itemised estimate and send it straight to the business on **WhatsApp** or **email**.

No framework. No build step. No server. No database. Everything runs in the browser.

---

## What's inside

| File | Purpose |
|---|---|
| `index.html` | Demo / landing page with all three presets working live |
| `builder.html` | The Builder app — design your calculator visually |
| `widget/calculator-widget.js` | The embeddable widget — **one self-contained JS file** |
| `js/calc-core.js` | The price-math engine (shared by Builder, tests; UMD) |
| `js/sample-data.js` | Three ready-made preset configs |
| `js/builder.js` | Builder app logic |
| `styles.css` | Styling for the demo page and the Builder |
| `tests/calc.test.js` | Unit tests for the price math (plain Node) |
| `tests/presets.test.js` | Preset totals + Builder↔widget consistency tests |
| `docs/method.md` | How the math and the config format work |
| `HowToSetup.md` | Step-by-step setup & embedding guide |

## Quick start

1. Open `index.html` in a browser to see the demo.
2. Open `builder.html`, pick a preset, make it yours.
3. Click **Download config (JSON)** or **Copy embed code**.
4. Paste the embed code into your website (WordPress, Wix, Squarespace or plain HTML — see `HowToSetup.md`).

## Features

- **Five section types:** single choice (radio), multiple choice (checkbox), fixed add-ons, quantity steppers, and price sliders (per-unit pricing)
- **Live itemised estimates** — every line shown, subtotal, tax/VAT listed separately when enabled, exact totals to the cent
- **Discounts supported** — negative option prices (e.g. "Every week — save $20")
- **Four currencies:** USD ($), GBP (£), EUR (€), BDT (৳)
- **Your branding:** business name, calculator title, primary colour
- **Lead capture built in:** "Send via WhatsApp" (opens `wa.me` with the estimate pre-filled) and "Send via Email" (`mailto:` with the estimate pre-filled)
- **Config as JSON:** export, import, save in the browser automatically (localStorage)
- **Responsive** widget that adapts to any page width and uses your colour

## The three presets

| Preset | Default total (verified by tests) |
|---|---|
| Cleaning Service | $255.00 |
| Web Design | $2,077.00 |
| Construction / Remodel | $153,700.00 |

## Run the tests

```bash
node tests/calc.test.js
node tests/presets.test.js
```

No dependencies — any modern Node.js runs them. All tests must pass.

## Requirements

- Any modern browser (Chrome, Edge, Firefox, Safari)
- Any static hosting, or any CMS that lets you paste HTML/JavaScript
- Optional: Node.js (only to run the tests)

## License

See `LICENSE-NOTE.md`.
