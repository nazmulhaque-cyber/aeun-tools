/*
 * presets.test.js — Verifies the three sample presets produce the exact
 * hand-computed totals, and that a preset config (after a JSON round-trip,
 * exactly as it would be loaded from a config file) computes identically
 * in the widget's own math —
 * i.e. preset config -> widget render can never drift apart.
 *
 * Run with plain Node:  node tests/presets.test.js
 */
'use strict';

var assert = require('assert');
var path = require('path');
var core = require(path.join(__dirname, '..', 'js', 'calc-core.js'));
var presets = require(path.join(__dirname, '..', 'js', 'sample-data.js'));
var widget = require(path.join(__dirname, '..', 'widget', 'calculator-widget.js'));

var passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('  ok - ' + name);
}

console.log('presets: hand-computed default totals');

/*
 * CLEANING — defaults:
 *   2-bedroom home (radio)            150
 *   Bedrooms: 2 x $15                  30
 *   Deep clean (checked)               60
 *   Inside fridge (checked)            25
 *   Every 2 weeks (radio discount)    -10
 *   ------------------------------------
 *   TOTAL                             255
 */
test('cleaning preset totals $255.00 by hand', function () {
  var cfg = presets.cleaning;
  var est = core.computeEstimate(cfg, core.defaultSelections(cfg));
  assert.strictEqual(est.subtotal, 255);
  assert.strictEqual(est.total, 255);
  assert.strictEqual(core.formatMoney(est.total, cfg.currency), '$255.00');
});

/*
 * WEB DESIGN — defaults:
 *   Business website (5 pages)        999
 *   Extra pages: 2 x $80              160
 *   E-commerce add-on (checked)       599
 *   Logo design (checked)             199
 *   Hosting: 1 year x $120            120
 *   ------------------------------------
 *   TOTAL                           2,077
 */
test('web design preset totals $2,077.00 by hand', function () {
  var cfg = presets.webdesign;
  var est = core.computeEstimate(cfg, core.defaultSelections(cfg));
  assert.strictEqual(est.subtotal, 2077);
  assert.strictEqual(est.total, 2077);
  assert.strictEqual(core.formatMoney(est.total, cfg.currency), '$2,077.00');
});

/*
 * CONSTRUCTION — defaults:
 *   Area slider: 800 sq ft x $150   120,000
 *   Premium grade (radio)            18,000
 *   Kitchen remodel (checked)        12,500
 *   Full painting (checked)           3,200
 *   ------------------------------------
 *   TOTAL                           153,700
 */
test('construction preset totals $153,700.00 by hand', function () {
  var cfg = presets.construction;
  var est = core.computeEstimate(cfg, core.defaultSelections(cfg));
  assert.strictEqual(est.subtotal, 153700);
  assert.strictEqual(est.total, 153700);
  assert.strictEqual(core.formatMoney(est.total, cfg.currency), '$153,700.00');
});

console.log('presets: changed selections stay sensible');

test('cleaning: biggest home + everything on, one-time', function () {
  var cfg = presets.cleaning;
  var sel = {
    'home-size': '4bed',
    bedrooms: 4,
    extras: { deep: true, fridge: true, oven: true, windows: true },
    frequency: 'once'
  };
  // 240 + 4x15 + 60 + 25 + 30 + 35 + 0 = 450
  var est = core.computeEstimate(cfg, sel);
  assert.strictEqual(est.total, 450);
});

test('construction: standard grade, no extras, minimum area', function () {
  var cfg = presets.construction;
  var sel = { area: 100, grade: 'standard', extras: {} };
  var est = core.computeEstimate(cfg, sel);
  assert.strictEqual(est.total, 15000); // 100 x $150
});

test('web design: landing page only, nothing else', function () {
  var cfg = presets.webdesign;
  var sel = { 'site-type': 'landing', 'extra-pages': 0, addons: {}, hosting: 0 };
  var est = core.computeEstimate(cfg, sel);
  assert.strictEqual(est.total, 499);
});

console.log('preset config -> widget consistency');

test('widget math is exported for testing', function () {
  assert.strictEqual(typeof widget.computeEstimate, 'function');
  assert.strictEqual(typeof widget.defaultSelections, 'function');
  assert.strictEqual(typeof widget.formatMoney, 'function');
});

['cleaning', 'webdesign', 'construction'].forEach(function (key) {
  test('preset "' + key + '": core and widget compute identical estimates', function () {
    var cfg = presets[key];
    // Simulate real use: the preset config goes through a JSON round-trip
    // (as it would when stored in a .json file), then the exact same object
    // is fed to both engines.
    var exported = JSON.parse(JSON.stringify(cfg));
    var selCore = core.defaultSelections(exported);
    var selWidget = widget.defaultSelections(exported);
    assert.deepStrictEqual(selWidget, selCore);

    var estCore = core.computeEstimate(exported, selCore);
    var estWidget = widget.computeEstimate(exported, selWidget);
    assert.deepStrictEqual(estWidget, estCore);
    assert.strictEqual(
      widget.buildSummaryText(exported, estWidget),
      core.buildSummaryText(exported, estCore)
    );
  });
});

test('core and widget format money identically across currencies', function () {
  [0, 99.9, 1234.5, 153700, -20].forEach(function (amount) {
    ['USD', 'GBP', 'EUR', 'BDT'].forEach(function (cur) {
      assert.strictEqual(widget.formatMoney(amount, cur), core.formatMoney(amount, cur));
    });
  });
});

test('a taxed config computes identically in both engines', function () {
  var cfg = JSON.parse(JSON.stringify(presets.cleaning));
  cfg.taxRate = 15;
  cfg.taxLabel = 'VAT';
  var estCore = core.computeEstimate(cfg, core.defaultSelections(cfg));
  var estWidget = widget.computeEstimate(cfg, widget.defaultSelections(cfg));
  assert.deepStrictEqual(estWidget, estCore);
  assert.strictEqual(estCore.tax, 38.25); // 255 x 15%
  assert.strictEqual(estCore.total, 293.25);
});

console.log('\npresets.test.js: ' + passed + ' tests passed');
