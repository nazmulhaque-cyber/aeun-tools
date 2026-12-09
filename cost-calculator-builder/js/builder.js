/*
 * builder.js — The Calculator Builder app.
 * Edits a config object (see calc-core.js), previews it with the real
 * widget, persists to localStorage, exports/imports JSON, and generates
 * the embed snippet.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'ccb-config-v1';
  var uidCounter = 0;

  function uid(prefix) {
    uidCounter += 1;
    return prefix + '-' + Date.now().toString(36) + uidCounter;
  }

  function blankConfig() {
    return {
      businessName: 'Your Business',
      title: 'Cost Calculator',
      currency: 'USD',
      taxRate: 0,
      taxLabel: 'VAT',
      primaryColor: '#2563eb',
      whatsapp: '',
      email: '',
      groups: [
        {
          id: uid('group'), label: 'Service', type: 'radio', defaultOptionId: null,
          options: [
            { id: uid('opt'), label: 'Basic service', price: 100 },
            { id: uid('opt'), label: 'Premium service', price: 200 }
          ]
        }
      ]
    };
  }

  function loadInitial() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.groups)) return parsed;
      }
    } catch (e) { /* fall through to preset */ }
    return JSON.parse(JSON.stringify(window.CCB_PRESETS.cleaning));
  }

  var config = loadInitial();

  /* ---------- DOM refs ---------- */
  var groupEditors = document.getElementById('groupEditors');
  var previewHost = document.getElementById('preview');
  var embedCode = document.getElementById('embedCode');
  var shareMsg = document.getElementById('shareMsg');

  var settingFields = {
    businessName: document.getElementById('set-businessName'),
    title: document.getElementById('set-title'),
    currency: document.getElementById('set-currency'),
    primaryColor: document.getElementById('set-primaryColor'),
    primaryColorText: document.getElementById('set-primaryColorText'),
    taxRate: document.getElementById('set-taxRate'),
    taxLabel: document.getElementById('set-taxLabel'),
    whatsapp: document.getElementById('set-whatsapp'),
    email: document.getElementById('set-email')
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function num(v, fallback) {
    var n = parseFloat(v);
    return isNaN(n) ? (fallback || 0) : n;
  }

  /* ---------- Settings ---------- */
  function renderSettings() {
    settingFields.businessName.value = config.businessName || '';
    settingFields.title.value = config.title || '';
    settingFields.currency.value = config.currency || 'USD';
    settingFields.primaryColor.value = config.primaryColor || '#2563eb';
    settingFields.primaryColorText.value = config.primaryColor || '#2563eb';
    settingFields.taxRate.value = config.taxRate != null ? config.taxRate : 0;
    settingFields.taxLabel.value = config.taxLabel || 'VAT';
    settingFields.whatsapp.value = config.whatsapp || '';
    settingFields.email.value = config.email || '';
  }

  Object.keys(settingFields).forEach(function (key) {
    var field = settingFields[key];
    if (!field) return;
    field.addEventListener('input', function () {
      if (key === 'primaryColorText') {
        config.primaryColor = field.value;
        settingFields.primaryColor.value = /^#[0-9a-fA-F]{6}$/.test(field.value) ? field.value : '#2563eb';
      } else if (key === 'primaryColor') {
        config.primaryColor = field.value;
        settingFields.primaryColorText.value = field.value;
      } else if (key === 'taxRate') {
        config.taxRate = num(field.value, 0);
      } else {
        config[key] = field.value;
      }
      changed(false);
    });
  });

  /* ---------- Group editors ---------- */
  var TYPE_NAMES = {
    radio: 'Single choice',
    checkbox: 'Multiple choice',
    addon: 'Fixed add-ons',
    quantity: 'Quantity',
    slider: 'Slider'
  };

  function optionRow(group, o) {
    var isDefault = group.type === 'radio'
      ? group.defaultOptionId === o.id
      : !!o.defaultChecked;
    var html = '<div class="opt-row" data-option-row="' + esc(o.id) + '">' +
      '<input type="text" class="opt-label" data-opt-field="label" value="' + esc(o.label) + '" placeholder="Option label">' +
      '<input type="number" class="opt-price" data-opt-field="price" value="' + esc(o.price) + '" step="any" placeholder="Price">' +
      '<label class="mini-check" title="Selected by default"><input type="checkbox" data-opt-default ' + (isDefault ? 'checked' : '') + '> Default</label>';
    if (group.type === 'checkbox') {
      html += '<label class="mini-check" title="Let visitors pick a quantity for this option"><input type="checkbox" data-opt-field="allowQty" ' + (o.allowQty ? 'checked' : '') + '> Qty</label>' +
        '<input type="number" class="opt-qty" data-opt-field="defaultQty" value="' + esc(o.defaultQty != null ? o.defaultQty : 1) + '" min="1" title="Default quantity" ' + (o.allowQty ? '' : 'disabled') + '>';
    }
    html += '<button type="button" class="icon-btn" data-remove-option title="Remove option">×</button></div>';
    return html;
  }

  function groupEditor(group, index) {
    var html = '<div class="card group-card" data-group-card="' + esc(group.id) + '">' +
      '<div class="group-head">' +
        '<span class="type-badge">' + esc(TYPE_NAMES[group.type] || group.type) + '</span>' +
        '<input type="text" class="group-label" data-group-label value="' + esc(group.label) + '" placeholder="Section label">' +
        '<span class="group-actions">' +
          '<button type="button" class="icon-btn" data-move="-1" title="Move up">↑</button>' +
          '<button type="button" class="icon-btn" data-move="1" title="Move down">↓</button>' +
          '<button type="button" class="icon-btn" data-remove-group title="Remove section">×</button>' +
        '</span>' +
      '</div>';

    if (group.type === 'radio' || group.type === 'checkbox' || group.type === 'addon') {
      html += '<div class="opt-list">' +
        (group.options || []).map(function (o) { return optionRow(group, o); }).join('') +
        '</div>' +
        '<button type="button" class="btn btn-ghost btn-small" data-add-option>+ Add option</button>';
    } else if (group.type === 'quantity') {
      html += '<div class="grid-3">' +
        numField('Price per unit', 'price', group.price) +
        textField('Unit label', 'unit', group.unit || '') +
        numField('Default quantity', 'defaultQty', group.defaultQty) +
        numField('Minimum', 'min', group.min) +
        numField('Maximum', 'max', group.max) +
        numField('Step', 'step', group.step || 1) +
        '</div>';
    } else if (group.type === 'slider') {
      html += '<div class="grid-3">' +
        numField('Price per unit', 'pricePerUnit', group.pricePerUnit) +
        textField('Unit label', 'unit', group.unit || '') +
        numField('Default value', 'defaultValue', group.defaultValue) +
        numField('Minimum', 'min', group.min) +
        numField('Maximum', 'max', group.max) +
        numField('Step', 'step', group.step || 1) +
        '</div>';
    }
    html += '</div>';
    return html;

    function numField(label, key, value) {
      return '<label class="field">' + esc(label) +
        '<input type="number" step="any" data-group-num="' + key + '" value="' + esc(value) + '"></label>';
    }
    function textField(label, key, value) {
      return '<label class="field">' + esc(label) +
        '<input type="text" data-group-text="' + key + '" value="' + esc(value) + '"></label>';
    }
  }

  function renderGroups() {
    groupEditors.innerHTML = config.groups.map(groupEditor).join('');
  }

  function findGroup(id) {
    for (var i = 0; i < config.groups.length; i++) {
      if (config.groups[i].id === id) return config.groups[i];
    }
    return null;
  }

  /* Text/number edits: update config + preview only (no re-render, keeps focus). */
  groupEditors.addEventListener('input', function (ev) {
    var card = ev.target.closest('[data-group-card]');
    if (!card) return;
    var group = findGroup(card.dataset.groupCard);
    if (!group) return;

    if (ev.target.hasAttribute('data-group-label')) {
      group.label = ev.target.value;
    } else if (ev.target.hasAttribute('data-group-num')) {
      group[ev.target.dataset.groupNum] = num(ev.target.value, 0);
    } else if (ev.target.hasAttribute('data-group-text')) {
      group[ev.target.dataset.groupText] = ev.target.value;
    } else {
      var row = ev.target.closest('[data-option-row]');
      if (!row) return;
      var opt = null;
      (group.options || []).forEach(function (o) { if (o.id === row.dataset.optionRow) opt = o; });
      if (!opt) return;
      var field = ev.target.dataset.optField;
      if (field === 'label') opt.label = ev.target.value;
      else if (field === 'price') opt.price = num(ev.target.value, 0);
      else if (field === 'defaultQty') opt.defaultQty = Math.max(1, num(ev.target.value, 1));
      else return;
    }
    changed(false);
  });

  /* Checkbox toggles inside editors (change event). */
  groupEditors.addEventListener('change', function (ev) {
    var card = ev.target.closest('[data-group-card]');
    if (!card) return;
    var group = findGroup(card.dataset.groupCard);
    if (!group) return;
    var row = ev.target.closest('[data-option-row]');
    if (!row) return;
    var opt = null;
    (group.options || []).forEach(function (o) { if (o.id === row.dataset.optionRow) opt = o; });
    if (!opt) return;

    if (ev.target.hasAttribute('data-opt-default')) {
      if (group.type === 'radio') {
        group.defaultOptionId = ev.target.checked ? opt.id : null;
      } else {
        opt.defaultChecked = ev.target.checked;
      }
      renderGroups();
    } else if (ev.target.dataset && ev.target.dataset.optField === 'allowQty') {
      opt.allowQty = ev.target.checked;
      if (opt.defaultQty == null) opt.defaultQty = 1;
      renderGroups();
    } else {
      return;
    }
    changed(false);
  });

  /* Structural actions (clicks). */
  groupEditors.addEventListener('click', function (ev) {
    var card = ev.target.closest('[data-group-card]');
    if (!card) return;
    var group = findGroup(card.dataset.groupCard);
    if (!group) return;
    var idx = config.groups.indexOf(group);

    if (ev.target.hasAttribute('data-remove-group')) {
      config.groups.splice(idx, 1);
    } else if (ev.target.hasAttribute('data-move')) {
      var to = idx + parseInt(ev.target.dataset.move, 10);
      if (to < 0 || to >= config.groups.length) return;
      config.groups.splice(idx, 1);
      config.groups.splice(to, 0, group);
    } else if (ev.target.hasAttribute('data-add-option')) {
      group.options = group.options || [];
      group.options.push({ id: uid('opt'), label: 'New option', price: 50 });
    } else if (ev.target.hasAttribute('data-remove-option')) {
      var row = ev.target.closest('[data-option-row]');
      group.options = (group.options || []).filter(function (o) { return o.id !== row.dataset.optionRow; });
      if (group.type === 'radio' && group.defaultOptionId === row.dataset.optionRow) {
        group.defaultOptionId = group.options.length ? group.options[0].id : null;
      }
    } else {
      return;
    }
    renderGroups();
    changed(true);
  });

  /* Add-group buttons */
  document.querySelectorAll('[data-add-group]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var type = btn.dataset.addGroup;
      var g = { id: uid('group'), label: 'New section', type: type };
      if (type === 'radio') {
        var o1 = { id: uid('opt'), label: 'Option A', price: 100 };
        g.options = [o1, { id: uid('opt'), label: 'Option B', price: 200 }];
        g.defaultOptionId = o1.id;
      } else if (type === 'checkbox' || type === 'addon') {
        g.options = [{ id: uid('opt'), label: 'Extra item', price: 50 }];
      } else if (type === 'quantity') {
        g.price = 25; g.unit = 'item'; g.min = 0; g.max = 20; g.step = 1; g.defaultQty = 1;
      } else if (type === 'slider') {
        g.pricePerUnit = 10; g.unit = 'unit'; g.min = 0; g.max = 100; g.step = 1; g.defaultValue = 10;
      }
      config.groups.push(g);
      renderGroups();
      changed(true);
    });
  });

  /* Presets */
  document.querySelectorAll('[data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.dataset.preset;
      if (key === 'blank') {
        config = blankConfig();
      } else {
        config = JSON.parse(JSON.stringify(window.CCB_PRESETS[key]));
      }
      renderSettings();
      renderGroups();
      changed(true);
      msg('Preset loaded.');
    });
  });

  /* ---------- Preview + persistence + embed ---------- */
  var previewTimer = null;
  function renderPreview() {
    try {
      window.CostCalculator.mount(previewHost, JSON.parse(JSON.stringify(config)));
    } catch (e) {
      previewHost.textContent = 'Preview error: ' + e.message;
    }
  }

  function renderEmbed() {
    var json = JSON.stringify(config, null, 2);
    embedCode.value =
      '<div id="cost-calculator"></div>\n' +
      '<script src="calculator-widget.js"></script>\n' +
      '<script>\nCostCalculator.mount(\'#cost-calculator\', ' + json + ');\n</script>';
  }

  function changed(rerenderPreviewNow) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch (e) { /* private mode */ }
    renderEmbed();
    if (rerenderPreviewNow) {
      renderPreview();
    } else {
      clearTimeout(previewTimer);
      previewTimer = setTimeout(renderPreview, 150);
    }
  }

  function msg(text) {
    shareMsg.textContent = text;
    if (text) setTimeout(function () { shareMsg.textContent = ''; }, 3500);
  }

  /* ---------- Export / Import ---------- */
  document.getElementById('btnExport').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'calculator-config.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    msg('Config downloaded.');
  });

  function applyImported(text, sourceName) {
    try {
      var parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.groups)) {
        throw new Error('JSON must contain a "groups" array');
      }
      config = parsed;
      renderSettings();
      renderGroups();
      changed(true);
      msg('Imported from ' + sourceName + '.');
    } catch (e) {
      msg('Import failed: ' + e.message);
    }
  }

  document.getElementById('fileImport').addEventListener('change', function (ev) {
    var file = ev.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () { applyImported(String(reader.result), file.name); };
    reader.readAsText(file);
    ev.target.value = '';
  });

  document.getElementById('btnImportText').addEventListener('click', function () {
    var text = document.getElementById('importText').value.trim();
    if (text) applyImported(text, 'pasted text');
  });

  document.getElementById('btnCopyEmbed').addEventListener('click', function () {
    embedCode.select();
    var done = function () { msg('Embed code copied.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(embedCode.value).then(done, function () {
        document.execCommand('copy'); done();
      });
    } else {
      document.execCommand('copy'); done();
    }
  });

  /* ---------- Init ---------- */
  renderSettings();
  renderGroups();
  changed(true);
})();
