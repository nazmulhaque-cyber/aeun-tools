# How to Set Up the Price Estimate Calculator

Three steps: **(1)** pick a preset, **(2)** make it yours by editing the config, **(3)** embed the widget on your website. Total time: about 10 minutes.

---

## Part 1 — Pick a preset and see it live

Open **`index.html`** in your browser (double-click the file, or put the whole folder on any static host). The demo page shows all three included calculators working live — use the buttons at the top of the demo to switch between them:

| Preset | In `js/sample-data.js` | Default total |
|---|---|---|
| Cleaning Service | `cleaning` | $255.00 |
| Web Design | `webdesign` | $2,077.00 |
| Construction / Remodel | `construction` | $153,700.00 |

## Part 2 — Make it yours (edit the config)

Each calculator is a plain **config object**. Open `js/sample-data.js`, find your preset, and edit its values:

- **Business name** (`businessName`) and **calculator title** (`title`)
- **Currency** (`currency`) — `USD`, `GBP`, `EUR` or `BDT`
- **Primary colour** (`primaryColor`) — your brand colour, e.g. `#2563eb`
- **Tax / VAT** (`taxRate`, `taxLabel`) — leave `taxRate: 0` for no tax; the tax label (e.g. `VAT`) is shown next to it
- **WhatsApp number** (`whatsapp`) — with country code, digits only (e.g. `15551234567`). Leave empty (`''`) to hide the WhatsApp button.
- **Contact email** (`email`) — where the "Send via Email" button sends estimates. Leave empty (`''`) to hide it.
- **Sections and prices** (`groups`) — each section is one of:
  - **Single choice (radio)** — visitor picks one option (e.g. home size, package tier)
  - **Multiple choice (checkbox)** — visitor ticks any extras; an option can allow a quantity (`allowQty`)
  - **Fixed add-ons** — simple on/off extras with flat prices
  - **Quantity** — a stepper with a per-unit price (e.g. per page, per year)
  - **Slider** — a range with a per-unit price (e.g. per square foot)
  - Use negative prices for discounts (e.g. `-20` for a repeat-booking discount)
  - Mark options as default (`defaultOptionId` for radio, `defaultChecked` for checkbox/add-on) to pre-select them

The full config format is documented in `docs/method.md`.

> You don't have to edit `js/sample-data.js` itself. You can copy a preset into your own page or file and pass your edited config object to `CostCalculator.mount(...)` — or save it as a `.json` file and load it with `CostCalculator.mountFromUrl(...)` (see below).

## Part 3 — Embed the widget on your website

You need two things on the page where the calculator appears:

1. The file **`widget/calculator-widget.js`** — upload it next to your page, or to any static URL you control.
2. The **embed code**:

```html
<div id="cost-calculator"></div>
<script src="calculator-widget.js"></script>
<script>
  CostCalculator.mount('#cost-calculator', {
    businessName: 'SparkleClean Co.',
    title: 'Home Cleaning Cost Calculator',
    currency: 'USD',
    taxRate: 0,
    taxLabel: 'Tax',
    primaryColor: '#0e7a5f',
    whatsapp: '15551234567',
    email: 'quotes@sparkleclean.example',
    groups: [ /* paste your preset's groups here, or the whole preset object */ ]
  });
</script>
```

> Tip: you can pass a whole preset object directly — e.g. load `js/sample-data.js` on the page and call `CostCalculator.mount('#cost-calculator', CCB_PRESETS.cleaning)` after editing the values. If you host the widget file somewhere else, change the `src` to its full URL, e.g. `https://your-site.com/files/calculator-widget.js`.

**Alternative — config in a separate file.** Save your config as `calculator-config.json` next to the page and use:

```html
<div id="cost-calculator"></div>
<script src="calculator-widget.js"></script>
<script>
  CostCalculator.mountFromUrl('#cost-calculator', 'calculator-config.json');
</script>
```

### WordPress

1. Upload `calculator-widget.js` via **Media → Add New** (or your host's file manager) and copy its URL.
2. Edit the page, add a **Custom HTML** block where the calculator should go.
3. Paste the embed code, replacing the `src` with the uploaded file's URL. Publish.

(With Elementor, use an **HTML** widget the same way.)

### Wix

1. You need a place to host `calculator-widget.js` — any static host works (e.g. your own hosting, GitHub Pages, Netlify). Copy its URL.
2. In the Wix editor: **Add Elements → Embed Code → Embed HTML**.
3. Paste the embed code with the full widget URL in the `src`. Resize the frame to fit (about 700–900px tall) and publish.

### Squarespace

1. Host `calculator-widget.js` at a public URL as above.
2. Edit the page, add a **Code** block where the calculator should appear.
3. Paste the embed code with the full widget URL. Save and preview.

### Plain HTML

Paste the embed code directly into your page's HTML where the calculator should appear, and keep `calculator-widget.js` in the same folder (or adjust the `src` path).

---

## Updating prices later

Edit the prices in your config (in `js/sample-data.js`, in your page's embed code, or in your `calculator-config.json` file) and re-upload that one file. The widget picks up the new prices immediately — there is nothing else to change.

## Troubleshooting

| Problem | Fix |
|---|---|
| Calculator does not appear | Check the `src` path to `calculator-widget.js` opens in your browser; check the browser console for errors |
| WhatsApp button missing | The `whatsapp` value is empty in your config |
| Email button missing | The `email` value is empty in your config |
| Tax not showing | `taxRate` is `0` — set a rate above 0 |
| Numbers look wrong | Run `node tests/calc.test.js` — if tests pass, re-check the option prices in your config |
| Two calculators fight on one page | Give each its own container `id` and mount each one separately |
