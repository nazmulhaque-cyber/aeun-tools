/* ====================================================================
 * Debt Payoff Planner — Core: state, persistence (localStorage), helpers, formatting.
 * Load order 1 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
var LS_KEY = 'debt_payoff_planner_v1';
var MAX_MONTHS = 1200; // 100-year safety cap

/* ---------------- State ---------------- */
var state = loadState();
var editingId = null;

function defaultState(){
  return { debts: [], extra: 0, strategy: 'snowball', demo: false };
}
function loadState(){
  try{
    var raw = localStorage.getItem(LS_KEY);
    if(!raw) return defaultState();
    var s = JSON.parse(raw);
    if(!s || !Array.isArray(s.debts)) return defaultState();
    s.extra = Number(s.extra) || 0;
    if(s.strategy !== 'avalanche') s.strategy = 'snowball';
    s.demo = !!s.demo;
    return s;
  }catch(e){ return defaultState(); }
}
function saveState(){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }catch(e){}
}
function uid(){
  return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

/* ---------------- Formatting ---------------- */
function money(n){
  var v = Math.round((Number(n) || 0) * 100) / 100;
  var neg = v < 0; v = Math.abs(v);
  var parts = v.toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-$' : '$') + parts[0] + '.' + parts[1];
}
function num2(n){ return (Math.round((Number(n)||0)*100)/100).toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2}); }
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function monthLabel(offset){ // offset months from now (1 = next month)
  var d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}
function monthShort(offset){
  var d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return MONTHS[d.getMonth()].slice(0,3) + ' ' + d.getFullYear();
}
