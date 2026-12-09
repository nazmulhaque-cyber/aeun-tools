# How to Set Up the Cost Calculator Builder

Two halves: **(1)** design your calculator in the Builder, **(2)** embed the widget on your website. Total time: about 10 minutes.

---

## Part 1 — Design your calculator

1. Open **`builder.html`** in your browser (double-click the file, or put the whole folder on any static host).
2. Click a **preset** to start from (Cleaning, Web Design, Construction) — or **Blank calculator**.
3. In **Business settings**, fill in:
   - **Business name** and **Calculator title**
   - **Currency** — USD, GBP, EUR or BDT
   - **Primary colour** — your brand colour
   - **Tax / VAT rate %** — leave `0` for no tax; the tax label (e.g. `VAT`) is shown next to it
   - **WhatsApp number** — with country code, digits only (e.g. `15551234567`). Leave empty to hide the WhatsApp button.
   - **Contact email** — where the "Send via Email" button sends estimates. Leave empty to hide it.
4. Edit the **sections** (service groups):
   - **Single choice (radio)** — visitor picks one option (e.g. home size, package tier)
   - **Multiple choice (checkbox)** — visitor ticks any extras; tick **Qty** on an option to let visitors choose how many
   - **Fixed add-ons** — simple on/off extras with flat prices
   - **Quantity** — a stepper with a per-unit price (e.g. per page, per year)
   - **Slider** — a range with a per-unit price (e.g. per square foot)
   - Use negative prices for discounts (e.g. `-20` for a repeat-booking discount)
   - Mark one radio option (or any checkbox options) as **Default** to pre-select it
   - Reorder sections with the ↑ ↓ buttons; the **live preview** on the right updates as you type
5. Your work **saves automatically** in the browser. To move it or back it up, use **Download config (JSON)**.

## Part 2 — Embed the widget on your website

You need two things on the page where the calculator appears:

1. The file **`widget/calculator-widget.js`** — upload it next to your page, or to any static URL you control.
2. The **embed code** — in the Builder, click **Copy embed code**. It looks like this:

```html
<div id="cost-calculator"></div>
<script src="calculator-widget.js"></script>
<script>
  CostCalculator.mount('#cost-calculator', { ...your config... });
</script>
```

> Tip: if you host the widget file somewhere else, change the `src` to its full URL, e.g. `https://your-site.com/files/calculator-widget.js`.

**Alternative — config in a separate file.** Save your downloaded config as `calculator-config.json` next to the page and use:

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

Open `builder.html`, choose **Import config (JSON)** to load your saved config (or just reopen it — the Builder remembers your last calculator), change the prices, copy the new embed code, and replace the old one on your page.

## Troubleshooting

| Problem | Fix |
|---|---|
| Calculator does not appear | Check the `src` path to `calculator-widget.js` opens in your browser; check the browser console for errors |
| WhatsApp button missing | The WhatsApp number is empty in Business settings |
| Email button missing | The contact email is empty in Business settings |
| Tax not showing | Tax rate is `0` — set a rate above 0 |
| Numbers look wrong | Run `node tests/calc.test.js` — if tests pass, re-check the option prices in your config |
| Two calculators fight on one page | Give each its own container `id` and mount each one separately |
