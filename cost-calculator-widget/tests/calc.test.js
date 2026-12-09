/*
 * calc.test.js — Unit tests for the price math in js/calc-core.js.
 * Run with plain Node, no dependencies:  node tests/calc.test.js
 */
'use strict';

var assert = require('assert');
var path = require('path');
var core = require(path.join(__dirname, '..', 'js', 'calc-core.js'));

var passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('  ok - ' + name);
}

var baseConfig = {
  businessName: 'Test Co',
  title: 'Test Calculator',
  currency: 'USD',
  taxRate: 0,
  taxLabel: 'VAT',
  groups: [
    {
      id: 'r', label: 'Plan', type: 'radio', defaultOptionId: 'b',
      options: [
        { id: 'a', label: 'Plan A', price: 100 },
        { id: 'b', label: 'Plan B', price: 250 }
      ]
    },
    {
      id: 'c', label: 'Extras', type: 'checkbox',
      options: [
        { id: 'x', label: 'Extra X', price: 40 },
        { id: 'y', label: 'Extra Y', price: 10, allowQty: true }
      ]
    },
    {
      id: 'ad', label: 'Add-ons', type: 'addon',
      options: [{ id: 'setup', label: 'Setup fee', price: 75 }]
    },
    {
      id: 'q', label: 'Users', type: 'quantity',
      price: 12, unit: 'user', min: 1, max: 100, step: 1, defaultQty: 3
    },
    {
      id: 's', label: 'Area', type: 'slider',
      pricePerUnit: 2.5, unit: 'sq ft', min: 0, max: 1000, step: 5, defaultValue: 200
    }
  ]
};

console.log('calc-core: option types');

test('radio picks exactly the selected option price', function () {
  var est = core.computeEstimate(baseConfig, { r: 'a' });
  var line = est.lines.filter(function (l) { return l.groupId === 'r'; })[0];
  assert.strictEqual(line.amount, 100);
});

test('radio falls back to the default option when nothing is selected', function () {
  var est = core.computeEstimate(baseConfig, {});
  var line = est.lines.filter(function (l) { return l.groupId === 'r'; })[0];
  assert.strictEqual(line.amount, 250); // defaultOptionId 'b'
});

test('checkbox adds the price when checked, nothing when unchecked', function () {
  var on = core.computeEstimate(baseConfig, { c: { x: true } });
  var off = core.computeEstimate(baseConfig, { c: {} });
  var onLine = on.lines.filter(function (l) { return l.groupId === 'c'; });
  var offLine = off.lines.filter(function (l) { return l.groupId === 'c'; });
  assert.strictEqual(onLine.length, 1);
  assert.strictEqual(onLine[0].amount, 40);
  assert.strictEqual(offLine.length, 0);
});

test('checkbox with a quantity multiplies price x quantity', function () {
  var est = core.computeEstimate(baseConfig, { c: { y: 3 } });
  var line = est.lines.filter(function (l) { return l.groupId === 'c'; })[0];
  assert.strictEqual(line.amount, 30); // 10 x 3
  assert.strictEqual(line.detail, 'x 3');
});

test('fixed add-on adds its flat price when selected', function () {
  var est = core.computeEstimate(baseConfig, { ad: { setup: true } });
  var line = est.lines.filter(function (l) { return l.groupId === 'ad'; })[0];
  assert.strictEqual(line.amount, 75);
});

test('quantity line = price x quantity', function () {
  var est = core.computeEstimate(baseConfig, { q: 5 });
  var line = est.lines.filter(function (l) { return l.groupId === 'q'; })[0];
  assert.strictEqual(line.amount, 60); // 12 x 5
});

test('quantity is clamped to min/max', function () {
  var est = core.computeEstimate(baseConfig, { q: 5000 });
  var line = est.lines.filter(function (l) { return l.groupId === 'q'; })[0];
  assert.strictEqual(line.amount, 1200); // clamped to max 100 -> 12 x 100
});

test('slider line = pricePerUnit x value', function () {
  var est = core.computeEstimate(baseConfig, { s: 120 });
  var line = est.lines.filter(function (l) { return l.groupId === 's'; })[0];
  assert.strictEqual(line.amount, 300); // 2.5 x 120
});

console.log('calc-core: totals and tax');

var fullSelections = { r: 'a', c: { x: true, y: 3 }, ad: { setup: true }, q: 5, s: 120 };
// Hand total: 100 + 40 + 30 + 75 + 60 + 300 = 605

test('subtotal is the exact sum of all lines', function () {
  var est = core.computeEstimate(baseConfig, fullSelections);
  assert.strictEqual(est.subtotal, 605);
  assert.strictEqual(est.lines.length, 6);
});

test('tax off: tax is 0 and total equals subtotal', function () {
  var est = core.computeEstimate(baseConfig, fullSelections);
  assert.strictEqual(est.taxRate, 0);
  assert.strictEqual(est.tax, 0);
  assert.strictEqual(est.total, 605);
});

test('tax on: tax = subtotal x rate, total = subtotal + tax', function () {
  var taxed = JSON.parse(JSON.stringify(baseConfig));
  taxed.taxRate = 20;
  var est = core.computeEstimate(taxed, fullSelections);
  assert.strictEqual(est.subtotal, 605);
  assert.strictEqual(est.tax, 121); // 605 x 20%
  assert.strictEqual(est.total, 726);
});

test('fractional prices round cleanly to 2 decimals', function () {
  var cfg = {
    currency: 'USD', taxRate: 0,
    groups: [{ id: 'q', label: 'Hours', type: 'quantity', price: 33.33, min: 0, max: 99, step: 1, defaultQty: 3 }]
  };
  var est = core.computeEstimate(cfg, { q: 3 });
  assert.strictEqual(est.total, 99.99); // not 99.989999...
});

test('negative option prices work as discounts', function () {
  var cfg = {
    currency: 'USD', taxRate: 0,
    groups: [{
      id: 'f', label: 'Frequency', type: 'radio', defaultOptionId: 'w',
      options: [
        { id: 'o', label: 'One-time', price: 0 },
        { id: 'w', label: 'Weekly', price: -20 }
      ]
    }]
  };
  var est = core.computeEstimate(cfg, core.defaultSelections(cfg));
  assert.strictEqual(est.total, -20);
});

console.log('calc-core: currency formatting');

test('USD formatting with thousands separators and 2 decimals', function () {
  assert.strictEqual(core.formatMoney(1234.5, 'USD'), '$1,234.50');
  assert.strictEqual(core.formatMoney(1000000, 'USD'), '$1,000,000.00');
  assert.strictEqual(core.formatMoney(0, 'USD'), '$0.00');
});

test('GBP, EUR and BDT symbols', function () {
  assert.strictEqual(core.formatMoney(99.9, 'GBP'), '£99.90');
  assert.strictEqual(core.formatMoney(0.5, 'EUR'), '€0.50');
  assert.strictEqual(core.formatMoney(1500, 'BDT'), '৳1,500.00');
});

test('negative amounts format with a leading minus', function () {
  assert.strictEqual(core.formatMoney(-20, 'USD'), '-$20.00');
});

test('summary text includes lines, subtotal and total', function () {
  var est = core.computeEstimate(baseConfig, fullSelections);
  var text = core.buildSummaryText(baseConfig, est);
  assert.ok(text.indexOf('Plan A') !== -1);
  assert.ok(text.indexOf('Subtotal: $605.00') !== -1);
  assert.ok(text.indexOf('Total estimate: $605.00') !== -1);
});

console.log('\ncalc.test.js: ' + passed + ' tests passed');
