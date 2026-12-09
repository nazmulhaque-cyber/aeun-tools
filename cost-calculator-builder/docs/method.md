# Method — How the Cost Calculator Works

## Architecture

```
        ┌────────────────────┐   export JSON    ┌──────────────────────┐
        │     Builder app     │ ───────────────► │  calculator-widget.js │
        │  builder.html       │   embed snippet  │  (one file, embedded  │
        │  js/builder.js      │                  │   on any website)     │
        └────────────────────┘                  └──────────────────────┘
                   │                                        │
                   └────────── same config JSON ────────────┘
                   └────────── same price math ─────────────┘
```

- The **Builder** edits a single **config object** (JSON). It stores it in `localStorage`, exports it as a `.json` file, and generates an embed snippet with the config inlined.
- The **widget** is one self-contained file. Given a config, it renders the calculator, tracks the visitor's selections, recomputes the estimate on every change, and builds the WhatsApp / email messages.
- The price math exists in two identical copies: `js/calc-core.js` (used by the Builder side and exported for Node) and inside `widget/calculator-widget.js` (the widget must be a single file, so it cannot load the core). `tests/presets.test.js` proves the two copies return **identical** estimates, selections and formatted output for every preset — they cannot silently drift apart.

## The config format

```jsonc
{
  "businessName": "SparkleClean Co.",
  "title": "Home Cleaning Cost Calculator",
  "currency": "USD",            // USD | GBP | EUR | BDT
  "taxRate": 0,                 // percent; 0 = no tax row
  "taxLabel": "VAT",
  "primaryColor": "#0e7a5f",
  "whatsapp": "15551234567",    // digits with country code; "" hides the button
  "email": "quotes@…",          // "" hides the button
  "groups": [ /* sections, see below */ ]
}
```

### Section (group) types

| Type | Shape | Math |
|---|---|---|
| `radio` | `options: [{id, label, price}]`, `defaultOptionId` | selected option's price |
| `checkbox` | `options: [{id, label, price, defaultChecked, allowQty, minQty, maxQty, defaultQty}]` | price per ticked option, × its quantity when `allowQty` |
| `addon` | `options: [{id, label, price, defaultChecked}]` | flat price per selected add-on |
| `quantity` | `price, unit, min, max, step, defaultQty` | price × quantity (clamped to min/max) |
| `slider` | `pricePerUnit, unit, min, max, step, defaultValue` | pricePerUnit × value (clamped to min/max) |

Prices may be negative — that is how discounts are expressed (e.g. a frequency option priced `-20`).

## The price math (exact)

For a visitor state ("selections"):

1. Each section contributes zero or more **lines**. Every line amount is rounded to 2 decimals (`round2`).
2. `subtotal` = sum of all line amounts, rounded to 2 decimals.
3. `tax` = `round2(subtotal × taxRate / 100)` when `taxRate > 0`, otherwise `0` — and no tax row is rendered.
4. `total` = `round2(subtotal + tax)`.
5. Money is formatted as `symbol + thousands-separated amount with 2 decimals` (e.g. `$1,234.50`, `৳1,500.00`); negatives render as `-$20.00`.

Quantities and slider values are always clamped to their configured `min`/`max`, in the core and in the widget, so a hand-edited state can never produce an out-of-range line.

## Lead capture

The widget builds a plain-text summary (`buildSummaryText`): title, one line per priced item, subtotal, tax (when enabled) and total. Then:

- **WhatsApp:** `https://wa.me/<number>?text=<url-encoded summary>`
- **Email:** `mailto:<email>?subject=<title + total>&body=<url-encoded summary>`

No data leaves the visitor's browser until they tap a button. There is no server and no database anywhere in the package.

## State & defaults

`defaultSelections(config)` derives the visitor's starting state from the config: the radio's `defaultOptionId` (or first option), checkbox/addon options flagged `defaultChecked` (with `defaultQty` when quantities are enabled), and each quantity/slider's configured default. The Builder preview, the demo page and the tests all start from this same function.
