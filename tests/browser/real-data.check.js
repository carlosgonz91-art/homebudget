const { APP, DATA, SHOTS, need } = require('./lib.js');
need('real.json', 'hprofile.json');
// last digits of the account whose October net is checked (kept out of the public repo): data/check-acct.txt or HB_CHECK_ACCT
const CHECK_ACCT = process.env.HB_CHECK_ACCT || (require('fs').existsSync(DATA + '/check-acct.txt') ? require('fs').readFileSync(DATA + '/check-acct.txt', 'utf8').trim() : '');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [tag, f] of [['carlos', 'real.json'], ['hannah', 'hprofile.json']]) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(APP); await p.waitForTimeout(700);
    await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
    await p.setInputFiles('input[data-chg=restore]', DATA + '/' + f);
    await p.waitForSelector('.dlgbox'); await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(3000);
    await p.reload(); await p.waitForTimeout(2500);
    out[tag] = await p.evaluate(acct => {
      UI.mdc = {}; const a = acct && S.accounts.find(x => x.name.includes(acct)), T = a ? S.txns.filter(t => t.acct === a.id && t.date >= '2026-10-01' && t.date <= '2026-10-31') : [];
      const F = auditCore(S, todayISO()), d = monthData('2026-12');
      return { v: APP_VERSION, octNet: +T.reduce((s, t) => s + t.amount, 0).toFixed(2), rows: T.map(t => t.date + ' ' + t.amount), ledgerBad: F.filter(f => /Ledger no longer/.test(f.title)).map(f => f.items), dupPairs: stmtSyncPairs(S).length, income: +d.income.toFixed(2), spend: +d.spend.toFixed(2), txns: S.txns.length,
        log: (window.LOGBUF||[]).length };
    }, CHECK_ACCT);
    await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(400);
    const c = await p.$('#s-data'); await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: SHOTS + '/bk-real-' + tag + '.png' });
    out[tag].errs = errs; await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close(); console.log('REAL DATA CHECK DONE (compare income, spend and octNet with the last run)');
})();
