# Price Estimate Calculator

A framework-free **HTML / CSS / JavaScript** package that puts a **price-estimate calculator** on your website. Visitors get an instant, itemised estimate and can send it straight to your business on **WhatsApp** or **email**.

The calculator itself is **one self-contained JavaScript file** (`widget/calculator-widget.js`). Three ready-made calculators are included — just edit the prices and contact details in the config and embed it.

No framework. No build step. No server. No database. Everything runs in the visitor's browser.

---

## What's inside

| File | Purpose |
|---|---|
| `index.html` | Demo / landing page with all three presets working live |
| `widget/calculator-widget.js` | The embeddable widget — **one self-contained JS file** |
| `js/calc-core.js` | The price-math engine (shared by the demo page and the tests; UMD) |
| `js/sample-data.js` | Three ready-made preset configs |
| `styles.css` | Styling for the demo page |
| `tests/calc.test.js` | Unit tests for the price math (plain Node) |
| `tests/presets.test.js` | Preset totals + preset-config↔widget consistency tests |
| `docs/method.md` | How the math and the config format work |
| `HowToSetup.md` | Step-by-step setup & embedding guide |

## Quick start

1. Open `index.html` in a browser to see the three calculators working live.
2. Pick the preset closest to your business in `js/sample-data.js`.
3. Edit its config values — business name, currency, colour, prices, WhatsApp number, email.
4. Upload `widget/calculator-widget.js` to your site and paste the embed code into your page (WordPress, Wix, Squarespace or plain HTML — see `HowToSetup.md`).

## The three presets

| Preset | Default total (verified by tests) |
|---|---|
| Cleaning Service | $255.00 |
| Web Design | $2,077.00 |
| Construction / Remodel | $153,700.00 |

Each preset is a complete config object in `js/sample-data.js` (`cleaning`, `webdesign`, `construction`). Copy one, change the values, and it is your calculator.

## How to customise

Everything about a calculator lives in its **config object** (plain JSON):

```js
{
  businessName: 'SparkleClean Co.',
  title: 'Home Cleaning Cost Calculator',
  currency: 'USD',            // USD | GBP | EUR | BDT
  taxRate: 0,                 // percent; 0 = no tax row
  taxLabel: 'VAT',
  primaryColor: '#0e7a5f',
  whatsapp: '15551234567',    // digits with country code; '' hides the button
  email: 'quotes@example.com',// '' hides the button
  groups: [ /* sections: radio, checkbox, addon, quantity, slider */ ]
}
```

- Edit the preset values in `js/sample-data.js`, **or** pass your own config object to `CostCalculator.mount(...)`, **or** save your config as a `.json` file and load it with `CostCalculator.mountFromUrl(...)`.
- **Five section types:** single choice (radio), multiple choice (checkbox), fixed add-ons, quantity steppers, and price sliders (per-unit pricing).
- **Discounts supported** — negative option prices (e.g. "Every week — save $20").
- Full config format and math details are in `docs/method.md`.

## Features

- **Live itemised estimates** — every line shown, subtotal, tax/VAT listed separately when enabled, exact totals to the cent
- **Lead capture built in:** "Send via WhatsApp" (opens `wa.me` with the estimate pre-filled) and "Send via Email" (`mailto:` with the estimate pre-filled)
- **Four currencies:** USD ($), GBP (£), EUR (€), BDT (৳)
- **Your branding:** business name, calculator title, primary colour — no vendor branding in the widget
- **Responsive** widget that adapts to any page width
- **Tested math:** the included Node test suite (29 tests) proves the preset totals and that the shared engine and the widget always agree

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
