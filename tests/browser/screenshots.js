const { APP, DATA, SHOTS, need } = require('./lib.js');
need('real.json');
const { chromium } = require('playwright');
const { D, driveRoute, TOK } = require('./fake-drive.js');
(async () => {
  const b = await chromium.launch();
  for (const scheme of ['light','dark']) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: scheme });
  await ctx.addInitScript(() => { window.GD_TEST = true; });
  await driveRoute(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await p.waitForTimeout(800);
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  await p.setInputFiles('#s-profile input[data-chg=restore]', DATA + '/real.json'); await p.waitForSelector('.dlgbox'); await p.click('#dlgOk'); await p.waitForTimeout(3500);
  await p.evaluate(async t => { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x', folder: { id: 'f', name: 'Statements' }, count: 123, last: Date.now() - 9*36e5, logs: { id: 'L', name: 'Budget logs', shared: ['hannah@example.com'] } }));
    localStorage.setItem('hb-gdtok', t); localStorage.setItem('hb-theme', 'auto');
    localStorage.setItem('hb-bk', JSON.stringify({ on: true, to: 'drive', pdfs: true, at: Date.now() - 600000, size: 43.7e6, folderId: 'L', fileId: 'X' })); localStorage.setItem('hb-device','Carlos Pixel 10');
    await kvSet('simplefin','https://u:p@beta-bridge.simplefin.org/simplefin'); await kvSet('simplefin-last', Math.floor(Date.now()/1000)-3600); S.lastBackup=Date.now()-864e5; save(); }, TOK());
  await p.reload(); await p.waitForTimeout(2500);
  for (const tab of (scheme==='light'?['settings','dash','budgets','txns','invest','audit']:['settings'])) {
    await p.evaluate(t => { UI.tab = t; render(); window.scrollTo(0, 0); }, tab); await p.waitForTimeout(900);
    await p.screenshot({ path: SHOTS + '/t-' + scheme + '-' + tab + '.png', fullPage: true });
  }
  console.log(scheme, 'errs', errs);
  await ctx.close(); }
  await b.close();
})();
