/* ====================================================================
 * Quote Builder v2 — Core: state, persistence (localStorage), helpers, exact money math.
 * Load order 1 of 8. Defines DB_KEY, state, load(), save(), esc(), money().
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
var DB_KEY = 'aeun_quote_builder_v1';
var SYMBOLS = { USD: '$', GBP: '£', EUR: '€' };
var UNITS = ['each', 'hr', 'ft', 'm', 'sq ft', 'day', 'job'];
var STATUSES = ['Draft', 'Sent', 'Accepted', 'Declined', 'Expired', 'Invoiced'];

function defaultSettings() {
  return {
    companyName: '', ownerName: '', address: '', phone: '', email: '', website: '', license: '',
    currency: 'USD', taxLabel: 'Sales Tax', taxRate: 0, validityDays: 14, depositPct: 50,
    quotePrefix: 'Q-', nextQuote: 1001, invoicePrefix: 'INV-', nextInvoice: 1001,
    terms: 'This quote is valid until the expiry date shown. A deposit is required before work begins; the remaining balance is due on completion. Prices include the materials and labour listed above only. Any additional work will be quoted separately before it is carried out.'
  };
}
function defaultState() { return { settings: defaultSettings(), clients: [], items: [], quotes: [], invoices: [] }; }

var state = load();
function load() {
  try {
    var raw = localStorage.getItem(DB_KEY);
    if (!raw) return defaultState();
    var d = JSON.parse(raw);
    var s = defaultState();
    s.settings = Object.assign(defaultSettings(), d.settings || {});
    s.clients = Array.isArray(d.clients) ? d.clients : [];
    s.items = Array.isArray(d.items) ? d.items : [];
    s.quotes = Array.isArray(d.quotes) ? d.quotes : [];
    s.invoices = Array.isArray(d.invoices) ? d.invoices : [];
    return s;
  } catch (e) { return defaultState(); }
}
function save() { try { localStorage.setItem(DB_KEY, JSON.stringify(state)); } catch (e) {} }

/* ---------- helpers ---------- */
var _uid = 0;
function uid() { _uid++; return Date.now().toString(36) + _uid.toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function sym() { return SYMBOLS[state.settings.currency] || '$'; }
function money(n) {
  n = Number(n) || 0;
  var v = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (n < 0 ? '−' : '') + sym() + v;
}
function todayISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function addDays(iso, days) {
  var p = (iso || todayISO()).split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
  d.setDate(d.getDate() + (parseInt(days, 10) || 0));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fmtDate(iso) {
  if (!iso) return '—';
  var p = String(iso).split('-'); if (p.length !== 3) return esc(iso);
  var d = new Date(+p[0], +p[1] - 1, +p[2]);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function clientById(id) { for (var i = 0; i < state.clients.length; i++) if (state.clients[i].id === id) return state.clients[i]; return null; }
function clientName(id) { var c = clientById(id); return c ? c.name : '—'; }
function $(id) { return document.getElementById(id); }

var toastTimer = null;
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
}

/* ---------- exact money math ---------- */
function calcTotals(o) {
  var sub = 0;
  (o.items || []).forEach(function (it) { sub += (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0); });
  var dv = parseFloat(o.discountValue) || 0;
  var disc = o.discountType === 'pct' ? sub * dv / 100 : Math.min(dv, sub);
  if (disc < 0) disc = 0;
  var taxable = sub - disc;
  var tax = taxable * (parseFloat(o.taxRate) || 0) / 100;
  var total = taxable + tax;
  var deposit = total * (parseFloat(o.depositPct) || 0) / 100;
  return { subtotal: sub, discount: disc, taxable: taxable, tax: tax, total: total, deposit: deposit };
}
function invBalance(inv) { return Math.max(0, (parseFloat(inv.total) || 0) - (parseFloat(inv.paid) || 0)); }
function invStatus(inv) {
  var paid = parseFloat(inv.paid) || 0, total = parseFloat(inv.total) || 0;
  if (paid <= 0) return 'Unpaid';
  if (paid >= total - 0.004) return 'Paid';
  return 'Part Paid';
}
function badge(status) {
  var cls = 'b-' + status.toLowerCase().replace(/\s/g, '');
  return '<span class="badge ' + cls + '">' + esc(status) + '</span>';
}
