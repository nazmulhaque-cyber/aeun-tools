/* ====================================================================
 * Debt Payoff Planner — Init: first render + view from URL hash.
 * Load order 8 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
/* ---------------- Init ---------------- */
render();
showView((location.hash || '').replace('#', '') || 'dashboard');
