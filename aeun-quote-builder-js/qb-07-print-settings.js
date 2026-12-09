/* ====================================================================
 * Quote Builder v2 — Print document, settings, sample data, app init (first-run seeding).
 * Load order 7 of 8. Runs showView('dashboard') on load.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
/* ================= PRINT DOCUMENT ================= */
function docTotalsRows(t, taxLabel, taxRate, extra) {
  var h = '<tr class="tot"><td></td><td></td><td></td><td class="r">Subtotal</td><td class="r">' + money(t.subtotal) + '</td></tr>';
  if (t.discount > 0.004) h += '<tr class="tot"><td></td><td></td><td></td><td class="r">Discount</td><td class="r">-' + money(t.discount) + '</td></tr>';
  h += '<tr class="tot"><td></td><td></td><td></td><td class="r">' + esc(taxLabel) + ' (' + (parseFloat(taxRate) || 0) + '%)</td><td class="r">' + money(t.tax) + '</td></tr>';
  h += '<tr class="tot grand"><td></td><td></td><td></td><td class="r">Total</td><td class="r">' + money(t.total) + '</td></tr>';
  return h + (extra || '');
}
function buildDoc(kind, rec) {
  var s = state.settings;
  var c = clientById(rec.clientId);
  var t = kind === 'quote' ? calcTotals(rec) : calcTotals(rec);
  var isQ = kind === 'quote';
  var coMeta = [s.address, s.phone, s.email, s.website].filter(Boolean).map(esc).join('<br/>');
  if (s.license) coMeta += '<br/>License No: ' + esc(s.license);
  if (s.ownerName) coMeta += '<br/>' + esc(s.ownerName);
  var clientBlock = c ? '<b>' + esc(c.name) + '</b>' + (c.company ? '<br/>' + esc(c.company) : '') + (c.address ? '<br/>' + esc(c.address) : '') + (c.phone ? '<br/>' + esc(c.phone) : '') + (c.email ? '<br/>' + esc(c.email) : '') : '<b>—</b>';
  var dates = isQ
    ? '<div>Issued: <b>' + fmtDate(rec.date) + '</b></div><div>Valid until: <b>' + fmtDate(rec.expiry) + '</b></div>'
    : '<div>Issued: <b>' + fmtDate(rec.date) + '</b></div><div>Due date: <b>' + fmtDate(rec.dueDate) + '</b></div>' + (rec.quoteNumber ? '<div>Quote ref: <b>' + esc(rec.quoteNumber) + '</b></div>' : '');
  var itemRows = (rec.items || []).map(function (it) {
    var amt = (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0);
    return '<tr><td>' + esc(it.desc) + ' <span style="color:#64748B">(' + esc(it.type) + ')</span></td><td class="r">' + (parseFloat(it.qty) || 0) + '</td><td>' + esc(it.unit) + '</td><td class="r">' + money(it.price) + '</td><td class="r">' + money(amt) + '</td></tr>';
  }).join('');
  var extra = '';
  if (isQ) {
    extra = '<tr class="tot"><td></td><td></td><td></td><td class="r" style="color:var(--orange);font-weight:700">Deposit required (' + (parseFloat(rec.depositPct) || 0) + '%)</td><td class="r" style="color:var(--orange);font-weight:700">' + money(t.deposit) + '</td></tr>' +
      '<tr class="tot"><td></td><td></td><td></td><td class="r">Balance on completion</td><td class="r">' + money(t.total - t.deposit) + '</td></tr>';
  }
  var h = '<div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap">' +
    '<div><div class="co-name">' + esc(s.companyName || 'Your Company Name') + '</div><div class="co-meta">' + (coMeta || 'Add your business details in Settings') + '</div></div>' +
    '<div style="text-align:right"><div class="doc-title">' + (isQ ? 'QUOTE' : 'INVOICE') + '</div><div class="doc-num">' + esc(rec.number) + '</div><div class="co-meta" style="margin-top:6px">' + dates + '</div></div></div>' +
    '<hr class="thick"/>' +
    '<div style="display:flex;gap:30px;flex-wrap:wrap"><div style="min-width:220px"><div class="sec-t" style="margin-top:0">' + (isQ ? 'Prepared for' : 'Bill to') + '</div><div class="small">' + clientBlock + '</div></div>' +
    '<div style="flex:1;min-width:220px"><div class="sec-t" style="margin-top:0">Job</div><div style="font-size:16px;font-weight:700">' + esc(rec.title || 'Untitled job') + '</div></div></div>' +
    '<table style="margin-top:22px"><thead><tr><th>Description</th><th class="r" style="text-align:right">Qty</th><th>Unit</th><th class="r" style="text-align:right">Unit price</th><th class="r" style="text-align:right">Amount</th></tr></thead><tbody>' +
    itemRows + docTotalsRows(t, s.taxLabel, rec.taxRate, extra) + '</tbody></table>';
  if (!isQ) {
    h += '<div style="margin-top:20px"><div class="balance-box"><span>Balance due</span><span>' + money(invBalance(rec)) + '</span></div>' +
      '<div class="small" style="margin-top:8px">Amount paid so far: ' + money(rec.paid) + ' of ' + money(rec.total) + ' · Status: ' + invStatus(rec) + '</div></div>';
  }
  if (rec.notes) h += '<div class="sec-t">Notes</div><div class="small">' + esc(rec.notes) + '</div>';
  if (rec.terms) h += '<div class="sec-t">Terms &amp; conditions</div><div class="small">' + esc(rec.terms) + '</div>';
  if (isQ) {
    h += '<div class="accept"><div><div class="line"></div>Accepted by (print name)</div><div><div class="line"></div>Signature</div><div><div class="line"></div>Date</div></div>' +
      '<p class="small" style="margin-top:14px;color:#64748B">By signing, you accept this quote and its terms. The deposit shown above is due on acceptance.</p>';
  }
  h += '<p class="small" style="margin-top:26px;color:#94A3B8;font-size:11px">Thank you for your business. · ' + esc(s.companyName || '') + (s.phone ? ' · ' + esc(s.phone) : '') + (s.email ? ' · ' + esc(s.email) : '') + '</p>';
  return h;
}
function openDoc(kind, id, back) {
  var rec = null;
  (kind === 'quote' ? state.quotes : state.invoices).forEach(function (x) { if (x.id === id) rec = x; });
  if (!rec) return;
  docReturn = back || 'quotes';
  $('docSheet').innerHTML = buildDoc(kind, rec);
  showView('doc');
}
$('btnDocBack').addEventListener('click', function () { showView(docReturn); });
$('btnDocPrint').addEventListener('click', function () { window.print(); });

/* ================= SETTINGS ================= */
function renderSettings() {
  var s = state.settings;
  $('sCompany').value = s.companyName; $('sOwner').value = s.ownerName; $('sAddress').value = s.address;
  $('sPhone').value = s.phone; $('sEmail').value = s.email; $('sWebsite').value = s.website; $('sLicense').value = s.license;
  $('sCurrency').value = s.currency; $('sTaxLabel').value = s.taxLabel; $('sTaxRate').value = s.taxRate;
  $('sValidity').value = s.validityDays; $('sDeposit').value = s.depositPct;
  $('sQuotePrefix').value = s.quotePrefix; $('sNextQuote').value = s.nextQuote;
  $('sInvPrefix').value = s.invoicePrefix; $('sNextInv').value = s.nextInvoice;
  $('sTerms').value = s.terms;
}
$('btnSaveSettings').addEventListener('click', function () {
  var s = state.settings;
  s.companyName = $('sCompany').value.trim(); s.ownerName = $('sOwner').value.trim(); s.address = $('sAddress').value.trim();
  s.phone = $('sPhone').value.trim(); s.email = $('sEmail').value.trim(); s.website = $('sWebsite').value.trim(); s.license = $('sLicense').value.trim();
  s.currency = $('sCurrency').value; s.taxLabel = $('sTaxLabel').value;
  s.taxRate = parseFloat($('sTaxRate').value) || 0;
  s.validityDays = parseInt($('sValidity').value, 10) || 14;
  s.depositPct = parseFloat($('sDeposit').value) || 0;
  s.quotePrefix = $('sQuotePrefix').value || 'Q-';
  s.nextQuote = parseInt($('sNextQuote').value, 10) || s.nextQuote;
  s.invoicePrefix = $('sInvPrefix').value || 'INV-';
  s.nextInvoice = parseInt($('sNextInv').value, 10) || s.nextInvoice;
  s.terms = $('sTerms').value;
  save(); toast('Settings saved.');
});
$('btnExport').addEventListener('click', function () {
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'quote-builder-backup.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  toast('Backup downloaded.');
});
$('btnImport').addEventListener('click', function () { $('importFile').click(); });
$('importFile').addEventListener('change', function () {
  var f = this.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    try {
      var d = JSON.parse(r.result);
      if (!d || typeof d !== 'object' || !('settings' in d)) throw new Error('bad');
      var s = defaultState();
      s.settings = Object.assign(defaultSettings(), d.settings || {});
      s.clients = Array.isArray(d.clients) ? d.clients : [];
      s.items = Array.isArray(d.items) ? d.items : [];
      s.quotes = Array.isArray(d.quotes) ? d.quotes : [];
      s.invoices = Array.isArray(d.invoices) ? d.invoices : [];
      state = s; save(); showView('dashboard');
      toast('Backup imported successfully.');
    } catch (e) { openModal('Import failed', '', '<p style="margin:0;font-size:14.5px;color:var(--ink-2)">That file is not a valid Quote Builder backup. Please choose a JSON file exported from this app.</p>', [{ label: 'OK' }]); }
  };
  r.readAsText(f);
  this.value = '';
});
$('btnErase').addEventListener('click', function () {
  confirmModal('Erase all data?', 'Every client, quote, invoice, library item and your settings will be permanently deleted from this browser. Export a backup first if you might need it.', 'Erase everything', function () {
    state = defaultState(); save(); showView('dashboard'); toast('All data erased. You can load the sample data again from Settings at any time.');
  });
});

/* ================= SAMPLE DATA ================= */
$('btnDemo').addEventListener('click', function () {
  var has = state.quotes.length || state.clients.length;
  var go = function () { loadDemo(); };
  if (has) confirmModal('Load sample data?', 'This replaces everything currently in the app with sample data so you can try the features. Export a backup first if your current data matters.', 'Load sample data', go);
  else go();
});
function demoState() {
  var s = defaultSettings();
  s.companyName = 'Summit Ridge Builders LLC'; s.ownerName = 'Mike Torres';
  s.address = '4210 Industrial Pkwy, Austin, TX 78744'; s.phone = '(512) 555-0147';
  s.email = 'quotes@summitridge.example.com'; s.website = 'summitridge.example.com'; s.license = 'TX GC License #88412';
  s.currency = 'USD'; s.taxLabel = 'Sales Tax'; s.taxRate = 8.25; s.validityDays = 14; s.depositPct = 50;
  s.nextQuote = 1005; s.nextInvoice = 1002;
  var c1 = { id: uid(), name: 'John Miller', company: '', email: 'john.miller@example.com', phone: '(512) 555-0119', address: '18 Willow Creek Dr, Austin, TX 78746' };
  var c2 = { id: uid(), name: 'Sarah Nguyen', company: 'Nguyen Property Group', email: 'sarah.nguyen@example.com', phone: '(512) 555-0173', address: '900 Congress Ave, Suite 400, Austin, TX 78701' };
  var c3 = { id: uid(), name: 'David Okafor', company: '', email: 'david.okafor@example.com', phone: '(737) 555-0128', address: '7 Barton Springs Rd, Austin, TX 78704' };
  var items = [
    { id: uid(), desc: 'Carpenter labour', type: 'Labour', unit: 'hr', price: 65 },
    { id: uid(), desc: 'General labourer', type: 'Labour', unit: 'hr', price: 45 },
    { id: uid(), desc: 'Plywood sheet 4×8 ft, 3/4 in', type: 'Material', unit: 'each', price: 58 },
    { id: uid(), desc: 'Interior latex paint, gallon', type: 'Material', unit: 'each', price: 42 },
    { id: uid(), desc: 'Call-out / site visit fee', type: 'Labour', unit: 'job', price: 95 }
  ];
  var now = Date.now(), day = 86400000;
  function mkq(num, client, title, daysAgo, status, lines, discT, discV, dep) {
    var d = new Date(Date.now() - daysAgo * day);
    var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return { id: uid(), number: 'Q-' + num, clientId: client.id, title: title, date: iso, expiry: addDays(iso, 14), status: status,
      items: lines, discountType: discT, discountValue: discV, taxRate: 8.25, depositPct: dep,
      notes: '', terms: s.terms, createdAt: now - daysAgo * day };
  }
  var q1 = mkq(1001, c1, 'Kitchen remodel — cabinets & worktops', 12, 'Invoiced', [
    { desc: 'Carpenter labour', type: 'Labour', qty: 40, unit: 'hr', price: 65 },
    { desc: 'Cabinet units, shaker style', type: 'Material', qty: 8, unit: 'each', price: 420 },
    { desc: 'Quartz worktop, fitted', type: 'Material', qty: 1, unit: 'job', price: 1850 },
    { desc: 'General labourer (demo & disposal)', type: 'Labour', qty: 12, unit: 'hr', price: 45 }
  ], 'pct', 0, 50);
  q1.notes = 'Start date to be confirmed once the deposit is received. Cabinets take 2–3 weeks to arrive.';
  var q2 = mkq(1002, c2, 'Office fit-out — partition walls', 6, 'Accepted', [
    { desc: 'Carpenter labour', type: 'Labour', qty: 56, unit: 'hr', price: 65 },
    { desc: 'Plywood sheet 4×8 ft, 3/4 in', type: 'Material', qty: 24, unit: 'each', price: 58 },
    { desc: 'Interior latex paint, gallon', type: 'Material', qty: 10, unit: 'each', price: 42 }
  ], 'pct', 5, 40);
  var q3 = mkq(1003, c3, 'Fence replacement — 60 ft cedar', 3, 'Sent', [
    { desc: 'General labourer', type: 'Labour', qty: 16, unit: 'hr', price: 45 },
    { desc: 'Cedar fence panels, 6 ft', type: 'Material', qty: 10, unit: 'each', price: 118 },
    { desc: 'Concrete post mix, bag', type: 'Material', qty: 12, unit: 'each', price: 9.5 }
  ], 'pct', 0, 50);
  var q4 = mkq(1004, c1, 'Bathroom retile — floor & shower', 1, 'Draft', [
    { desc: 'Tiler labour', type: 'Labour', qty: 24, unit: 'hr', price: 70 },
    { desc: 'Porcelain floor tiles', type: 'Material', qty: 90, unit: 'sq ft', price: 6.75 }
  ], 'pct', 0, 50);
  var t1 = calcTotals(q1);
  var inv1 = { id: uid(), number: 'INV-1001', quoteId: q1.id, quoteNumber: q1.number, clientId: c1.id, title: q1.title,
    date: addDays(q1.date, 2), dueDate: addDays(q1.date, 16), items: JSON.parse(JSON.stringify(q1.items)),
    discountType: 'pct', discountValue: 0, taxRate: 8.25, total: Math.round(t1.total * 100) / 100,
    paid: Math.round(t1.deposit * 100) / 100, notes: q1.notes, terms: s.terms, createdAt: now - 10 * day };
  return { settings: s, clients: [c1, c2, c3], items: items, quotes: [q1, q2, q3, q4], invoices: [inv1] };
}
function loadDemo() {
  state = demoState();
  save(); showView('dashboard');
  toast('Sample data loaded — explore the app, then erase it in Settings when you are ready.', 'success');
}

/* ================= INIT ================= */
var seededFirstRun = false;
try { seededFirstRun = !localStorage.getItem(DB_KEY); } catch (e) { seededFirstRun = false; }
if (seededFirstRun) { state = demoState(); save(); }
showView('dashboard');
if (seededFirstRun) toast('Sample data is loaded so you can explore — erase it in Settings when you are ready.');
