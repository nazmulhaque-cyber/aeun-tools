// Verify the SPLIT Quote Builder (modular source served from the repo):
// same functional checks as the v2 fix-pack verifier, plus the download test.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/quote-builder-web/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');

const OUT = '/tmp/qb-verify-split';
fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:8903/aeun-quote-builder.html';
const EXE = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const results = [];
function check(name, ok, extra = '') { results.push([ok ? 'PASS' : 'FAIL', name, extra]); console.log((ok ? 'PASS' : 'FAIL'), '-', name, extra); }

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });

  // ---------- functional context ----------
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('requestfailed', r => errors.push('REQFAIL: ' + r.url()));
  await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1500);
  check('all 8 module scripts loaded (no failed requests)', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  check('loader removed after load', await page.evaluate(() => !document.getElementById('v2Loader')));
  const st = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('aeun_quote_builder_v1'));
    return { quotes: s.quotes.length, invoices: s.invoices.length, clients: s.clients.length,
      month: document.getElementById('stMonth')?.textContent };
  });
  check('demo data seeded on first load', st.quotes === 4 && st.invoices === 1 && st.clients === 3, JSON.stringify(st));

  // error toast: new quote, clear the pre-selected client, save -> validation error
  await page.click('#btnDashNewQuote');
  await page.waitForTimeout(600);
  await page.evaluate(() => { const s = document.getElementById('edClient'); s.value = ''; });
  await page.click('#btnEdSave');
  await page.waitForTimeout(400);
  const errToast = await page.evaluate(() => {
    const t = document.getElementById('toast');
    return { text: t.textContent, cls: t.className, shown: t.classList.contains('show') };
  });
  check('validation error toast (red, visible)', errToast.shown && errToast.cls.includes('error'), JSON.stringify(errToast));

  // fill + save a new quote -> success toast, quotes count 5
  await page.selectOption('#edClient', { index: 1 });
  await page.fill('#edTitle', 'Garden deck — timber & rails');
  await page.click('#btnEdSave');
  await page.waitForTimeout(600);
  const okToast = await page.evaluate(() => {
    const t = document.getElementById('toast');
    const s = JSON.parse(localStorage.getItem('aeun_quote_builder_v1'));
    return { text: t.textContent, cls: t.className, shown: t.classList.contains('show'), quotes: s.quotes.length };
  });
  check('save quote -> success toast, 5 quotes', okToast.shown && okToast.cls.includes('success') && okToast.quotes === 5, JSON.stringify(okToast));

  // convert accepted Q-1002 to invoice
  await page.click('button[data-nav="quotes"]');
  await page.waitForTimeout(700);
  const conv = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#quoteRows tr')];
    const r = rows.find(tr => tr.textContent.includes('Q-1002'));
    const btn = [...r.querySelectorAll('button')].find(b => b.textContent.includes('Convert to Invoice'));
    if (btn) { btn.click(); return true; } return false;
  });
  await page.waitForTimeout(700);
  const invCount = await page.evaluate(() => JSON.parse(localStorage.getItem('aeun_quote_builder_v1')).invoices.length);
  check('convert accepted quote to invoice', conv && invCount === 2, 'invoices=' + invCount);

  // download this app -> standalone single-file copy (no external script src)
  await page.click('button[data-nav="settings"]');
  await page.waitForTimeout(700);
  const dl = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.click('#btnDownloadApp'),
  ]).catch(() => [null]);
  let dlOk = false, dlNote = 'no download event';
  if (dl[0]) {
    const p = path.join(OUT, 'downloaded-quote-builder.html');
    await dl[0].saveAs(p);
    const txt = fs.readFileSync(p, 'utf-8');
    const srcTags = (txt.match(/<script\s+src="/g) || []).length;
    const inlineBlocks = (txt.match(/^    <script>$/gm) || []).length; // real blocks sit at line start; the '<script>' literal inside downloadApp's own source must not count
    const inlined = txt.includes('var DB_KEY') && txt.includes('Initial loader');
    dlOk = srcTags === 0 && inlineBlocks === 8 && inlined;
    dlNote = `bytes=${txt.length} script-src-tags=${srcTags} inline-blocks=${inlineBlocks} inlined-core=${txt.includes('var DB_KEY')} inlined-v2=${txt.includes('Initial loader')}`;
  }
  check('Download this app -> standalone file (modules inlined, no src)', dlOk, dlNote);

  // erase all -> friendly empty state with Load sample data -> restore
  await page.click('#btnErase');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#modalFoot button')];
    const b = btns.find(x => /Erase|Delete|Confirm/i.test(x.textContent));
    if (b) b.click();
  });
  await page.waitForTimeout(700);
  await page.click('button[data-nav="dashboard"]');
  await page.waitForTimeout(700);
  const emptyHasRestore = await page.evaluate(() => !!document.querySelector('[data-load-sample]'));
  check('empty dashboard offers Load sample data', emptyHasRestore);
  await page.click('[data-load-sample]');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#modalFoot button')];
    const b = btns.find(x => /Load sample data/i.test(x.textContent));
    if (b) b.click();
  });
  await page.waitForTimeout(800);
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('aeun_quote_builder_v1')).quotes.length);
  check('Load sample data restores demo data', restored === 4, 'quotes=' + restored);
  console.log('FUNC CONSOLE ERRORS:', JSON.stringify(errors.slice(0, 8)));
  await ctx.close();

  // ---------- 1280 desktop ----------
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const d = await dctx.newPage();
  await d.goto(URL, { waitUntil: 'load', timeout: 60000 });
  await d.waitForTimeout(4500);
  const ov1280 = await d.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('1280px no horizontal overflow', ov1280 === 0, ov1280 + 'px');
  await dctx.close();

  // ---------- mobile 390 ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const m = await mctx.newPage();
  const merrs = [];
  m.on('pageerror', e => merrs.push(e.message));
  await m.goto(URL, { waitUntil: 'load', timeout: 60000 });
  await m.waitForTimeout(4500);
  const mov = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('390px no horizontal overflow', mov === 0, mov + 'px');
  check('mobile bottom nav visible', await m.evaluate(() => {
    const n = document.getElementById('mobileNav');
    return n && getComputedStyle(n).display === 'flex';
  }));
  await m.click('#mobileNav button[data-mnav="invoices"]');
  await m.waitForTimeout(800);
  await m.click('#mobileNav button[data-mnav="more"]');
  await m.waitForTimeout(500);
  check('More sheet opens', await m.evaluate(() => document.getElementById('moreSheet').classList.contains('open')));
  await m.click('#moreSheet button[data-mnav="settings"]');
  await m.waitForTimeout(800);
  const mov2 = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('390px settings no overflow', mov2 === 0, mov2 + 'px');
  console.log('MOBILE PAGEERRORS:', JSON.stringify(merrs));
  await mctx.close();

  await browser.close();
  const fails = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - fails}/${results.length} checks passed`);
  if (fails) process.exit(1);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
