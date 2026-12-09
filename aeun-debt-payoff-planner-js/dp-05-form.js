/* ====================================================================
 * Debt Payoff Planner — Form handling: validation, edit, delete.
 * Load order 5 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
/* ---------------- Form handling ---------------- */
function setInvalid(input, bad){
  input.closest('.field').classList.toggle('invalid', bad);
  return !bad;
}
function validateForm(){
  var name = $('fName').value.trim();
  var balance = parseFloat($('fBalance').value);
  var apr = parseFloat($('fApr').value);
  var min = parseFloat($('fMin').value);
  var ok = true;
  ok = setInvalid($('fName'), !name) && ok;
  ok = setInvalid($('fBalance'), !(balance > 0)) && ok;
  ok = setInvalid($('fApr'), !(apr >= 0 && apr <= 100)) && ok;
  ok = setInvalid($('fMin'), !(min > 0)) && ok;
  return ok ? { name:name, balance:balance, apr:apr, min:min } : null;
}
function liveMinWarn(){
  var balance = parseFloat($('fBalance').value);
  var apr = parseFloat($('fApr').value);
  var min = parseFloat($('fMin').value);
  var w = '';
  if(balance > 0 && apr >= 0 && min > 0){
    var monthlyInterest = balance * (apr/100) / 12;
    if(min <= monthlyInterest){
      w = '⚠ This minimum (' + money(min) + ') doesn’t cover the monthly interest (' + money(monthlyInterest) + ') — the balance would never fall.';
    }
  }
  $('minWarn').textContent = w;
}
['fBalance','fApr','fMin'].forEach(function(id){
  $(id).addEventListener('input', liveMinWarn);
});

$('debtForm').addEventListener('submit', function(e){
  e.preventDefault();
  var v = validateForm();
  if(!v) { toast('Please fix the highlighted fields.'); return; }
  if(editingId){
    state.debts = state.debts.map(function(d){
      return d.id === editingId ? { id:d.id, name:v.name, balance:v.balance, apr:v.apr, min:v.min } : d;
    });
    toast('Debt updated.');
    cancelEdit();
  }else{
    state.debts.push({ id: uid(), name: v.name, balance: v.balance, apr: v.apr, min: v.min });
    if(state.demo) { /* adding to demo keeps demo flag until cleared */ }
    toast('Debt added — your plan has been updated.');
    $('debtForm').reset();
    $('minWarn').textContent = '';
  }
  saveState();
  render();
});

function startEdit(id){
  var d = state.debts.filter(function(x){ return x.id === id; })[0];
  if(!d) return;
  editingId = id;
  showView('debts');
  $('fName').value = d.name;
  $('fBalance').value = d.balance;
  $('fApr').value = d.apr;
  $('fMin').value = d.min;
  $('formTitle').textContent = 'Edit debt';
  $('btnSubmitDebt').textContent = '✓ Save changes';
  $('btnCancelEdit').style.display = 'inline-flex';
  liveMinWarn();
  $('fName').focus();
  window.scrollTo({ top: $('debtForm').getBoundingClientRect().top + window.scrollY - 90, behavior:'smooth' });
}
function cancelEdit(){
  editingId = null;
  $('debtForm').reset();
  $('minWarn').textContent = '';
  $('formTitle').textContent = 'Add a debt';
  $('btnSubmitDebt').textContent = '+ Add debt';
  $('btnCancelEdit').style.display = 'none';
  ['fName','fBalance','fApr','fMin'].forEach(function(id){ $(id).closest('.field').classList.remove('invalid'); });
}
$('btnCancelEdit').addEventListener('click', cancelEdit);

function deleteDebt(id){
  var d = state.debts.filter(function(x){ return x.id === id; })[0];
  if(!d) return;
  if(!window.confirm('Delete "' + d.name + '"? This can’t be undone.')) return;
  state.debts = state.debts.filter(function(x){ return x.id !== id; });
  if(editingId === id) cancelEdit();
  if(!state.debts.length) state.demo = false;
  saveState();
  render();
  toast('Debt deleted.');
}
