/* ====================================================================
 * Debt Payoff Planner — Controls + demo data + backup export/import + print.
 * Load order 6 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
/* ---------------- Controls ---------------- */
$('segSnow').addEventListener('click', function(){
  state.strategy = 'snowball'; saveState(); render();
});
$('segAval').addEventListener('click', function(){
  state.strategy = 'avalanche'; saveState(); render();
});
$('fExtra').addEventListener('input', function(){
  var v = parseFloat($('fExtra').value);
  if($('fExtra').value.trim() !== '' && !(v >= 0)){
    $('extraErr').style.display = 'block';
    return;
  }
  $('extraErr').style.display = 'none';
  state.extra = isNaN(v) ? 0 : Math.max(0, v);
  saveState();
  render();
});

/* ---------------- Demo data ---------------- */
var DEMO = [
  { name:'Store Credit Card', balance: 900,  apr: 12.99, min: 30 },
  { name:'Visa Card',         balance: 3200, apr: 24.99, min: 85 },
  { name:'Mastercard',        balance: 5400, apr: 29.99, min: 140 },
  { name:'Car Loan',          balance: 9800, apr: 6.90,  min: 210 }
];
function loadDemo(){
  state.debts = DEMO.map(function(d){
    return { id: uid(), name: d.name, balance: d.balance, apr: d.apr, min: d.min };
  });
  state.extra = 150;
  state.demo = true;
  cancelEdit();
  saveState();
  render();
  toast('Demo data loaded — 4 sample debts with $150/month extra.');
}
function clearDemo(){
  state.debts = [];
  state.extra = 0;
  state.demo = false;
  cancelEdit();
  saveState();
  render();
  toast('Demo cleared. The planner is empty and ready for your real debts.');
}
$('btnDemoTop').addEventListener('click', function(){
  if(state.debts.length && !state.demo){
    if(!window.confirm('Loading demo data will replace your current debts. Export a backup first if you need them. Continue?')) return;
  }
  loadDemo();
});
$('btnDemoEmpty').addEventListener('click', loadDemo);
$('btnClearDemo').addEventListener('click', clearDemo);

$('btnClearAll').addEventListener('click', function(){
  if(!state.debts.length && !state.extra){ toast('Nothing to clear — the planner is already empty.'); return; }
  if(!window.confirm('Clear ALL data — every debt, your extra payment and settings? This can’t be undone.')) return;
  state = defaultState();
  cancelEdit();
  saveState();
  render();
  toast('All data cleared.');
});

/* ---------------- Backup export / import ---------------- */
$('btnExport').addEventListener('click', function(){
  var payload = {
    app: 'Debt Payoff Planner by AEUN',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state
  };
  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'debt-payoff-planner-backup.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 400);
  toast('Backup downloaded.');
});

$('btnImport').addEventListener('click', function(){ $('fileImport').click(); });
$('fileImport').addEventListener('change', function(){
  var file = this.files && this.files[0];
  this.value = '';
  if(!file) return;
  var reader = new FileReader();
  reader.onload = function(){
    try{
      var parsed = JSON.parse(String(reader.result));
      var data = parsed && parsed.data ? parsed.data : parsed;
      if(!data || !Array.isArray(data.debts)) throw new Error('bad format');
      var clean = [];
      data.debts.forEach(function(d){
        var balance = Number(d.balance), apr = Number(d.apr), min = Number(d.min);
        if(!d.name || !(balance > 0) || !(apr >= 0 && apr <= 100) || !(min > 0)) throw new Error('bad debt');
        clean.push({ id: d.id ? String(d.id) : uid(), name: String(d.name).slice(0,60), balance: balance, apr: apr, min: min });
      });
      state = {
        debts: clean,
        extra: Math.max(0, Number(data.extra) || 0),
        strategy: data.strategy === 'avalanche' ? 'avalanche' : 'snowball',
        demo: !!data.demo
      };
      cancelEdit();
      saveState();
      render();
      toast('Backup imported — your plan has been restored.');
    }catch(e){
      toast('That file doesn’t look like a valid Debt Payoff Planner backup.');
    }
  };
  reader.readAsText(file);
});

/* ---------------- Print ---------------- */
$('btnPrint').addEventListener('click', function(){ window.print(); });
