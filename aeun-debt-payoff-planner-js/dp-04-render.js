/* ====================================================================
 * Debt Payoff Planner — Render: dashboard stats, debt list, summary, chart, schedule, print block.
 * Load order 4 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
/* ---------------- Render ---------------- */
function render(){
  var res = runPlan();
  renderStats(res);
  renderDebts(res);
  renderSummary();
  renderChart(res);
  renderSchedule(res);
  renderPrint(res);
  $('demoBanner').classList.toggle('show', !!state.demo && state.debts.length > 0);
  // strategy toggle UI
  $('segSnow').classList.toggle('active', state.strategy === 'snowball');
  $('segAval').classList.toggle('active', state.strategy === 'avalanche');
  $('segNote').innerHTML = state.strategy === 'snowball'
    ? '<strong>Snowball:</strong> smallest balance first. Quick wins keep you motivated.'
    : '<strong>Avalanche:</strong> highest APR first. Mathematically the cheapest route — least interest overall.';
  if(document.activeElement !== $('fExtra')) $('fExtra').value = state.extra ? String(state.extra) : '';
  // sidebar summary (dashboard redesign)
  var nb = $('navDebtCount');
  if(nb) nb.textContent = String(state.debts.length);
  var sf = $('sideFree');
  if(sf) sf.textContent = $('stFreeDate').textContent;
  var sb = $('sideBal');
  if(sb) sb.textContent = money(state.debts.reduce(function(s,d){ return s + d.balance; }, 0));
}

function renderStats(res){
  if(!res || !state.debts.length){
    $('stFreeDate').textContent = '—';
    $('stFreeHint').textContent = 'Add a debt to see your date';
    $('stInterest').textContent = '—';
    $('stInterestHint').textContent = 'With your current plan';
    $('stTotalPaid').textContent = '—';
    $('stTotalHint').textContent = 'Principal + interest';
    $('stSaved').textContent = '—';
    $('stSavedHint').textContent = 'Vs. paying minimums only';
    $('warnBanner').classList.remove('show');
    return;
  }
  var plan = res.plan, base = res.baseline;
  if(plan.stuck || plan.months === null){
    $('stFreeDate').textContent = 'Not reachable';
    $('stFreeHint').textContent = 'Payments don’t cover the interest — increase a minimum or add extra.';
    $('warnBanner').textContent = '⚠ With these payments, at least one balance never reaches zero — the interest each month is more than the payment. Increase the minimum payment or add an extra monthly amount.';
    $('warnBanner').classList.add('show');
  }else{
    $('stFreeDate').textContent = monthLabel(plan.months);
    $('stFreeHint').textContent = 'Debt-free in ' + plan.months + (plan.months === 1 ? ' month' : ' months');
    $('warnBanner').classList.remove('show');
  }
  $('stInterest').textContent = money(plan.totalInterest);
  if(!base.stuck && base.months !== null && !plan.stuck){
    var savedInt = base.totalInterest - plan.totalInterest;
    $('stInterestHint').textContent = savedInt > 0.5
      ? 'You save ' + money(savedInt) + ' vs. minimums only'
      : 'With your current plan';
  }else{
    $('stInterestHint').textContent = 'With your current plan';
  }
  $('stTotalPaid').textContent = money(plan.totalPaid);
  $('stTotalHint').textContent = 'Principal + interest, over ' + (plan.months === null ? '—' : plan.months) + ' months';
  if(!plan.stuck && !base.stuck && base.months !== null && plan.months !== null){
    var saved = base.months - plan.months;
    $('stSaved').textContent = saved > 0 ? saved + (saved === 1 ? ' mo' : ' mos') : '0 mos';
    $('stSavedHint').textContent = saved > 0
      ? 'Debt-free ' + saved + (saved === 1 ? ' month' : ' months') + ' sooner than minimums only'
      : 'Add an extra payment to finish sooner';
  }else{
    $('stSaved').textContent = '—';
    $('stSavedHint').textContent = 'Vs. paying minimums only';
  }
}

function payoffMonthFor(res, id){
  if(!res) return null;
  for(var i = 0; i < res.plan.payoff.length; i++){
    if(res.plan.payoff[i].id === id) return res.plan.payoff[i].month;
  }
  return null;
}

function renderDebts(res){
  var list = $('debtList');
  list.innerHTML = '';
  var ordered = sortByStrategy(state.debts, state.strategy);
  $('emptyState').style.display = state.debts.length ? 'none' : 'block';
  var totalBal = state.debts.reduce(function(s,d){ return s + d.balance; }, 0);
  $('debtSummary').textContent = state.debts.length
    ? state.debts.length + (state.debts.length === 1 ? ' debt' : ' debts') + ' · ' + money(totalBal) + ' total · listed in ' + (state.strategy === 'snowball' ? 'snowball' : 'avalanche') + ' payoff order.'
    : 'No debts yet. Add your first debt below — a card, a loan, anything you owe.';

  ordered.forEach(function(d, idx){
    var item = document.createElement('div');
    item.className = 'debt-item';
    var pm = payoffMonthFor(res, d.id);
    var clearTxt = (res && !res.plan.stuck && pm)
      ? 'Clears ' + monthShort(pm)
      : (state.debts.length && res && res.plan.stuck ? 'Not reachable yet' : '');
    item.innerHTML =
      '<div class="order-badge">' + (idx + 1) + '</div>' +
      '<div class="d-main"><div class="d-name">' + esc(d.name) + '</div>' +
      '<div class="d-meta">' + num2(d.apr) + '% APR · ' + money(d.min) + '/mo minimum</div></div>' +
      '<div class="d-bal"><div class="amt">' + money(d.balance) + '</div>' +
      (clearTxt ? '<div class="clear">' + clearTxt + '</div>' : '') + '</div>' +
      '<div class="d-actions no-print">' +
        '<button class="icon-btn" type="button" data-edit="' + d.id + '" title="Edit" aria-label="Edit ' + esc(d.name) + '">✏️</button>' +
        '<button class="icon-btn del" type="button" data-del="' + d.id + '" title="Delete" aria-label="Delete ' + esc(d.name) + '">🗑</button>' +
      '</div>';
    list.appendChild(item);
  });

  list.querySelectorAll('[data-edit]').forEach(function(b){
    b.addEventListener('click', function(){ startEdit(b.getAttribute('data-edit')); });
  });
  list.querySelectorAll('[data-del]').forEach(function(b){
    b.addEventListener('click', function(){ deleteDebt(b.getAttribute('data-del')); });
  });

  // timeline
  var tl = $('timelineList');
  tl.innerHTML = '';
  if(!state.debts.length){
    tl.innerHTML = '<li style="border:0;color:var(--muted);font-size:13.5px">Nothing here yet — add a debt to build your timeline.</li>';
    return;
  }
  ordered.forEach(function(d){
    var pm = payoffMonthFor(res, d.id);
    var li = document.createElement('li');
    var interest = null;
    if(res){
      for(var i = 0; i < res.plan.payoff.length; i++){
        if(res.plan.payoff[i].id === d.id) interest = res.plan.payoff[i].interest;
      }
    }
    li.innerHTML =
      '<span class="t-date">' + (pm && !res.plan.stuck ? monthShort(pm) : '—') + '</span>' +
      '<span class="t-name">' + esc(d.name) + '</span>' +
      '<span class="t-meta">' + money(d.balance) + (interest !== null && !res.plan.stuck ? ' · ' + money(interest) + ' interest' : '') + '</span>';
    tl.appendChild(li);
  });
}

function renderSummary(){
  var totalBal = state.debts.reduce(function(s,d){ return s + d.balance; }, 0);
  var totalMin = state.debts.reduce(function(s,d){ return s + d.min; }, 0);
  $('sumBalance').textContent = money(totalBal);
  $('sumMins').textContent = money(totalMin);
  $('sumBudget').textContent = money(totalMin + Math.max(0, state.extra || 0));
  $('sumCount').textContent = String(state.debts.length);
}

function renderChart(res){
  var box = $('chartBox');
  if(!res || !state.debts.length){
    box.innerHTML = '<p style="color:var(--muted);font-size:13.5px">Add a debt and your payoff curve will appear here.</p>';
    return;
  }
  var series = res.plan.series;
  var W = 720, H = 240, PL = 8, PR = 8, PT = 14, PB = 26;
  var maxBal = Math.max.apply(null, series.map(function(p){ return p.balance; }));
  var maxMonth = Math.max(series.length - 1, 1);
  if(maxBal <= 0){ box.innerHTML = '<p style="color:var(--muted);font-size:13.5px">Nothing owed — you are already debt-free. 🎉</p>'; return; }
  function X(m){ return PL + (m / maxMonth) * (W - PL - PR); }
  function Y(b){ return PT + (1 - b / maxBal) * (H - PT - PB); }
  var pts = series.map(function(p){ return X(p.month).toFixed(1) + ',' + Y(p.balance).toFixed(1); });
  var area = 'M' + pts.join(' L') + ' L' + X(maxMonth).toFixed(1) + ',' + Y(0).toFixed(1) + ' L' + X(0).toFixed(1) + ',' + Y(0).toFixed(1) + ' Z';
  var grid = '';
  for(var g = 0; g <= 4; g++){
    var val = maxBal * g / 4, y = Y(val);
    grid += '<line x1="' + PL + '" y1="' + y.toFixed(1) + '" x2="' + (W - PR) + '" y2="' + y.toFixed(1) + '" stroke="#E2EAF0" stroke-width="1"/>' +
            '<text x="' + (PL + 2) + '" y="' + (y - 4).toFixed(1) + '" font-size="10.5" fill="#6B7D90">$' + Math.round(val).toLocaleString('en-US') + '</text>';
  }
  var xlabels = '';
  var steps = [0, Math.round(maxMonth / 2), maxMonth];
  steps.forEach(function(m){
    var anchor = m === 0 ? 'start' : (m === maxMonth ? 'end' : 'middle');
    xlabels += '<text x="' + X(m).toFixed(1) + '" y="' + (H - 6) + '" font-size="10.5" fill="#6B7D90" text-anchor="' + anchor + '">' + (m === 0 ? 'Now' : monthShort(m)) + '</text>';
  });
  box.innerHTML =
    '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Total balance over time chart">' +
      grid +
      '<path d="' + area + '" fill="rgba(14,159,110,.14)"/>' +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#0E9F6E" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + X(maxMonth).toFixed(1) + '" cy="' + Y(0).toFixed(1) + '" r="4" fill="#0E9F6E"/>' +
      xlabels +
    '</svg>';
}

function renderSchedule(res){
  var wrap = $('scheduleWrap');
  if(!res || !state.debts.length){
    wrap.innerHTML = '<p style="color:var(--muted);font-size:13.5px;padding:6px 2px">Your schedule will appear here once you add a debt.</p>';
    return;
  }
  var rows = res.plan.schedule.map(function(r){
    return '<tr><td>' + r.month + '</td><td>' + monthShort(r.month) + '</td>' +
      '<td class="num">' + money(r.paid) + '</td><td class="num">' + money(r.interest) + '</td>' +
      '<td class="num">' + money(r.balance) + '</td></tr>';
  }).join('');
  wrap.innerHTML =
    '<table><thead><tr><th>#</th><th>Month</th><th class="num">Payment</th><th class="num">Interest</th><th class="num">Balance left</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>';
}

function renderPrint(res){
  var block = $('printBlock');
  if(!res || !state.debts.length){ block.innerHTML = ''; return; }
  var plan = res.plan, base = res.baseline;
  var ordered = sortByStrategy(state.debts, state.strategy);
  var debtRows = ordered.map(function(d, i){
    var pm = payoffMonthFor(res, d.id);
    var interest = 0;
    plan.payoff.forEach(function(p){ if(p.id === d.id) interest = p.interest; });
    return '<tr><td>' + (i + 1) + '</td><td>' + esc(d.name) + '</td><td class="num">' + money(d.balance) + '</td>' +
      '<td class="num">' + num2(d.apr) + '%</td><td class="num">' + money(d.min) + '</td>' +
      '<td>' + (pm && !plan.stuck ? monthLabel(pm) : '—') + '</td><td class="num">' + money(interest) + '</td></tr>';
  }).join('');
  var schedRows = plan.schedule.map(function(r){
    return '<tr><td>' + r.month + '</td><td>' + monthShort(r.month) + '</td><td class="num">' + money(r.paid) + '</td>' +
      '<td class="num">' + money(r.interest) + '</td><td class="num">' + money(r.balance) + '</td></tr>';
  }).join('');
  var savedTxt = (!plan.stuck && !base.stuck && base.months !== null && plan.months !== null)
    ? (base.months - plan.months) + ' months sooner, ' + money(base.totalInterest - plan.totalInterest) + ' less interest than minimums only'
    : '—';
  block.innerHTML =
    '<h2 style="margin:18px 0 8px">Your Debt Payoff Plan</h2>' +
    '<p>Strategy: <strong>' + (state.strategy === 'snowball' ? 'Snowball (smallest balance first)' : 'Avalanche (highest APR first)') + '</strong>' +
    ' · Extra monthly payment: <strong>' + money(state.extra) + '</strong></p>' +
    '<p>Debt-free date: <strong>' + (plan.stuck ? 'Not reachable with current payments' : monthLabel(plan.months)) + '</strong>' +
    ' · Total interest: <strong>' + money(plan.totalInterest) + '</strong>' +
    ' · Total paid: <strong>' + money(plan.totalPaid) + '</strong>' +
    ' · vs. minimums only: <strong>' + savedTxt + '</strong></p>' +
    '<h3 style="margin:16px 0 6px">Debts in payoff order</h3>' +
    '<table><thead><tr><th>#</th><th>Debt</th><th class="num">Balance</th><th class="num">APR</th><th class="num">Minimum</th><th>Clears</th><th class="num">Interest</th></tr></thead><tbody>' + debtRows + '</tbody></table>' +
    '<h3 style="margin:16px 0 6px">Month-by-month schedule</h3>' +
    '<table><thead><tr><th>#</th><th>Month</th><th class="num">Payment</th><th class="num">Interest</th><th class="num">Balance left</th></tr></thead><tbody>' + schedRows + '</tbody></table>' +
    '<p style="margin-top:14px;color:#555">Debt Payoff Planner by AEUN — estimates only, not financial advice.</p>';
}
