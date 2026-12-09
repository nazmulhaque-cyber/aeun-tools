/*
 * calc-core.js — Pure price math for the Price Estimate Calculator.
 * No DOM, no dependencies. Works in the browser (window.CalcCore)
 * and in Node (module.exports) so the exact same code is unit-tested
 * and shipped.
 *
 * CONFIG SHAPE
 * ------------
 * {
 *   businessName: "SparkleClean Co.",
 *   title: "Home Cleaning Cost Calculator",
 *   currency: "USD" | "GBP" | "EUR" | "BDT",
 *   taxRate: 10,              // percent, 0 = no tax
 *   taxLabel: "VAT",
 *   primaryColor: "#0e7a5f",
 *   whatsapp: "15551234567",  // international format, digits only
 *   email: "quotes@example.com",
 *   groups: [
 *     { id, label, type: "radio",    options: [{id, label, price}], defaultOptionId },
 *     { id, label, type: "checkbox", options: [{id, label, price, defaultChecked,
 *                                                allowQty, minQty, maxQty, defaultQty}] },
 *     { id, label, type: "addon",    options: [{id, label, price, defaultChecked}] },
 *     { id, label, type: "quantity", price, unit, min, max, step, defaultQty },
 *     { id, label, type: "slider",   pricePerUnit, unit, min, max, step, defaultValue }
 *   ]
 * }
 *
 * SELECTIONS SHAPE (visitor state)
 * --------------------------------
 * {
 *   groupId: optionId                       // radio
 *   groupId: { optionId: true | qtyNumber } // checkbox / addon
 *   groupId: number                         // quantity / slider
 * }
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CalcCore = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CURRENCIES = {
    USD: { symbol: '$', name: 'US Dollar' },
    GBP: { symbol: '£', name: 'British Pound' },
    EUR: { symbol: '€', name: 'Euro' },
    BDT: { symbol: '৳', name: 'Bangladeshi Taka' }
  };

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function currencySymbol(code) {
    var c = CURRENCIES[code];
    return c ? c.symbol : '$';
  }

  /* Format a money amount: symbol + thousands separators + 2 decimals.
   * Negative amounts render as -$20.00 (used for discount options). */
  function formatMoney(amount, currency) {
    var neg = Number(amount) < 0;
    var abs = Math.abs(round2(amount));
    var str = abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (neg ? '-' : '') + currencySymbol(currency) + str;
  }

  function findOption(group, optionId) {
    var opts = group.options || [];
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].id === optionId) return opts[i];
    }
    return null;
  }

  function clamp(value, min, max) {
    var v = Number(value);
    if (isNaN(v)) v = Number(min) || 0;
    if (min != null && v < min) v = Number(min);
    if (max != null && v > max) v = Number(max);
    return v;
  }

  /* Build the default visitor state for a config (used by the widget
   * on first render and by the tests). */
  function defaultSelections(config) {
    var sel = {};
    (config.groups || []).forEach(function (group) {
      if (group.type === 'radio') {
        var def = group.defaultOptionId && findOption(group, group.defaultOptionId)
          ? group.defaultOptionId
          : (group.options && group.options[0] ? group.options[0].id : null);
        if (def) sel[group.id] = def;
      } else if (group.type === 'checkbox' || group.type === 'addon') {
        var chosen = {};
        (group.options || []).forEach(function (o) {
          if (o.defaultChecked) {
            chosen[o.id] = o.allowQty ? (o.defaultQty != null ? o.defaultQty : 1) : true;
          }
        });
        sel[group.id] = chosen;
      } else if (group.type === 'quantity') {
        sel[group.id] = clamp(
          group.defaultQty != null ? group.defaultQty : (group.min || 0),
          group.min, group.max
        );
      } else if (group.type === 'slider') {
        sel[group.id] = clamp(
          group.defaultValue != null ? group.defaultValue : (group.min || 0),
          group.min, group.max
        );
      }
    });
    return sel;
  }

  /*
   * The price math — exact rules:
   *   radio:    line = selected option price
   *   checkbox: line = price (x quantity when the option carries one)
   *   addon:    line = price when selected
   *   quantity: line = price x quantity
   *   slider:   line = pricePerUnit x value
   *   subtotal = sum of lines (each line rounded to 2dp)
   *   tax      = subtotal x taxRate% (rounded to 2dp), 0 when taxRate is 0
   *   total    = subtotal + tax
   */
  function computeEstimate(config, selections) {
    var lines = [];
    var sel = selections || {};

    (config.groups || []).forEach(function (group) {
      var state = sel[group.id];

      if (group.type === 'radio') {
        var opt = findOption(group, state) ||
          findOption(group, group.defaultOptionId) ||
          (group.options || [])[0];
        if (opt) {
          lines.push({
            groupId: group.id, groupLabel: group.label,
            label: opt.label, detail: '', amount: round2(opt.price)
          });
        }
      } else if (group.type === 'checkbox' || group.type === 'addon') {
        var chosen = state || {};
        (group.options || []).forEach(function (o) {
          var v = chosen[o.id];
          if (v === true) {
            lines.push({
              groupId: group.id, groupLabel: group.label,
              label: o.label, detail: '', amount: round2(o.price)
            });
          } else if (typeof v === 'number' && v > 0) {
            lines.push({
              groupId: group.id, groupLabel: group.label,
              label: o.label, detail: 'x ' + v, amount: round2(o.price * v)
            });
          }
        });
      } else if (group.type === 'quantity') {
        var q = clamp(state != null ? state : (group.defaultQty != null ? group.defaultQty : (group.min || 0)), group.min, group.max);
        if (q > 0) {
          lines.push({
            groupId: group.id, groupLabel: group.label,
            label: group.label, detail: 'x ' + q + (group.unit ? ' ' + group.unit : ''),
            amount: round2(group.price * q)
          });
        }
      } else if (group.type === 'slider') {
        var val = clamp(state != null ? state : (group.defaultValue != null ? group.defaultValue : (group.min || 0)), group.min, group.max);
        lines.push({
          groupId: group.id, groupLabel: group.label,
          label: group.label, detail: val + (group.unit ? ' ' + group.unit : ''),
          amount: round2(group.pricePerUnit * val)
        });
      }
    });

    var subtotal = round2(lines.reduce(function (sum, l) { return sum + l.amount; }, 0));
    var taxRate = Number(config.taxRate) || 0;
    var tax = taxRate > 0 ? round2(subtotal * taxRate / 100) : 0;
    var total = round2(subtotal + tax);

    return {
      lines: lines,
      subtotal: subtotal,
      taxRate: taxRate,
      taxLabel: config.taxLabel || 'Tax',
      tax: tax,
      total: total,
      currency: config.currency || 'USD'
    };
  }

  /* Plain-text estimate summary used for the WhatsApp / Email buttons. */
  function buildSummaryText(config, estimate) {
    var cur = estimate.currency;
    var out = [];
    out.push((config.title || 'Cost estimate') + (config.businessName ? ' — ' + config.businessName : ''));
    out.push('');
    estimate.lines.forEach(function (l) {
      out.push('- ' + l.label + (l.detail ? ' (' + l.detail + ')' : '') + ': ' + formatMoney(l.amount, cur));
    });
    out.push('');
    out.push('Subtotal: ' + formatMoney(estimate.subtotal, cur));
    if (estimate.taxRate > 0) {
      out.push(estimate.taxLabel + ' (' + estimate.taxRate + '%): ' + formatMoney(estimate.tax, cur));
    }
    out.push('Total estimate: ' + formatMoney(estimate.total, cur));
    return out.join('\n');
  }

  return {
    CURRENCIES: CURRENCIES,
    round2: round2,
    formatMoney: formatMoney,
    currencySymbol: currencySymbol,
    defaultSelections: defaultSelections,
    computeEstimate: computeEstimate,
    buildSummaryText: buildSummaryText,
    _internal: { findOption: findOption, clamp: clamp }
  };
});
