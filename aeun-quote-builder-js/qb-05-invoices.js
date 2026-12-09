/* ====================================================================
 * Quote Builder v2 — Invoices view + quote-to-invoice conversion.
 * Load order 5 of 8.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
/* ================= INVOICES ================= */
function convertToInvoice(q) {
  var t = calcTotals(q);
  var inv = {
    id: uid(), number: state.settings.invoicePrefix + state.settings.nextInvoice,
    quoteId: q.id, quoteNumber: q.number, clientId: q.clientId, title: q.title,
    date: todayISO(), dueDate: addDays(todayISO(), 14),
    items: JSON.parse(JSON.stringify(q.items || [])),
    discountType: q.discountType, discountValue: q.discountValue, taxRate: q.taxRate,
    total: Math.round(t.total * 100) / 100, paid: 0,
    notes: q.notes || '', terms: q.terms || '', createdAt: Date.now()
  };
  state.settings.nextInvoice++;
  state.invoices.push(inv);
  q.status = 'Invoiced';
  save(); updateNavCounts();
  toast('Invoice ' + inv.number + ' created from quote ' + q.number + '.');
  if (currentView === 'editor') { ed.status = 'Invoiced'; fillEditor(); }
  showView('invoices');
}
function renderInvoices() {
  var rows = state.invoices.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  $('invEmpty').innerHTML = '';
  if (!rows.length) {
    $('invRows').innerHTML = '';
    $('invEmpty').innerHTML = emptyHTML(ICON_DOC, 'No invoices yet', 'Invoices are created from accepted quotes. Mark a quote as Accepted, then use "Convert to Invoice" — the amounts are copied over automatically.', null, '');
    return;
  }
  $('invRows').innerHTML = rows.map(function (inv) {
    var st = invStatus(inv), bal = invBalance(inv);
    return '<tr><td class="qnum">' + esc(inv.number) + '</td><td>' + esc(clientName(inv.clientId)) + '</td><td>' + esc(inv.title || 'Untitled job') + '</td>' +
      '<td style="white-space:nowrap">' + fmtDate(inv.dueDate) + '</td><td class="r"><b>' + money(inv.total) + '</b></td><td class="r">' + money(inv.paid) + '</td>' +
      '<td class="r"><b style="color:' + (bal > 0 ? 'var(--red)' : 'var(--green)') + '">' + money(bal) + '</b></td><td>' + badge(st) + '</td>' +
      '<td><div class="row-actions">' +
      '<button class="btn sm" data-iact="pay" data-id="' + inv.id + '">Record payment</button>' +
      '<button class="btn sm ghost" data-iact="print" data-id="' + inv.id + '">Print</button>' +
      '<button class="icon-btn red" data-iact="del" data-id="' + inv.id + '" title="Delete invoice" aria-label="Delete invoice"><svg class="ic" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button>' +
      '</div></td></tr>';
  }).join('');
  document.querySelectorAll('#invRows [data-iact]').forEach(function (b) {
    b.addEventListener('click', function () { invoiceAction(b.dataset.iact, b.dataset.id); });
  });
}
function invoiceAction(act, id) {
  var inv = null; state.invoices.forEach(function (x) { if (x.id === id) inv = x; });
  if (!inv) return;
  if (act === 'print') openDoc('invoice', id, 'invoices');
  if (act === 'del') {
    confirmModal('Delete this invoice?', 'Invoice ' + inv.number + ' will be permanently deleted. The original quote is not affected.', 'Delete invoice', function () {
      state.invoices = state.invoices.filter(function (x) { return x.id !== id; });
      save(); renderInvoices(); updateNavCounts(); toast('Invoice deleted.');
    });
  }
  if (act === 'pay') {
    var bal = invBalance(inv);
    openModal('Record payment — ' + inv.number, 'Total ' + money(inv.total) + ' · already paid ' + money(inv.paid) + ' · balance due ' + money(bal),
      '<div class="field"><label>Payment amount received</label><input id="payAmt" type="number" min="0" step="0.01" value="' + (bal > 0 ? bal.toFixed(2) : '') + '" /></div>' +
      '<div class="field" style="margin-bottom:0"><label>Or set total paid so far</label><input id="payTotal" type="number" min="0" step="0.01" value="' + (parseFloat(inv.paid) || 0).toFixed(2) + '" /></div>',
      [
        { label: 'Cancel' },
        { label: 'Save payment', primary: true, onClick: function () {
          var add = parseFloat($('payAmt').value) || 0;
          var setTotal = parseFloat($('payTotal').value);
          if (!isNaN(setTotal) && Math.abs(setTotal - (parseFloat(inv.paid) || 0)) > 0.004) inv.paid = setTotal;
          else inv.paid = (parseFloat(inv.paid) || 0) + add;
          if (inv.paid < 0) inv.paid = 0;
          if (inv.paid > inv.total) inv.paid = inv.total;
          inv.paid = Math.round(inv.paid * 100) / 100;
          save(); renderInvoices(); updateNavCounts(); toast('Payment saved — ' + inv.number + ' is now ' + invStatus(inv) + '.');
        } }
      ]);
  }
}
