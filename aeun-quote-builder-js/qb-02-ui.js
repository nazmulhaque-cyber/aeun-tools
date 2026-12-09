/* ====================================================================
 * Quote Builder v2 — UI shell: modal, navigation, "download this app", night mode.
 * Load order 2 of 8.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
/* ---------- modal ---------- */
function openModal(title, sub, bodyHTML, buttons) {
  $('modalTitle').textContent = title;
  $('modalSub').textContent = sub || '';
  $('modalSub').style.display = sub ? '' : 'none';
  $('modalBody').innerHTML = bodyHTML;
  var foot = $('modalFoot'); foot.innerHTML = '';
  (buttons || [{ label: 'Close' }]).forEach(function (b) {
    var btn = document.createElement('button');
    btn.className = 'btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : '');
    btn.textContent = b.label;
    btn.addEventListener('click', function () { if (b.onClick) b.onClick(); if (!b.keepOpen) closeModal(); });
    foot.appendChild(btn);
  });
  $('modalBack').classList.add('open');
}
function closeModal() { $('modalBack').classList.remove('open'); }
function confirmModal(title, text, okLabel, onOk) {
  openModal(title, '', '<p style="margin:0;font-size:14.5px;color:var(--ink-2)">' + esc(text) + '</p>', [
    { label: 'Cancel' },
    { label: okLabel || 'Delete', danger: true, onClick: onOk }
  ]);
}
$('modalBack').addEventListener('click', function (e) { if (e.target === this) closeModal(); });

/* ---------- navigation ---------- */
var TITLES = { dashboard: 'Dashboard', quotes: 'Quotes', editor: 'Quote Editor', invoices: 'Invoices', clients: 'Clients', library: 'Item Library', settings: 'Settings', doc: 'Document' };
var currentView = 'dashboard';
var docReturn = 'quotes';
function showView(name) {
  currentView = name;
  document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('active'); });
  var el = $('view-' + name); if (el) el.classList.add('active');
  document.querySelectorAll('#mainNav button').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === name); });
  $('pageTitle').textContent = TITLES[name] || 'Quote Builder';
  window.scrollTo(0, 0);
  if (name === 'dashboard') renderDashboard();
  if (name === 'quotes') renderQuotes();
  if (name === 'invoices') renderInvoices();
  if (name === 'clients') renderClients();
  if (name === 'library') renderLibrary();
  if (name === 'settings') renderSettings();
  updateNavCounts();
}
function updateNavCounts() {
  var qc = $('navQuoteCount'), ic = $('navInvCount');
  qc.textContent = state.quotes.length; qc.style.display = state.quotes.length ? '' : 'none';
  var open = state.invoices.filter(function (i) { return invBalance(i) > 0; }).length;
  ic.textContent = open; ic.style.display = open ? '' : 'none';
}
document.querySelectorAll('#mainNav button').forEach(function (b) {
  b.addEventListener('click', function () { showView(b.dataset.nav); });
});

/* ---------- download this app ---------- */
/* Modules that make up this app, in load order. The hosted page loads them
   as separate files; "Download this app" inlines them back into one file
   so the downloaded copy still works standalone. */
var QB_MODULES = ['qb-01-core.js', 'qb-02-ui.js', 'qb-03-dashboard.js', 'qb-04-quotes.js',
  'qb-05-invoices.js', 'qb-06-clients-library.js', 'qb-07-print-settings.js', 'qb-08-v2.js'];
function downloadApp() {
  var jobs = QB_MODULES.map(function (f) {
    return fetch('aeun-quote-builder-js/' + f).then(function (r) { if (!r.ok) throw new Error(f); return r.text(); });
  });
  Promise.all(jobs).then(function (texts) {
    var doc = '<!doctype html>\n' + document.documentElement.outerHTML;
    QB_MODULES.forEach(function (f, i) {
      var re = new RegExp('<script\\s+src="aeun-quote-builder-js/' + f.replace(/\./g, '\\.') + '"[^>]*></script>', 'g');
      var inline = '<script>\n' + texts[i].replace(/<\/script/gi, '<\\/script') + '\n</script>';
      /* replacement function (not a string): module code contains $'
         sequences, which replace() would expand into copies of the page */
      doc = doc.replace(re, function () { return inline; });
    });
    var blob = new Blob([doc], { type: 'text/html' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'quote-builder.html';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('App file downloaded — save it anywhere and open it in a browser.', 'success');
  }).catch(function () {
    toast('Could not build an offline copy from this page — please download from the hosted demo.', 'error');
  });
}
$('btnDownloadApp').addEventListener('click', downloadApp);/* Night mode */ var LS_THEME="aeun_quote_theme_v1"; var aeunTheme="day"; try{ if(localStorage.getItem(LS_THEME)==="night") aeunTheme="night";}catch(e){} function themeLabel(){ return aeunTheme==="night"?"☀️ Day mode":"🌙 Night mode";} function syncThemeBtn(){ var b=$("themeToggle"); if(b){ b.textContent=themeLabel(); b.setAttribute("aria-pressed", aeunTheme==="night"?"true":"false");}} function applyTheme(){ document.documentElement.setAttribute("data-theme", aeunTheme); syncThemeBtn();} function toggleTheme(){ aeunTheme=(aeunTheme==="night")?"day":"night"; try{ localStorage.setItem(LS_THEME, aeunTheme);}catch(e){} applyTheme();} (function(){ if(window.__aeunThemeInit){ applyTheme(); return;} window.__aeunThemeInit=true; var t=$("themeToggle"); if(t) t.addEventListener("click", toggleTheme); applyTheme();})();
