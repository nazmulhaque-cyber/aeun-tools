/* ====================================================================
 * Quote Builder v2 — Dashboard view rendering.
 * Load order 3 of 8.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
/* ================= DASHBOARD ================= */
function emptyHTML(icon, title, text, btnLabel, btnId) {
  return '<div class="empty"><div class="eic">' + icon + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
    (btnLabel ? '<button class="btn primary" data-empty-btn="' + btnId + '">' + esc(btnLabel) + '</button>' : '') + '</div>';
}
var ICON_DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>';
var ICON_USERS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>';
var ICON_BOX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>';

function renderDashboard() {
  var now = new Date();
  var thisMonth = state.quotes.filter(function (q) {
    if (!q.date) return false; var p = q.date.split('-');
    return +p[0] === now.getFullYear() && (+p[1] - 1) === now.getMonth();
  });
  var accepted = state.quotes.filter(function (q) { return q.status === 'Accepted'; });
  var invoiced = state.quotes.filter(function (q) { return q.status === 'Invoiced'; });
  var declined = state.quotes.filter(function (q) { return q.status === 'Declined'; });
  var decided = accepted.length + invoiced.length + declined.length;
  var wonVal = accepted.concat(invoiced).reduce(function (s, q) { return s + calcTotals(q).total; }, 0);
  var outstanding = state.invoices.reduce(function (s, i) { return s + invBalance(i); }, 0);
  var openInv = state.invoices.filter(function (i) { return invBalance(i) > 0; });

  $('stMonth').textContent = thisMonth.length;
  $('stMonthSub').textContent = thisMonth.length ? 'Created in ' + now.toLocaleDateString('en-US', { month: 'long' }) : 'No quotes yet this month';
  if (decided > 0) {
    $('stWin').textContent = Math.round((accepted.length + invoiced.length) / decided * 100) + '%';
    $('stWinSub').textContent = (accepted.length + invoiced.length) + ' won · ' + declined.length + ' declined';
  } else { $('stWin').textContent = '—'; $('stWinSub').textContent = 'Accepted vs declined'; }
  $('stAccepted').textContent = money(wonVal);
  $('stOutstanding').textContent = money(outstanding);
  $('stOutstandingSub').textContent = openInv.length ? openInv.length + ' open invoice' + (openInv.length > 1 ? 's' : '') : 'Nothing outstanding';

  var recent = state.quotes.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }).slice(0, 5);
  if (!recent.length) {
    $('dashRecent').innerHTML = emptyHTML(ICON_DOC, 'No quotes yet', 'Create your first quote and it will show up here. Set up your business profile in Settings so it prints on the document.', 'Create a quote', 'dashNewQuote');
  } else {
    $('dashRecent').innerHTML = recent.map(function (q) {
      return '<div class="list-row"><div class="grow"><div class="t">' + esc(q.number) + ' — ' + esc(q.title || 'Untitled job') + '</div>' +
        '<div class="s">' + esc(clientName(q.clientId)) + ' · ' + fmtDate(q.date) + '</div></div>' +
        '<div><div class="amt">' + money(calcTotals(q).total) + '</div><div style="text-align:right;margin-top:3px">' + badge(q.status) + '</div></div></div>';
    }).join('');
  }
  if (!openInv.length) {
    $('dashInvoices').innerHTML = '<div class="empty" style="padding:30px 16px"><div class="eic">' + ICON_DOC + '</div><h3>Nothing outstanding</h3><p>When you convert an accepted quote into an invoice, any unpaid balance will appear here.</p></div>';
  } else {
    $('dashInvoices').innerHTML = openInv.slice(0, 5).map(function (inv) {
      return '<div class="list-row"><div class="grow"><div class="t">' + esc(inv.number) + ' — ' + esc(inv.title || 'Untitled job') + '</div>' +
        '<div class="s">' + esc(clientName(inv.clientId)) + ' · due ' + fmtDate(inv.dueDate) + '</div></div>' +
        '<div><div class="amt" style="color:var(--red)">' + money(invBalance(inv)) + '</div><div style="text-align:right;margin-top:3px">' + badge(invStatus(inv)) + '</div></div></div>';
    }).join('');
  }
  var eb = document.querySelector('[data-empty-btn="dashNewQuote"]');
  if (eb) eb.addEventListener('click', function () { openEditor(null); });
}
$('btnDashNewQuote').addEventListener('click', function () { openEditor(null); });
$('btnNewQuoteTop').addEventListener('click', function () { openEditor(null); });
$('btnQuotesNew').addEventListener('click', function () { openEditor(null); });
$('btnDashNewClient').addEventListener('click', function () { openClientModal(null); });
