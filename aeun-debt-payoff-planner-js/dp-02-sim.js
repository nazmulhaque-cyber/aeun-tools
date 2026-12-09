/* ====================================================================
 * Debt Payoff Planner — Simulation: strategy sort, monthly payoff simulation, plan runner.
 * Load order 2 of 8. Part of the modular source for
 * aeun-debt-payoff-planner.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py --check (see README.md) to verify.
 * ==================================================================== */
'use strict';
/* ---------------- Simulation ----------------
   Each month:
     1. Interest accrues on every open debt (balance * APR/12).
     2. Every open debt gets its minimum payment (capped at balance owed).
     3. Leftover budget = (sum of ALL minimums + extra) - minimums actually paid.
        Freed minimums from cleared debts roll into the leftover automatically,
        because the budget is fixed at total minimums + extra.
     4. Leftover goes to the current target debt (strategy order), then the next, etc.
   Baseline (for "months saved"): minimums only, NO extra and NO rollover —
   when a debt clears, its minimum is simply no longer paid.
------------------------------------------------ */
function sortByStrategy(debts, strategy){
  var arr = debts.slice();
  if(strategy === 'avalanche'){
    arr.sort(function(a,b){ return (b.apr - a.apr) || (a.balance - b.balance); });
  }else{
    arr.sort(function(a,b){ return (a.balance - b.balance) || (b.apr - a.apr); });
  }
  return arr;
}

function simulate(debtsIn, extra, strategy, rollover){
  var work = debtsIn.map(function(d){
    return { id:d.id, name:d.name, balance:Math.round(d.balance*100)/100, apr:d.apr, min:d.min, interest:0, paidOffMonth:null, wasOpen:(d.balance > 0.004) };
  });
  var totalMinimums = work.reduce(function(s,d){ return s + d.min; }, 0);
  var budget = totalMinimums + (rollover ? Math.max(0, extra) : 0);
  var month = 0, totalInterest = 0, totalPaid = 0;
  var series = [{ month:0, balance: work.reduce(function(s,d){ return s+d.balance; },0) }];
  var schedule = [];
  var stuck = false;

  function anyOpen(){ return work.some(function(d){ return d.balance > 0.004; }); }

  while(anyOpen() && month < MAX_MONTHS){
    month++;
    var monthInterest = 0, monthPaid = 0;

    // 1) interest
    work.forEach(function(d){
      if(d.balance > 0){
        var i = d.balance * (d.apr/100) / 12;
        d.balance += i; d.interest += i; monthInterest += i;
      }
    });

    // 2) minimums
    var paidMins = 0;
    work.forEach(function(d){
      if(d.balance > 0){
        var p = Math.min(d.min, d.balance);
        d.balance -= p; paidMins += p; monthPaid += p;
      }
    });

    // 3+4) extra / rollover to targets in strategy order
    var leftover = rollover ? (budget - paidMins) : 0;
    if(leftover > 0.004){
      var order = sortByStrategy(work.filter(function(d){ return d.balance > 0.004; }), strategy);
      for(var k = 0; k < order.length && leftover > 0.004; k++){
        var t = order[k];
        var pay = Math.min(t.balance, leftover);
        t.balance -= pay; leftover -= pay; monthPaid += pay;
      }
    }

    // mark payoffs: a debt that was open and is now at zero cleared this month
    work.forEach(function(d){
      if(d.wasOpen && d.balance <= 0.004){
        d.balance = 0;
        if(d.paidOffMonth === null) d.paidOffMonth = month;
      }
    });

    totalInterest += monthInterest;
    totalPaid += monthPaid;
    var remaining = work.reduce(function(s,d){ return s + Math.max(0, d.balance); }, 0);
    series.push({ month: month, balance: Math.round(remaining*100)/100 });
    schedule.push({ month: month, paid: monthPaid, interest: monthInterest, balance: Math.round(remaining*100)/100 });

    // stuck check: balance not shrinking over a long window
    if(month > 24 && series.length > 13){
      var yearAgo = series[series.length - 13].balance;
      if(remaining >= yearAgo - 0.01){ stuck = true; break; }
    }
  }

  var payoff = work.map(function(d){
    return { id:d.id, name:d.name, month:d.paidOffMonth, interest:d.interest };
  });
  return {
    months: anyOpen() ? null : month,
    totalInterest: totalInterest,
    totalPaid: totalPaid,
    series: series,
    schedule: schedule,
    payoff: payoff,
    stuck: stuck || anyOpen()
  };
}

function runPlan(){
  if(!state.debts.length) return null;
  var plan = simulate(state.debts, state.extra, state.strategy, true);
  var baseline = simulate(state.debts, 0, state.strategy, false);
  return { plan: plan, baseline: baseline };
}
