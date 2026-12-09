// Verify the SPLIT Debt Payoff Planner (modular source) and the RESTORED
// Wedding Budget Planner v2 app, served from the repo over local HTTP.
//
// Error collection: pageerrors + failed requests + HTTP responses >= 400,
// EXCEPT /favicon.ico — the local test server has no favicon, so the browser's
// automatic favicon request 404s. That is a test-server artifact, not an app
// error (no app file references a favicon).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/quote-builder-web/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:8904';
const EXE = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const results = [];
function check(name, ok, extra = '') { results.push([ok ? 'PASS' : 'FAIL', name, extra]); console.log((ok ? 'PASS' : 'FAIL'), '-', name, extra); }

function watch(page) {
  const e = { pageErrors: [], reqFails: [], badResp: [] };
  page.on('pageerror', err => e.pageErrors.push(err.message));
  page.on('requestfailed', r => e.reqFails.push(r.url()));
  page.on('response', r => {
    if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) e.badResp.push(r.status() + ' ' + r.url());
  });
  return e;
}
function clean(e) { return e.pageErrors.length === 0 && e.reqFails.length === 0 && e.badResp.length === 0; }
function errText(e) { return JSON.stringify({ pageErrors: e.pageErrors, reqFails: e.reqFails, badResp: e.badResp }); }

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });

  // ================= DEBT (modular split) =================
  const dctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const d = await dctx.newPage();
  const de = watch(d);
  d.on('dialog', dlg => dlg.accept());
  await d.goto(BASE + '/aeun-debt-payoff-planner.html', { waitUntil: 'load', timeout: 60000 });
  await d.waitForTimeout(1500);
  check('debt: all 8 module scripts loaded, zero app errors',
    (await d.evaluate(() => document.querySelectorAll('script[src]').length)) === 8 && clean(de), errText(de));
  check('debt: no inline <script> block remains',
    await d.evaluate(() => ![...document.querySelectorAll('script')].some(s => !s.src && s.textContent.trim())));
  check('debt: empty state shown on first load',
    await d.evaluate(() => document.getElementById('emptyState').style.display !== 'none'));

  await d.click('#btnDemoTop');
  await d.waitForTimeout(900);
  const dst = await d.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('debt_payoff_planner_v1'));
    return { debts: s.debts.length, extra: s.extra, demo: s.demo,
      free: document.getElementById('stFreeDate').textContent,
      interest: document.getElementById('stInterest').textContent,
      saved: document.getElementById('stSaved').textContent,
      chart: !!document.querySelector('#chartBox svg'),
      schedRows: document.querySelectorAll('#scheduleWrap tbody tr').length };
  });
  check('debt: demo data seeded (4 debts, $150 extra, debt-free June 2030)',
    dst.debts === 4 && dst.extra === 150 && dst.free === 'June 2030', JSON.stringify(dst));
  check('debt: chart + schedule render', dst.chart && dst.schedRows > 0, 'schedRows=' + dst.schedRows);
  console.log('debt demo figures: interest=' + dst.interest + ' saved=' + dst.saved);

  await d.click('button[data-view="debts"]');
  await d.waitForTimeout(600);
  await d.fill('#fName', 'Test Loan');
  await d.fill('#fBalance', '500');
  await d.fill('#fApr', '10');
  await d.fill('#fMin', '25');
  await d.click('#btnSubmitDebt');
  await d.waitForTimeout(600);
  const afterAdd = await d.evaluate(() => ({
    n: JSON.parse(localStorage.getItem('debt_payoff_planner_v1')).debts.length,
    toast: document.getElementById('toast').classList.contains('show') }));
  check('debt: add debt -> 5 debts + toast', afterAdd.n === 5 && afterAdd.toast, JSON.stringify(afterAdd));

  await d.click('#debtList [data-edit]');
  await d.waitForTimeout(500);
  check('debt: edit opens prefilled form',
    await d.evaluate(() => document.getElementById('formTitle').textContent === 'Edit debt' && document.getElementById('fName').value.length > 0));
  await d.click('#btnCancelEdit');
  await d.waitForTimeout(400);

  const del = await d.evaluate(() => {
    const btns = [...document.querySelectorAll('#debtList [data-del]')];
    const b = btns[btns.length - 1];
    if (b) { b.click(); return true; } return false;
  });
  await d.waitForTimeout(600);
  const afterDel = await d.evaluate(() => JSON.parse(localStorage.getItem('debt_payoff_planner_v1')).debts.length);
  check('debt: delete debt -> back to 4', del && afterDel === 4, 'debts=' + afterDel);

  await d.click('button[data-view="strategy"]');
  await d.waitForTimeout(600);
  await d.click('#segAval');
  await d.waitForTimeout(600);
  const aval = await d.evaluate(() => ({
    note: document.getElementById('segNote').textContent.includes('Avalanche'),
    strat: JSON.parse(localStorage.getItem('debt_payoff_planner_v1')).strategy }));
  await d.click('#segSnow');
  await d.waitForTimeout(400);
  check('debt: strategy toggle snowball<->avalanche persists', aval.note && aval.strat === 'avalanche', JSON.stringify(aval));

  for (const v of ['schedule', 'backup']) {
    await d.click(`button[data-view="${v}"]`);
    await d.waitForTimeout(600);
  }
  check('debt: schedule + backup views render, still zero app errors', clean(de), errText(de));
  await dctx.close();

  const dd = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const dp = await dd.newPage();
  await dp.goto(BASE + '/aeun-debt-payoff-planner.html', { waitUntil: 'load', timeout: 60000 });
  await dp.waitForTimeout(1200);
  check('debt: 1280px no horizontal overflow',
    (await dp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) === 0);
  await dd.close();
  const dm = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const dmp = await dm.newPage();
  const dme = watch(dmp);
  await dmp.goto(BASE + '/aeun-debt-payoff-planner.html', { waitUntil: 'load', timeout: 60000 });
  await dmp.waitForTimeout(1200);
  await dmp.click('#btnDemoTop').catch(() => {});
  await dmp.waitForTimeout(800);
  const dmov = await dmp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('debt: 390px no horizontal overflow, zero app errors', dmov === 0 && clean(dme), dmov + 'px ' + errText(dme));
  await dm.close();

  // ================= WEDDING (restored v2) =================
  const wctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const w = await wctx.newPage();
  const we = watch(w);
  await w.goto(BASE + '/aeun-wedding-budget-planner.html?demo=1', { waitUntil: 'load', timeout: 60000 });
  await w.waitForTimeout(1500);
  const wst = await w.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('wedding_budget_planner_v1'));
    const arrays = {};
    for (const k of Object.keys(s)) if (Array.isArray(s[k])) arrays[k] = s[k].length;
    const tlBoxes = [...document.querySelectorAll('#tlList input[data-tl]')];
    return { arrays, tlTotal: tlBoxes.length, tlDone: tlBoxes.filter(b => b.checked).length,
      views: [...document.querySelectorAll('[data-view]')].map(b => b.getAttribute('data-view')),
      demoBtn: !!document.getElementById('btnDemo') };
  });
  const wCounts = Object.values(wst.arrays);
  check('wedding: demo data seeded via ?demo=1 (10 costs, 12 guests, 10 vendors, 6/11 timeline)',
    wCounts.includes(10) && wCounts.includes(12) && wst.tlTotal === 11 && wst.tlDone === 6, JSON.stringify(wst));
  check('wedding: all 7 views present (dashboard, budget, guests, vendors, payments, timeline, setup)',
    ['dashboard', 'budget', 'guests', 'vendors', 'payments', 'timeline', 'setup'].every(v => wst.views.includes(v)),
    JSON.stringify(wst.views));
  check('wedding: zero app errors on load', clean(we), errText(we));

  await w.click('[data-view="guests"]');
  await w.waitForTimeout(700);
  await w.fill('#gName', 'Test Guest');
  await w.click('#btnAddGuest');
  await w.waitForTimeout(600);
  const gAfter = await w.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('wedding_budget_planner_v1'));
    const g = Object.values(s).find(v => Array.isArray(v) && v.length >= 12 && v[0] && typeof v[0].name === 'string' && 'rsvp' in (v[0] || {}));
    return g ? g.length : -1;
  });
  check('wedding: guest add 12 -> 13', gAfter === 13, 'guests=' + gAfter);

  await w.click('[data-view="timeline"]');
  await w.waitForTimeout(700);
  await w.evaluate(() => {
    const b = [...document.querySelectorAll('#tlList input[data-tl]')].find(x => !x.checked);
    if (b) b.click();
  });
  await w.waitForTimeout(600);
  const tlAfter = await w.evaluate(() => [...document.querySelectorAll('#tlList input[data-tl]')].filter(b => b.checked).length);
  check('wedding: timeline toggle 6 -> 7 done', tlAfter === 7, 'done=' + tlAfter);

  await w.click('[data-view="budget"]');
  await w.waitForTimeout(700);
  await w.click('#btnAdd');
  await w.waitForTimeout(500);
  await w.fill('#fName', 'Test cost');
  await w.fill('#fEst', '100');
  await w.click('#btnSaveItem');
  await w.waitForTimeout(600);
  const cAfter = await w.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('wedding_budget_planner_v1'));
    const c = Object.values(s).find(v => Array.isArray(v) && v.length >= 10 && v[0] && 'estimated' in (v[0] || {}));
    return c ? c.length : -1;
  });
  check('wedding: cost add 10 -> 11', cAfter === 11, 'costs=' + cAfter);
  check('wedding: still zero app errors after all interactions', clean(we), errText(we));
  await wctx.close();

  const wd = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const wp = await wd.newPage();
  await wp.goto(BASE + '/aeun-wedding-budget-planner.html?demo=1', { waitUntil: 'load', timeout: 60000 });
  await wp.waitForTimeout(1500);
  check('wedding: 1280px no horizontal overflow',
    (await wp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) === 0);
  await wd.close();
  const wm = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const wmp = await wm.newPage();
  const wme = watch(wmp);
  await wmp.goto(BASE + '/aeun-wedding-budget-planner.html?demo=1', { waitUntil: 'load', timeout: 60000 });
  await wmp.waitForTimeout(1500);
  const wmov = await wmp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('wedding: 390px no horizontal overflow, zero app errors', wmov === 0 && clean(wme), wmov + 'px ' + errText(wme));
  await wm.close();

  await browser.close();
  const fails = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - fails}/${results.length} checks passed`);
  if (fails) process.exit(1);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
