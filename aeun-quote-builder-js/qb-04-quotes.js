/* ====================================================================
 * Quote Builder v2 — Quotes list + quote editor.
 * Load order 4 of 8.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
/* ================= QUOTES LIST ================= */
var quoteFilter = { q: '', status: 'All' };
function renderQuoteChips() {
  var all = ['All'].concat(STATUSES);
  $('quoteChips').innerHTML = all.map(function (s) {
    return '<button class="chip' + (quoteFilter.status === s ? ' active' : '') + '" data-status="' + s + '">' + s + '</button>';
  }).join('');
  document.querySelectorAll('#quoteChips .chip').forEach(function (c) {
    c.addEventListener('click', function () { quoteFilter.status = c.dataset.status; renderQuotes(); });
  });
}
function renderQuotes() {
  renderQuoteChips();
  var q = quoteFilter.q.trim().toLowerCase();
  var rows = state.quotes.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }).filter(function (qt) {
    if (quoteFilter.status !== 'All' && qt.status !== quoteFilter.status) return false;
    if (!q) return true;
    return (qt.number + ' ' + clientName(qt.clientId) + ' ' + (qt.title || '')).toLowerCase().indexOf(q) > -1;
  });
  $('quoteEmpty').innerHTML = '';
  if (!state.quotes.length) {
    $('quoteRows').innerHTML = '';
    $('quoteEmpty').innerHTML = emptyHTML(ICON_DOC, 'No quotes yet', 'Quotes you create will be listed here. Start with your first one — you can print it as a clean, professional document.', 'Create your first quote', 'qNew');
    var b = document.querySelector('[data-empty-btn="qNew"]'); if (b) b.addEventListener('click', function () { openEditor(null); });
    return;
  }
  if (!rows.length) {
    $('quoteRows').innerHTML = '';
    $('quoteEmpty').innerHTML = '<div class="empty"><h3>No quotes match</h3><p>Try a different search or status filter.</p></div>';
    return;
  }
  $('quoteRows').innerHTML = rows.map(function (qt) {
    var t = calcTotals(qt);
    var acts = '<button class="btn sm" data-act="open" data-id="' + qt.id + '">Open</button>' +
      '<button class="btn sm ghost" data-act="dup" data-id="' + qt.id + '">Duplicate</button>' +
      '<button class="btn sm ghost" data-act="print" data-id="' + qt.id + '">Print</button>' +
      (qt.status === 'Accepted' ? '<button class="btn sm dark" data-act="invoice" data-id="' + qt.id + '">Convert to Invoice</button>' : '') +
      '<button class="icon-btn red" data-act="del" data-id="' + qt.id + '" title="Delete quote" aria-label="Delete quote"><svg class="ic" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button>';
    return '<tr><td class="qnum">' + esc(qt.number) + '</td><td>' + esc(clientName(qt.clientId)) + '</td><td>' + esc(qt.title || 'Untitled job') + '</td>' +
      '<td style="white-space:nowrap">' + fmtDate(qt.date) + '</td><td class="r"><b>' + money(t.total) + '</b></td><td>' + badge(qt.status) + '</td>' +
      '<td><div class="row-actions">' + acts + '</div></td></tr>';
  }).join('');
  document.querySelectorAll('#quoteRows [data-act]').forEach(function (b) {
    b.addEventListener('click', function () { quoteAction(b.dataset.act, b.dataset.id); });
  });
}
$('quoteSearch').addEventListener('input', function () { quoteFilter.q = this.value; renderQuotes(); });
function quoteAction(act, id) {
  var q = null; state.quotes.forEach(function (x) { if (x.id === id) q = x; });
  if (!q) return;
  if (act === 'open') openEditor(id);
  if (act === 'print') openDoc('quote', id, 'quotes');
  if (act === 'dup') {
    var copy = JSON.parse(JSON.stringify(q));
    copy.id = uid(); copy.createdAt = Date.now();
    copy.number = state.settings.quotePrefix + state.settings.nextQuote; state.settings.nextQuote++;
    copy.status = 'Draft'; copy.date = todayISO(); copy.expiry = addDays(copy.date, state.settings.validityDays);
    state.quotes.push(copy); save(); renderQuotes(); toast('Quote duplicated as ' + copy.number + ' (Draft).');
  }
  if (act === 'invoice') convertToInvoice(q);
  if (act === 'del') {
    confirmModal('Delete this quote?', 'Quote ' + q.number + ' (' + (q.title || 'Untitled job') + ') will be permanently deleted.', 'Delete quote', function () {
      state.quotes = state.quotes.filter(function (x) { return x.id !== id; });
      save(); renderQuotes(); updateNavCounts(); toast('Quote deleted.');
    });
  }
}

/* ================= QUOTE EDITOR ================= */
var ed = null; // working copy being edited
function blankItem() { return { desc: '', type: 'Labour', qty: 1, unit: 'each', price: 0 }; }
function openEditor(id) {
  if (id) {
    var src = null; state.quotes.forEach(function (x) { if (x.id === id) src = x; });
    if (!src) return;
    ed = JSON.parse(JSON.stringify(src));
  } else {
    var d = todayISO();
    ed = {
      id: null, number: null, clientId: state.clients.length ? state.clients[0].id : '',
      title: '', date: d, expiry: addDays(d, state.settings.validityDays), status: 'Draft',
      items: [blankItem()], discountType: 'pct', discountValue: 0,
      taxRate: state.settings.taxRate, depositPct: state.settings.depositPct,
      notes: '', terms: state.settings.terms, createdAt: Date.now()
    };
  }
  if (!ed.items || !ed.items.length) ed.items = [blankItem()];
  fillEditor();
  showView('editor');
}
function fillEditor() {
  $('edNumberBadge').textContent = ed.number ? 'Quote ' + ed.number : 'New quote — number assigned on save';
  $('edNumberBadge').className = 'badge ' + (ed.number ? 'b-' + ed.status.toLowerCase() : 'b-draft');
  var sel = $('edClient');
  if (!state.clients.length) {
    sel.innerHTML = '<option value="">— No clients yet, add one →</option>';
  } else {
    sel.innerHTML = state.clients.map(function (c) { return '<option value="' + c.id + '"' + (c.id === ed.clientId ? ' selected' : '') + '>' + esc(c.name) + (c.company ? ' (' + esc(c.company) + ')' : '') + '</option>'; }).join('');
    if (!clientById(ed.clientId)) ed.clientId = state.clients[0].id;
    sel.value = ed.clientId;
  }
  $('edTitle').value = ed.title || '';
  $('edDate').value = ed.date || todayISO();
  $('edExpiry').value = ed.expiry || '';
  $('edStatus').value = ed.status || 'Draft';
  $('edDiscount').value = ed.discountValue;
  $('edTaxRate').value = ed.taxRate;
  $('edDepositPct').value = ed.depositPct;
  $('edNotes').value = ed.notes || '';
  $('edTerms').value = ed.terms || '';
  $('tTaxLabel').textContent = state.settings.taxLabel + ' rate';
  document.querySelectorAll('#discSeg button').forEach(function (b) { b.classList.toggle('active', b.dataset.dt === ed.discountType); });
  $('inlineClientBox').style.display = 'none';
  $('btnEdConvert').style.display = (ed.id && ed.status === 'Accepted') ? '' : 'none';
  renderLiRows();
  recalcEditor();
}
function renderLiRows() {
  $('liRows').innerHTML = ed.items.map(function (it, i) {
    var unitOpts = UNITS.map(function (u) { return '<option' + (u === it.unit ? ' selected' : '') + '>' + u + '</option>'; }).join('');
    return '<div class="li-row" data-i="' + i + '">' +
      '<input class="c-desc" data-f="desc" placeholder="Description of work or material…" value="' + esc(it.desc) + '" />' +
      '<span class="seg orange"><button type="button" data-t="Material" class="' + (it.type === 'Material' ? 'active' : '') + '">Material</button><button type="button" data-t="Labour" class="' + (it.type === 'Labour' ? 'active' : '') + '">Labour</button></span>' +
      '<input data-f="qty" type="number" min="0" step="0.01" value="' + esc(it.qty) + '" />' +
      '<select data-f="unit">' + unitOpts + '</select>' +
      '<input data-f="price" type="number" min="0" step="0.01" value="' + esc(it.price) + '" />' +
      '<span class="lt">' + money((parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0)) + '</span>' +
      '<button type="button" class="icon-btn red" data-del="' + i + '" title="Remove row" aria-label="Remove row"><svg class="ic" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>' +
      '</div>';
  }).join('');
  document.querySelectorAll('#liRows .li-row').forEach(function (row) {
    var i = +row.dataset.i;
    row.querySelectorAll('[data-f]').forEach(function (inp) {
      inp.addEventListener('input', function () { ed.items[i][inp.dataset.f] = inp.value; row.querySelector('.lt').textContent = money((parseFloat(ed.items[i].qty) || 0) * (parseFloat(ed.items[i].price) || 0)); recalcEditor(); });
      inp.addEventListener('change', function () { ed.items[i][inp.dataset.f] = inp.value; recalcEditor(); });
    });
    row.querySelectorAll('[data-t]').forEach(function (b) {
      b.addEventListener('click', function () { ed.items[i].type = b.dataset.t; renderLiRows(); });
    });
    row.querySelector('[data-del]').addEventListener('click', function () {
      ed.items.splice(i, 1); if (!ed.items.length) ed.items.push(blankItem());
      renderLiRows(); recalcEditor();
    });
  });
}
function readEditorTotals() {
  ed.discountValue = parseFloat($('edDiscount').value) || 0;
  ed.taxRate = parseFloat($('edTaxRate').value) || 0;
  ed.depositPct = parseFloat($('edDepositPct').value) || 0;
}
function recalcEditor() {
  readEditorTotals();
  var t = calcTotals(ed);
  $('tSubtotal').textContent = money(t.subtotal);
  $('tDiscount').textContent = '-' + money(t.discount);
  $('tTax').textContent = money(t.tax);
  $('tTotal').textContent = money(t.total);
  $('tDeposit').textContent = money(t.deposit);
}
document.querySelectorAll('#discSeg button').forEach(function (b) {
  b.addEventListener('click', function () { ed.discountType = b.dataset.dt; document.querySelectorAll('#discSeg button').forEach(function (x) { x.classList.toggle('active', x === b); }); recalcEditor(); });
});
['edDiscount', 'edTaxRate', 'edDepositPct'].forEach(function (id) { $(id).addEventListener('input', recalcEditor); });
$('edDate').addEventListener('change', function () { ed.date = this.value; $('edExpiry').value = addDays(this.value, state.settings.validityDays); ed.expiry = $('edExpiry').value; });
$('btnAddRow').addEventListener('click', function () { ed.items.push(blankItem()); renderLiRows(); recalcEditor(); });
$('btnFromLibrary').addEventListener('click', function () {
  if (!state.items.length) {
    openModal('Item library is empty', '', '<p style="margin:0;font-size:14.5px;color:var(--ink-2)">You have not saved any reusable items yet. Add your common materials and labour lines in the Item Library, then you can drop them into quotes in one click.</p>', [
      { label: 'Close' }, { label: 'Go to Item Library', primary: true, onClick: function () { showView('library'); } }
    ]);
    return;
  }
  var body = state.items.map(function (it) {
    return '<button class="lib-item" data-lib="' + it.id + '"><span style="flex:1"><b>' + esc(it.desc) + '</b><br/><span style="font-size:12.5px;color:var(--muted)">' + esc(it.type) + ' · per ' + esc(it.unit) + '</span></span><b>' + money(it.price) + '</b></button>';
  }).join('');
  openModal('Add from library', 'Click an item to add it as a new line on this quote.', body, [{ label: 'Done' }]);
  document.querySelectorAll('[data-lib]').forEach(function (b) {
    b.addEventListener('click', function () {
      var it = null; state.items.forEach(function (x) { if (x.id === b.dataset.lib) it = x; });
      if (it) { ed.items.push({ desc: it.desc, type: it.type, qty: 1, unit: it.unit, price: it.price }); renderLiRows(); recalcEditor(); toast('Added: ' + it.desc); }
    });
  });
});
/* inline add client */
$('btnInlineClient').addEventListener('click', function () { $('inlineClientBox').style.display = $('inlineClientBox').style.display === 'none' ? '' : 'none'; });
$('icCancel').addEventListener('click', function () { $('inlineClientBox').style.display = 'none'; });
$('icSave').addEventListener('click', function () {
  var name = $('icName').value.trim();
  if (!name) { toast('Please enter the client name.'); return; }
  var c = { id: uid(), name: name, company: $('icCompany').value.trim(), phone: $('icPhone').value.trim(), email: $('icEmail').value.trim(), address: $('icAddress').value.trim() };
  state.clients.push(c); save();
  ed.clientId = c.id;
  ['icName', 'icCompany', 'icPhone', 'icEmail', 'icAddress'].forEach(function (i) { $(i).value = ''; });
  $('inlineClientBox').style.display = 'none';
  fillEditor(); toast('Client added: ' + name);
});
function collectEditor() {
  ed.clientId = $('edClient').value;
  ed.title = $('edTitle').value.trim();
  ed.date = $('edDate').value || todayISO();
  ed.expiry = $('edExpiry').value;
  ed.status = $('edStatus').value;
  ed.notes = $('edNotes').value;
  ed.terms = $('edTerms').value;
  readEditorTotals();
  ed.items = ed.items.map(function (it) { return { desc: it.desc, type: it.type, qty: parseFloat(it.qty) || 0, unit: it.unit, price: parseFloat(it.price) || 0 }; });
}
$('btnEdSave').addEventListener('click', function () {
  collectEditor();
  if (!state.clients.length || !ed.clientId) { toast('Add a client first — use "+ Add new client".', 'error'); return; }
  if (!ed.id) {
    ed.id = uid();
    ed.number = state.settings.quotePrefix + state.settings.nextQuote;
    state.settings.nextQuote++;
    state.quotes.push(JSON.parse(JSON.stringify(ed)));
    toast('Quote ' + ed.number + ' created.', 'success');
  } else {
    for (var i = 0; i < state.quotes.length; i++) if (state.quotes[i].id === ed.id) state.quotes[i] = JSON.parse(JSON.stringify(ed));
    toast('Quote ' + ed.number + ' saved.', 'success');
  }
  save(); fillEditor(); showView('quotes');
});
$('btnEdBack').addEventListener('click', function () { showView('quotes'); });
$('btnEdPrint').addEventListener('click', function () {
  collectEditor();
  if (!ed.id) { toast('Save the quote first, then print it.', 'error'); return; }
  for (var i = 0; i < state.quotes.length; i++) if (state.quotes[i].id === ed.id) state.quotes[i] = JSON.parse(JSON.stringify(ed));
  save(); openDoc('quote', ed.id, 'editor');
});
$('btnEdConvert').addEventListener('click', function () {
  collectEditor();
  for (var i = 0; i < state.quotes.length; i++) if (state.quotes[i].id === ed.id) state.quotes[i] = JSON.parse(JSON.stringify(ed));
  save();
  var q = null; state.quotes.forEach(function (x) { if (x.id === ed.id) q = x; });
  if (q) convertToInvoice(q);
});
