const { APP, DATA, SHOTS, need } = require('./lib.js');
need('p2.json');
// v1.94.0: Export rules to the Drive folder, Import rules from Drive, Change folder from the save line, card labels
const { chromium } = require('playwright');
const { D, live, driveRoute, TOK } = require('./fake-drive.js');
const R = {}, fail = []; const ok = (n, c, i) => { R[n] = c ? 'PASS' : 'FAIL ' + JSON.stringify(i === undefined ? '' : i); if (!c) fail.push(n); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { window.GD_TEST = true; }); await driveRoute(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await p.waitForTimeout(800);
  await p.evaluate(() => { UI.tab = 'settings'; render(); });
  await p.setInputFiles('#s-profile input[data-chg=restore]', DATA + '/p2.json'); await p.waitForSelector('.dlgbox'); await p.click('#dlgOk'); await p.waitForTimeout(3000);
  D.files['LOGS'] = { id: 'LOGS', name: 'Budget logs', mimeType: 'application/vnd.google-apps.folder', parents: ['root'], trashed: false };
  D.files['MINE'] = { id: 'MINE', name: 'Backups', mimeType: 'application/vnd.google-apps.folder', parents: ['root'], trashed: false };
  await p.evaluate(t => { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x', folder: { id: 'stmt', name: 'Statements' }, logs: { id: 'LOGS', name: 'Budget logs', shared: ['h@x.com'] } })); localStorage.setItem('hb-gdtok', t); localStorage.setItem('hb-device', 'Carlos Pixel 10'); UI.tab = 'settings'; render(); }, TOK());
  await p.waitForTimeout(400);
  R.labels = await p.$$eval('#s-rules .bgrid2 .btn, #s-profile .bgrid2 .btn', x => x.map(e => e.innerText.trim()));
  ok('labels say what they act on', ['Apply rules', 'Export rules', 'Import rules', 'Export profile', 'Import profile', 'Export CSV', 'Export for Claude'].every(l => R.labels.includes(l)), R.labels);
  R.title = await p.$eval('#s-profile h2', e => e.innerText.trim());
  ok('card title', /^Export & import profile/.test(R.title), R.title);
  R.saveLines = await p.$$eval('.svl', x => x.map(e => e.innerText));
  ok('save line on Rules and Profile cards', R.saveLines.length >= 2 && R.saveLines.every(t => /Saves to Google Drive → Budget logs · Change/.test(t)), R.saveLines);
  R.drive = await p.$eval('#s-gdrive', e => e.innerText);
  ok('Drive card shows Connected and the folder', /Connected/.test(R.drive) && /Google Drive → Statements · Change/.test(R.drive) && /[Cc]hecked/.test(R.drive), R.drive.slice(0, 200));
  // Export rules → Drive folder
  await p.click('[data-act=rulesexp]'); await p.waitForSelector('#dlgSel'); R.expOpts = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  ok('Export rules asks Drive folder or device', R.expOpts[0] === 'Google Drive → Budget logs', R.expOpts);
  await p.click('#dlgOk'); await p.waitForTimeout(1500);
  const rf = live().find(f => /^HomeBudget-rules-\d{4}-\d\d-\d\d_\d{4}_Carlos-Pixel-10\.json$/.test(f.name));
  ok('rules file saved in Budget logs with a unique name', rf && (rf.parents || []).includes('LOGS'), live().map(f => f.name));
  // Import rules from Drive (after removing some rules)
  const n0 = await p.evaluate(() => { const n = S.rules.length; S.rules = S.rules.slice(0, 3); save(); render(); return n; });
  await p.click('[data-act=rulesimpask]'); await p.waitForSelector('#dlgSel'); await p.click('#dlgOk'); await p.waitForSelector('#dlgSel'); R.pick = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  await p.click('#dlgOk'); await p.waitForSelector('.dlgbox p:has-text("Import from")'); R.impMsg = await p.$eval('.dlgbox p', e => e.textContent); await p.click('#dlgOk'); await p.waitForTimeout(500);
  if (await p.$('#dlgNo')) await p.click('#dlgNo');
  const n1 = await p.evaluate(() => S.rules.length);
  ok('Import rules from Drive brings them back', n1 === n0, { n0, n1, pick: R.pick, msg: R.impMsg });
  // Change folder from the save line
  await p.click('#s-profile [data-act=savepick]'); await p.waitForSelector('.fpl button'); await p.click('.fpl button:has-text("Backups")'); await p.waitForTimeout(400); await p.click('#fpUse'); await p.waitForTimeout(400);
  R.after = await p.$eval('#s-profile .svl', e => e.innerText);
  ok('Change folder right from the save line', /Backups/.test(R.after) && (await p.evaluate(() => gdCfg().save.own)), R.after);
  R.errs = errs;
  ok('no page errors', !errs.length, errs);
  console.log(JSON.stringify(R, null, 1)); console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL v1.94 TESTS PASSED');
  await b.close();
})();
