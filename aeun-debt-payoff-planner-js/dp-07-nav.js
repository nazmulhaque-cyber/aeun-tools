/* ====================================================================
 * Debt Payoff Planner — View navigation (sidebar dashboard).
 * Load order 7 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
/* ---------------- View navigation (sidebar dashboard) ---------------- */
var VIEW_META = {
  dashboard: ['Dashboard', 'Your debt-free journey at a glance.'],
  debts: ['My Debts', 'Add, edit and organise everything you owe.'],
  strategy: ['Strategy', 'Snowball or avalanche — choose how your extra money attacks your debts.'],
  schedule: ['Schedule', 'Every month of your plan — payment, interest and balance left.'],
  backup: ['Backup & Settings', 'Export, import or reset your data. It never leaves this browser.']
};
function showView(name){
  if(!VIEW_META[name]) name = 'dashboard';
  document.querySelectorAll('.nav-item').forEach(function(b){
    b.classList.toggle('active', b.getAttribute('data-view') === name);
  });
  Object.keys(VIEW_META).forEach(function(k){
    var v = $('view-' + k);
    if(v) v.classList.toggle('active', k === name);
  });
  $('viewTitle').textContent = VIEW_META[name][0];
  $('viewSub').textContent = VIEW_META[name][1];
  try{ history.replaceState(null, '', '#' + name); }catch(e){}
  window.scrollTo({ top: 0 });
}
document.querySelectorAll('.nav-item').forEach(function(b){
  b.addEventListener('click', function(){ showView(b.getAttribute('data-view')); });
});
window.addEventListener('hashchange', function(){
  showView((location.hash || '').replace('#', '') || 'dashboard');
});
document.querySelectorAll('[data-act]').forEach(function(b){
  b.addEventListener('click', function(){
    var target = { demo:'btnDemoTop', export:'btnExport', import:'btnImport', print:'btnPrint' }[b.getAttribute('data-act')];
    if(target) $(target).click();
  });
});
