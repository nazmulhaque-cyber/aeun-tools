/* ====================================================================
 * Quote Builder v2 — v2 patch: initial loader, success/error toasts, view skeletons,
 * empty-state restore, mobile bottom nav + More sheet.
 * Load order 8 of 8. Overrides the v1 toast() with a typed variant.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
(function () {
'use strict';

/* --- Initial loader: fade out once the page is ready --- */
function hideLoader() {
  var l = document.getElementById('v2Loader');
  if (!l || l.classList.contains('done')) return;
  l.classList.add('done');
  setTimeout(function () { if (l.parentNode) l.parentNode.removeChild(l); }, 450);
}
window.addEventListener('load', function () { setTimeout(hideLoader, 350); });
setTimeout(hideLoader, 3000); /* fallback if load is delayed */

/* --- Toast with success / error variants (replaces the v1 plain toast) --- */
var toastTimer2 = null;
toast = function (msg, type) {
  var t = document.getElementById('toast');
  if (!t) return;
  /* also cancel the v1 first-run toast timer, or it can hide this toast early */
  try { if (typeof toastTimer !== 'undefined') clearTimeout(toastTimer); } catch (e) {}
  t.classList.remove('success', 'error', 'show');
  var prefix = '';
  if (type === 'success') { t.classList.add('success'); prefix = '\u2713 '; }
  else if (type === 'error') { t.classList.add('error'); prefix = '! '; }
  t.textContent = prefix + msg;
  t.classList.add('show');
  clearTimeout(toastTimer2);
  toastTimer2 = setTimeout(function () { t.classList.remove('show'); }, 3200);
};

/* --- View changes: brief skeleton so navigation never feels dead --- */
var skel = document.createElement('div');
skel.id = 'v2Skel';
skel.innerHTML = '<div class="v2-skel-card"><div class="v2-skel-line short"></div>' +
  '<div class="v2-skel-line med"></div><div class="v2-skel-line"></div></div>' +
  '<div class="v2-skel-card"><div class="v2-skel-line med"></div><div class="v2-skel-line"></div></div>';
var showViewBase = showView;
var skelTimer = null;
showView = function (name) {
  var content = document.querySelector('.content');
  var active = document.querySelector('.view.active');
  if (active) active.classList.remove('active');
  if (content && !document.getElementById('v2Skel')) content.insertBefore(skel, content.firstChild);
  skel.style.display = 'block';
  window.scrollTo(0, 0);
  clearTimeout(skelTimer);
  skelTimer = setTimeout(function () {
    skel.style.display = 'none';
    showViewBase(name);
    syncMobileNav(name);
  }, 220);
};

/* --- Busy state on primary buttons (visual only — handlers still run) --- */
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('.btn.primary') : null;
  if (!b) return;
  b.classList.add('is-busy');
  setTimeout(function () { b.classList.remove('is-busy'); }, 650);
});

/* --- Empty states: add a one-click "Load sample data" restore --- */
var emptyBase = emptyHTML;
emptyHTML = function (icon, title, text, btnLabel, btnId) {
  var html = emptyBase(icon, title, text, btnLabel, btnId);
  return html.replace(/<\/div>$/, '<div class="e-actions">' +
    '<button class="btn" type="button" data-load-sample>Load sample data</button></div></div>');
};
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-load-sample]') : null;
  if (!b) return;
  confirmModal('Load sample data?',
    'This replaces everything currently in the app with sample data so you can try the features. Export a backup first if your current data matters.',
    'Load sample data', function () { loadDemo(); });
});

/* --- Mobile bottom nav + More sheet --- */
function syncMobileNav(name) {
  document.querySelectorAll('#mobileNav button').forEach(function (b) {
    var n = b.getAttribute('data-mnav');
    var on = n === name || (n === 'more' && (name === 'library' || name === 'settings'));
    b.classList.toggle('active', !!on);
  });
  var qc = document.getElementById('navQuoteCount');
  var mc = document.getElementById('mNavQuoteCount');
  if (qc && mc) { mc.textContent = qc.textContent; mc.style.display = qc.style.display; }
  var ic = document.getElementById('navInvCount');
  var mi = document.getElementById('mNavInvCount');
  if (ic && mi) { mi.textContent = ic.textContent; mi.style.display = ic.style.display; }
}
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-mnav]') : null;
  if (!b) return;
  var n = b.getAttribute('data-mnav');
  var sheet = document.getElementById('moreSheet');
  if (n === 'more') { if (sheet) sheet.classList.add('open'); return; }
  if (n === 'close') { if (sheet) sheet.classList.remove('open'); return; }
  if (sheet) sheet.classList.remove('open');
  if (n === 'editor') return;
  showView(n);
});
document.addEventListener('click', function (e) {
  var s = document.getElementById('moreSheet');
  if (s && s.classList.contains('open') && e.target === s) s.classList.remove('open');
});
syncMobileNav('dashboard');
})();
