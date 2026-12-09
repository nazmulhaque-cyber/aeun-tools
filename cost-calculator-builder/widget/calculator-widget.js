/*
 * calculator-widget.js — Embeddable Cost Calculator Widget.
 * ONE self-contained file: no dependencies, no server, no database.
 *
 * EMBED:
 *   <div id="my-calculator"></div>
 *   <script src="calculator-widget.js"></script>
 *   <script>
 *     CostCalculator.mount('#my-calculator', { ...config... });
 *   </script>
 *
 * Or load the config from a JSON file:
 *   CostCalculator.mountFromUrl('#my-calculator', 'calculator-config.json');
 *
 * The price math in this file is identical to js/calc-core.js
 * (verified by tests/widget-consistency.test.js).
 */
(function () {
  'use strict';

  /* ---------------- Price math (identical to js/calc-core.js) ---------------- */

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

  var PureMath = {
    CURRENCIES: CURRENCIES,
    round2: round2,
    formatMoney: formatMoney,
    currencySymbol: currencySymbol,
    defaultSelections: defaultSelections,
    computeEstimate: computeEstimate,
    buildSummaryText: buildSummaryText
  };

  /* Node export for tests — the widget math must match calc-core exactly. */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PureMath;
  }
  if (typeof document === 'undefined') {
    return; // Node / test environment: nothing to render.
  }

  /* ---------------- Styles (scoped, injected once) ---------------- */

  var STYLE_ID = 'ccw-styles';
  var CSS = [
    '.ccw{--ccw-accent:#2563eb;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1f2937;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;padding:22px;max-width:560px;margin:0 auto;box-sizing:border-box;box-shadow:0 6px 24px rgba(15,23,42,.06)}',
    '.ccw *{box-sizing:border-box}',
    '.ccw__biz{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ccw-accent);margin:0 0 4px}',
    '.ccw__title{font-size:21px;font-weight:700;margin:0 0 16px;color:#111827}',
    '.ccw__group{margin:0 0 18px}',
    '.ccw__glabel{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#6b7280;margin:0 0 8px}',
    '.ccw__opt{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e5e7eb;border-radius:10px;margin:0 0 8px;cursor:pointer;background:#fff;transition:border-color .15s,background .15s}',
    '.ccw__opt:hover{border-color:var(--ccw-accent)}',
    '.ccw__opt--on{border-color:var(--ccw-accent);background:#f5f8ff;background:color-mix(in srgb,var(--ccw-accent) 6%,#ffffff)}',
    '.ccw__opt input{accent-color:var(--ccw-accent);width:17px;height:17px;margin:0;flex:none}',
    '.ccw__opt-name{flex:1;font-size:15px}',
    '.ccw__opt-price{font-size:14px;font-weight:600;color:#374151;white-space:nowrap}',
    '.ccw__qty{display:inline-flex;align-items:center;gap:6px;margin-left:auto}',
    '.ccw__qty button{width:26px;height:26px;border-radius:7px;border:1px solid #d1d5db;background:#fff;font-size:15px;line-height:1;cursor:pointer;color:#111827}',
    '.ccw__qty button:hover{border-color:var(--ccw-accent)}',
    '.ccw__qty-val{min-width:26px;text-align:center;font-weight:600;font-size:14px}',
    '.ccw__slider-row{display:flex;align-items:center;gap:12px}',
    '.ccw__slider{flex:1;accent-color:var(--ccw-accent)}',
    '.ccw__slider-val{font-weight:700;font-size:15px;white-space:nowrap}',
    '.ccw__slider-meta{display:flex;justify-content:space-between;font-size:12px;color:#9ca3af;margin-top:4px}',
    '.ccw__breakdown{border-top:1px solid #e5e7eb;margin-top:6px;padding-top:14px}',
    '.ccw__line{display:flex;justify-content:space-between;gap:12px;font-size:14px;padding:3px 0;color:#374151}',
    '.ccw__line span:last-child{font-weight:600;white-space:nowrap}',
    '.ccw__row{display:flex;justify-content:space-between;font-size:15px;padding:4px 0}',
    '.ccw__row--total{font-size:19px;font-weight:800;color:#111827;border-top:2px solid #111827;margin-top:8px;padding-top:10px}',
    '.ccw__total-price{color:var(--ccw-accent)}',
    '.ccw__note{font-size:12px;color:#9ca3af;margin:10px 0 0}',
    '.ccw__actions{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}',
    '.ccw__btn{flex:1;min-width:150px;text-align:center;padding:12px 14px;border-radius:10px;font-size:15px;font-weight:700;text-decoration:none;cursor:pointer;border:0;display:inline-block}',
    '.ccw__btn--wa{background:#25d366;color:#08351b}',
    '.ccw__btn--wa:hover{background:#1fb857}',
    '.ccw__btn--mail{background:var(--ccw-accent);color:#ffffff}',
    '.ccw__btn--mail:hover{filter:brightness(1.08)}',
    '@media (max-width:480px){.ccw{padding:16px}.ccw__title{font-size:19px}}'
  ].join('\n');

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function esc(s) { return String(s == null ? '' : s); }

  /* ---------------- Renderer ---------------- */

  function mount(target, config) {
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) throw new Error('CostCalculator: target element not found');
    if (!config || !Array.isArray(config.groups)) {
      throw new Error('CostCalculator: config with a groups array is required');
    }
    injectStyles();

    var state = defaultSelections(config);
    var mountId = 'm' + Math.random().toString(36).slice(2, 9);
    host.innerHTML = '';

    var root = el('div', 'ccw');
    root.style.setProperty('--ccw-accent', config.primaryColor || '#2563eb');
    host.appendChild(root);

    if (config.businessName) root.appendChild(el('p', 'ccw__biz', config.businessName));
    root.appendChild(el('h3', 'ccw__title', config.title || 'Cost Calculator'));

    var formArea = el('div');
    root.appendChild(formArea);

    config.groups.forEach(function (group) {
      formArea.appendChild(renderGroup(group));
    });

    var breakdown = el('div', 'ccw__breakdown');
    root.appendChild(breakdown);

    var actions = el('div', 'ccw__actions');
    var waBtn = null, mailBtn = null;
    if (config.whatsapp) {
      waBtn = el('a', 'ccw__btn ccw__btn--wa', 'Send via WhatsApp');
      waBtn.target = '_blank';
      waBtn.rel = 'noopener';
      actions.appendChild(waBtn);
    }
    if (config.email) {
      mailBtn = el('a', 'ccw__btn ccw__btn--mail', 'Send via Email');
      actions.appendChild(mailBtn);
    }
    if (waBtn || mailBtn) root.appendChild(actions);
    root.appendChild(el('p', 'ccw__note', 'This is an instant estimate. Final pricing is confirmed after a quick review of your requirements.'));

    function renderGroup(group) {
      var wrap = el('div', 'ccw__group');
      wrap.appendChild(el('p', 'ccw__glabel', group.label));

      if (group.type === 'radio') {
        (group.options || []).forEach(function (o) {
          var row = el('label', 'ccw__opt');
          var input = el('input');
          input.type = 'radio';
          input.name = 'ccw-' + mountId + '-' + group.id;
          input.checked = state[group.id] === o.id;
          input.addEventListener('change', function () {
            state[group.id] = o.id;
            refresh();
            syncOptionStyles(wrap, group);
          });
          row.appendChild(input);
          row.appendChild(el('span', 'ccw__opt-name', o.label));
          row.appendChild(el('span', 'ccw__opt-price', formatMoney(o.price, config.currency)));
          row.dataset.optionId = o.id;
          wrap.appendChild(row);
        });
        syncOptionStyles(wrap, group);
      }

      if (group.type === 'checkbox' || group.type === 'addon') {
        (group.options || []).forEach(function (o) {
          var row = el('label', 'ccw__opt');
          var input = el('input');
          input.type = 'checkbox';
          input.checked = state[group.id] && state[group.id][o.id] != null && state[group.id][o.id] !== false;
          input.addEventListener('change', function () {
            if (!state[group.id]) state[group.id] = {};
            if (input.checked) {
              state[group.id][o.id] = o.allowQty ? (o.defaultQty != null ? o.defaultQty : 1) : true;
            } else {
              delete state[group.id][o.id];
            }
            refresh();
            syncOptionStyles(wrap, group);
            renderQtyControls(wrap, group);
          });
          row.appendChild(input);
          row.appendChild(el('span', 'ccw__opt-name', o.label));
          row.appendChild(el('span', 'ccw__opt-price', formatMoney(o.price, config.currency)));
          row.dataset.optionId = o.id;
          wrap.appendChild(row);

          if (o.allowQty) {
            var qtyHost = el('div');
            qtyHost.dataset.qtyFor = o.id;
            wrap.appendChild(qtyHost);
          }
        });
        syncOptionStyles(wrap, group);
        renderQtyControls(wrap, group);
      }

      if (group.type === 'quantity') {
        var rowQ = el('div', 'ccw__opt');
        rowQ.style.cursor = 'default';
        rowQ.appendChild(el('span', 'ccw__opt-name',
          formatMoney(group.price, config.currency) + (group.unit ? ' per ' + group.unit : '')));
        var qty = el('span', 'ccw__qty');
        var minus = el('button', null, '−');
        minus.type = 'button';
        var val = el('span', 'ccw__qty-val', String(state[group.id]));
        var plus = el('button', null, '+');
        plus.type = 'button';
        var step = group.step || 1;
        minus.addEventListener('click', function () {
          state[group.id] = clamp(state[group.id] - step, group.min, group.max);
          val.textContent = String(state[group.id]);
          refresh();
        });
        plus.addEventListener('click', function () {
          state[group.id] = clamp(state[group.id] + step, group.min, group.max);
          val.textContent = String(state[group.id]);
          refresh();
        });
        qty.appendChild(minus); qty.appendChild(val); qty.appendChild(plus);
        rowQ.appendChild(qty);
        wrap.appendChild(rowQ);
      }

      if (group.type === 'slider') {
        var rowS = el('div', 'ccw__slider-row');
        var range = el('input', 'ccw__slider');
        range.type = 'range';
        range.min = group.min; range.max = group.max;
        range.step = group.step || 1;
        range.value = state[group.id];
        var sVal = el('span', 'ccw__slider-val', '');
        function paintSlider() {
          sVal.textContent = state[group.id] + (group.unit ? ' ' + group.unit : '') +
            ' · ' + formatMoney(group.pricePerUnit * state[group.id], config.currency);
        }
        range.addEventListener('input', function () {
          state[group.id] = Number(range.value);
          paintSlider();
          refresh();
        });
        paintSlider();
        rowS.appendChild(range); rowS.appendChild(sVal);
        wrap.appendChild(rowS);
        var meta = el('div', 'ccw__slider-meta');
        meta.appendChild(el('span', null, group.min + (group.unit ? ' ' + group.unit : '')));
        meta.appendChild(el('span', null, formatMoney(group.pricePerUnit, config.currency) + ' per ' + (group.unit || 'unit')));
        meta.appendChild(el('span', null, group.max + (group.unit ? ' ' + group.unit : '')));
        wrap.appendChild(meta);
      }

      return wrap;
    }

    function renderQtyControls(wrap, group) {
      (group.options || []).forEach(function (o) {
        if (!o.allowQty) return;
        var hostQty = wrap.querySelector('[data-qty-for="' + o.id + '"]');
        if (!hostQty) return;
        hostQty.innerHTML = '';
        var current = state[group.id] ? state[group.id][o.id] : null;
        if (typeof current !== 'number') return;
        var row = el('div', 'ccw__opt');
        row.style.cursor = 'default';
        row.appendChild(el('span', 'ccw__opt-name', 'Quantity'));
        var qty = el('span', 'ccw__qty');
        var minus = el('button', null, '−'); minus.type = 'button';
        var val = el('span', 'ccw__qty-val', String(current));
        var plus = el('button', null, '+'); plus.type = 'button';
        var min = o.minQty != null ? o.minQty : 1;
        var max = o.maxQty != null ? o.maxQty : 99;
        minus.addEventListener('click', function (ev) {
          ev.preventDefault();
          state[group.id][o.id] = clamp(state[group.id][o.id] - 1, min, max);
          val.textContent = String(state[group.id][o.id]);
          refresh();
        });
        plus.addEventListener('click', function (ev) {
          ev.preventDefault();
          state[group.id][o.id] = clamp(state[group.id][o.id] + 1, min, max);
          val.textContent = String(state[group.id][o.id]);
          refresh();
        });
        qty.appendChild(minus); qty.appendChild(val); qty.appendChild(plus);
        row.appendChild(qty);
        hostQty.appendChild(row);
      });
    }

    function syncOptionStyles(wrap, group) {
      var rows = wrap.querySelectorAll('.ccw__opt[data-option-id]');
      rows.forEach(function (row) {
        var oid = row.dataset.optionId;
        var on = group.type === 'radio'
          ? state[group.id] === oid
          : !!(state[group.id] && state[group.id][oid] != null && state[group.id][oid] !== false);
        row.classList.toggle('ccw__opt--on', on);
      });
    }

    function refresh() {
      var estimate = computeEstimate(config, state);
      breakdown.innerHTML = '';

      estimate.lines.forEach(function (l) {
        var row = el('div', 'ccw__line');
        row.appendChild(el('span', null, l.label + (l.detail ? ' (' + l.detail + ')' : '')));
        row.appendChild(el('span', null, formatMoney(l.amount, estimate.currency)));
        breakdown.appendChild(row);
      });

      var sub = el('div', 'ccw__row');
      sub.appendChild(el('span', null, 'Subtotal'));
      sub.appendChild(el('span', null, formatMoney(estimate.subtotal, estimate.currency)));
      breakdown.appendChild(sub);

      if (estimate.taxRate > 0) {
        var taxRow = el('div', 'ccw__row');
        taxRow.appendChild(el('span', null, estimate.taxLabel + ' (' + estimate.taxRate + '%)'));
        taxRow.appendChild(el('span', null, formatMoney(estimate.tax, estimate.currency)));
        breakdown.appendChild(taxRow);
      }

      var tot = el('div', 'ccw__row ccw__row--total');
      tot.appendChild(el('span', null, 'Total estimate'));
      var totPrice = el('span', 'ccw__total-price', formatMoney(estimate.total, estimate.currency));
      tot.appendChild(totPrice);
      breakdown.appendChild(tot);

      var summary = buildSummaryText(config, estimate);
      if (waBtn) {
        var num = String(config.whatsapp).replace(/[^0-9]/g, '');
        waBtn.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(summary);
      }
      if (mailBtn) {
        var subject = (config.title || 'Cost estimate') + ' — ' + formatMoney(estimate.total, estimate.currency);
        mailBtn.href = 'mailto:' + esc(config.email) +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(summary);
      }
    }

    refresh();

    return {
      getState: function () { return JSON.parse(JSON.stringify(state)); },
      getEstimate: function () { return computeEstimate(config, state); },
      setConfig: function (newConfig) { mount(host, newConfig); }
    };
  }

  function mountFromUrl(target, url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('CostCalculator: could not load config from ' + url);
      return r.json();
    }).then(function (config) {
      return mount(target, config);
    });
  }

  var api = {
    mount: mount,
    mountFromUrl: mountFromUrl,
    computeEstimate: computeEstimate,
    defaultSelections: defaultSelections,
    formatMoney: formatMoney,
    buildSummaryText: buildSummaryText,
    version: '1.0.0'
  };

  if (typeof window !== 'undefined') {
    window.CostCalculator = api;
  }
})();
