const { APP, DATA, SHOTS, need } = require('./lib.js');
need('p2.json', 'real.json');
// v1.93.0: wipe recovery, restore from Drive on an empty start, one folder for saves, named copies, share, rules, investments order
const { chromium } = require('playwright');
const fs = require('fs');
const { D, live, driveRoute, TOK } = require('./fake-drive.js');
const U = APP;
const R = {}; const fail = []; const ok = (name, cond, info) => { R[name] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info === undefined ? '' : info); if (!cond) fail.push(name); };
async function newPage(b, init, arg) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true });
  await ctx.addInitScript(() => { window.GD_TEST = true; });
  if (init) await ctx.addInitScript(init, arg);
  await driveRoute(ctx);
  await ctx.route('https://accounts.google.com/**', r => r.fulfill({ status: 200, body: 'google sign-in' }));
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) p.errs.push(m.text()); });
  return { ctx, p };
}
async function loadProfile(p, file) {
  await p.goto(U); await p.waitForTimeout(900);
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  await p.setInputFiles('#s-profile input[data-chg=restore]', file);
  await p.waitForSelector('.dlgbox', { timeout: 20000 }); await p.click('#dlgOk'); await p.waitForTimeout(3500);
  await p.reload(); await p.waitForTimeout(2500);
}
const counts = p => p.evaluate(() => ({ t: S.txns.length, a: S.accounts.length, sf: !!SF.access }));
const SFURL = 'https://user:pass@beta-bridge.simplefin.org/simplefin';

(async () => {
  const b = await chromium.launch();
  // ===== A. the phone clears the database: comes back by itself =====
  let { ctx, p } = await newPage(b);
  await loadProfile(p, DATA + '/p2.json');
  await p.evaluate(async u => { SF.access = u; await kvSet('simplefin', u); }, SFURL);
  await p.evaluate(() => mirrorNow());
  const src = await counts(p);
  const mir = await p.evaluate(() => ({ kb: Math.round((localStorage.getItem('hb-mirror') || '').length / 1024), had: JSON.parse(localStorage.getItem('hb-had') || 'null'), sfm: !!localStorage.getItem('hb-sfm') }));
  R.mirror = mir;
  ok('A safety copy written', mir.kb > 0 && mir.had && mir.had.t === src.t && mir.sfm, mir);
  // wipe only IndexedDB, like the phone did
  await p.evaluate(() => new Promise(r => { dbp && dbp.then(db => db.close()); const q = indexedDB.deleteDatabase('homebudget'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
  await p.reload(); await p.waitForTimeout(3000);
  let got = await counts(p);
  ok('A wiped database: all data back', got.t === src.t && got.a === src.a, { got, src });
  ok('A wiped database: bank link back', got.sf, got);
  const lg = await p.evaluate(() => DL.buf.filter(x => x.a === 'storage').map(x => x.l + ' ' + x.m));
  ok('A wiped database: logged loudly', lg.some(x => /^error .*cleared/.test(x)), lg);
  await p.reload(); await p.waitForTimeout(2500); got = await counts(p);
  ok('A after reload: data stays (saved back to the database)', got.t === src.t, got);
  // database holds an empty app (an older version already started over): still comes back
  await p.evaluate(() => new Promise(r => idb().then(db => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(JSON.stringify(blank()), 'state'); tx.oncomplete = r; })));
  await p.reload(); await p.waitForTimeout(3000); got = await counts(p);
  ok('A empty app in the database: data back', got.t === src.t, got);
  // Delete everything on purpose: stays deleted
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.evaluate(() => ACT.clearall()); await p.fill('#dlgInput', 'delete'); await p.click('#dlgOk'); await p.waitForTimeout(800);
  await p.reload(); await p.waitForTimeout(2500); got = await counts(p);
  ok('A Delete everything: stays deleted (no comeback)', got.t === 0 && got.a === 0 && !got.sf, got);
  R.errA = p.errs.slice(0, 5); await ctx.close();

  // ===== B. the database won't open =====
  ({ ctx, p } = await newPage(b));
  await loadProfile(p, DATA + '/p2.json'); await p.evaluate(() => mirrorNow()); const srcB = await counts(p);
  await ctx.addInitScript(() => { const o = indexedDB.open.bind(indexedDB); indexedDB.open = () => { const r = {}; setTimeout(() => { r.error = new Error('UnknownError: Internal error opening backing store'); r.onerror && r.onerror(); }, 10); return r; }; });
  await p.reload(); await p.waitForTimeout(3000);
  got = await counts(p);
  ok('B database won’t open: data shown from the safety copy', got.t === srcB.t, { got, srcB });
  R.errB = p.errs.slice(0, 5); await ctx.close();
  ({ ctx, p } = await newPage(b, () => { indexedDB.open = () => { const r = {}; setTimeout(() => { r.error = new Error('UnknownError'); r.onerror && r.onerror(); }, 10); return r; }; }));
  await p.goto(U); await p.waitForTimeout(2500);
  const blk = await p.evaluate(() => ({ block: SAVE_BLOCK, warn: (document.getElementById('savewarn') || {}).innerText || '' }));
  ok('B no copy and no database: nothing saved over it, says so', blk.block && /couldn't be opened/.test(blk.warn), blk);
  await ctx.close();

  // ===== C. empty start with Google Drive: restores the latest copy =====
  const prof = fs.readFileSync(DATA + '/p2.json', 'utf8'), pj = JSON.parse(prof);
  D.files['PROF'] = { id: 'PROF', name: 'homebudget-profile-2026-12-18_2230_Carlos-Pixel-10.json', content: prof, size: prof.length, trashed: false, modifiedTime: '2026-12-18T22:30:00Z', parents: ['stmt'] };
  ({ ctx, p } = await newPage(b, t => { if (!localStorage.getItem('hb-gd')) { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x.apps.googleusercontent.com', folder: { id: 'stmt', name: 'Statements' }, last: Date.now() - 12 * 864e5 })); localStorage.setItem('hb-gdtok', t); localStorage.setItem('hb-device', 'Pixel 9'); } }, TOK()));
  await p.goto(U); await p.waitForTimeout(9000);
  got = await counts(p);
  ok('C empty start + signed in: latest profile restored by itself', got.t === pj.state.txns.length && got.a === pj.state.accounts.length, { got, want: pj.state.txns.length });
  const gd = await p.evaluate(() => gdCfg());
  ok('C keeps this phone’s own Drive setup', gd.folder && gd.folder.name === 'Statements', gd);
  R.errC = p.errs.slice(0, 5); await ctx.close();
  // sign-in expired + phone had data: asks once, Restore signs in
  ({ ctx, p } = await newPage(b, () => { if (!localStorage.getItem('hb-gd')) { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x.apps.googleusercontent.com', folder: { id: 'stmt', name: 'Statements' } })); localStorage.setItem('hb-had', JSON.stringify({ t: 900, a: 12, at: Date.now() - 5 * 864e5 })); } }));
  await p.goto(U); await p.waitForSelector('.dlgbox', { timeout: 8000 }).catch(() => {});
  const ask = await p.$eval('.dlgbox p', e => e.textContent).catch(() => '');
  ok('C sign-in expired: asks to restore from Google Drive', /cleared\. Restore the latest copy from Google Drive\?/.test(ask), ask);
  await (await p.$('.dlgbox')).screenshot({ path: SHOTS + '/n-restore-ask.png' });
  const lgC = await p.evaluate(() => DL.buf.filter(x => x.a === 'storage').map(x => x.l + ' ' + x.m));
  ok('C empty after having data: logged as error', lgC.some(x => /^error App opened empty/.test(x)), lgC);
  await p.click('#dlgOk'); await p.waitForTimeout(800);
  ok('C Restore: goes to Google sign-in', /accounts\.google\.com/.test(p.url()), p.url());
  await ctx.close();

  // ===== D. one folder you pick; exports; named copy =====
  delete D.files['PROF'];
  D.files['BKF'] = { id: 'BKF', name: 'Backups', mimeType: 'application/vnd.google-apps.folder', parents: ['root'], trashed: false };
  D.files['OTHER'] = { id: 'OTHER', name: 'Photos', mimeType: 'application/vnd.google-apps.folder', parents: ['root'], trashed: false };
  ({ ctx, p } = await newPage(b));
  await loadProfile(p, DATA + '/p2.json');
  await p.evaluate(t => { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x.apps.googleusercontent.com', folder: { id: 'stmt', name: 'Statements' }, logs: { id: 'LOGS', name: 'Budget logs', shared: ['hannah@x.com'] } })); localStorage.setItem('hb-gdtok', t); localStorage.setItem('hb-device', 'Carlos Pixel 10'); }, TOK());
  D.files['LOGS'] = { id: 'LOGS', name: 'Budget logs', mimeType: 'application/vnd.google-apps.folder', parents: ['root'], trashed: false };
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  R.setupFolderShown = await p.$eval('#s-data .fpr b', e => e.textContent).catch(() => null);
  ok('D setup shows the current folder (Budget logs)', R.setupFolderShown === 'Budget logs', R.setupFolderShown);
  await p.click('[data-act=gdpick]'); await p.waitForSelector('.fpl button'); const fl = await p.$$eval('.fpl button', x => x.map(e => e.innerText));
  ok('D folder picker lists your folders', fl.includes('Backups') && fl.includes('Photos') && fl.includes('Shared with me'), fl);
  await (await p.$('.dlgbox')).screenshot({ path: SHOTS + '/n-picker.png' });
  await p.click('.fpl button:has-text("Backups")'); await p.waitForTimeout(500); await p.click('#fpUse'); await p.waitForTimeout(300);
  R.setupFolderAfter = await p.$eval('#s-data .fpr b', e => e.textContent);
  await p.selectOption('select[data-chg=bkto]', 'drive'); await p.selectOption('select[data-chg=bkpdf]', '0');
  await (await p.$('#s-data')).screenshot({ path: SHOTS + '/n-bk-setup.png' });
  await p.click('[data-act=bkstart]'); await p.waitForTimeout(500); await p.waitForFunction(() => !BK.busy, null, { timeout: 60000 }); await p.waitForTimeout(300);
  let auto = live().filter(f => f.appProperties && f.appProperties.hbBackup);
  ok('D automatic backup goes into the picked folder', auto.length === 1 && auto[0].parents[0] === 'BKF', auto.map(f => f.parents));
  ok('D picked folder remembered as yours', (await p.evaluate(() => gdCfg().save)).own === true);
  await (await p.$('#s-data')).screenshot({ path: SHOTS + '/n-bk-on.png' });
  R.bkCard = await p.$eval('#s-data', e => e.innerText);
  // Export profile → Drive folder, unique names
  await p.evaluate(() => ACT.backup()); await p.waitForSelector('#dlgSel'); R.outChoices = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  ok('D Export profile asks: Drive folder or this device', R.outChoices[0] === 'Google Drive → Backups', R.outChoices);
  await p.click('#dlgOk'); await p.waitForTimeout(2500);
  await p.evaluate(() => ACT.exportcsv()); await p.waitForSelector('#dlgSel'); await p.click('#dlgOk'); await p.waitForTimeout(1500);
  await p.evaluate(() => outTo('debug', 'drive')); await p.waitForTimeout(1500);
  const inF = live().filter(f => (f.parents || []).includes('BKF')).map(f => f.name);
  R.inFolder = inF;
  ok('D profile saved in the folder with date, time and name', inF.some(n => /^homebudget-profile-\d{4}-\d\d-\d\d_\d{4}_Carlos-Pixel-10\.json$/.test(n)), inF);
  ok('D CSV saved in the folder', inF.some(n => /^HomeBudget-transactions-.*\.csv$/.test(n)), inF);
  ok('D debug log saved in the folder', inF.some(n => /^HomeBudget-debug-/.test(n)), inF);
  ok('D last export updated', await p.evaluate(() => !!S.lastBackup && Date.now() - S.lastBackup < 60000));
  // Back up now with a new name = separate copy; the automatic file stays
  const autoRev = auto[0].revisions;
  await p.click('[data-act=bknow]'); await p.waitForSelector('#dlgInput'); R.bknowValue = await p.$eval('#dlgInput', e => e.value);
  await (await p.$('.dlgbox')).screenshot({ path: SHOTS + '/n-bknow.png' });
  await p.fill('#dlgInput', 'Before cleanup'); await p.click('#dlgOk'); await p.waitForTimeout(2500);
  const copy = live().find(f => f.name === 'Before cleanup.json');
  ok('D new name: separate copy in the folder', copy && copy.parents[0] === 'BKF' && copy.appProperties && copy.appProperties.hbCopy, copy && { p: copy.parents, a: copy.appProperties });
  ok('D new name: automatic backup untouched', live().filter(f => f.appProperties && f.appProperties.hbBackup)[0].revisions === autoRev);
  await p.click('[data-act=bknow]'); await p.waitForSelector('#dlgInput'); await p.click('#dlgOk'); await p.waitForTimeout(300); await p.waitForFunction(() => !BK.busy, null, { timeout: 60000 });
  ok('D same name: updates the automatic backup', live().filter(f => f.appProperties && f.appProperties.hbBackup)[0].revisions === autoRev + 1);
  // Restore: one button with choices
  await p.evaluate(() => ACT.bkrestore()); await p.waitForSelector('#dlgSel'); R.restoreChoices = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  ok('D one Restore with choices', R.restoreChoices.length === 3 && /Latest automatic backup/.test(R.restoreChoices[0]) && /Google Drive/.test(R.restoreChoices[1]), R.restoreChoices);
  await p.selectOption('#dlgSel', 'drive'); await p.click('#dlgOk'); await p.waitForSelector('#dlgSel'); R.driveList = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  ok('D Drive list includes the named copy', R.driveList.some(x => /Before cleanup/.test(x)), R.driveList);
  await p.click('#dlgNo');
  R.errD = p.errs.slice(0, 5); await ctx.close();

  // ===== E. Share: build, then share on a fresh tap =====
  ({ ctx, p } = await newPage(b, () => { window.__sh = []; navigator.canShare = f => true; navigator.share = async o => { window.__sh.push(o.files[0].size); }; }));
  await loadProfile(p, DATA + '/p2.json');
  await p.evaluate(() => { UI.tab = 'settings'; render(); });
  await p.click('[data-act=sharebackup]'); await p.waitForSelector('#dlgSel', { timeout: 30000 }); R.shareOpts = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  ok('E share offers with and without PDFs, with sizes', R.shareOpts.length === 2 && /With statement PDFs · [\d.]+ MB/.test(R.shareOpts[0]) && /Without PDFs/.test(R.shareOpts[1]), R.shareOpts);
  await p.selectOption('#dlgSel', 'lite'); await p.click('#dlgOk'); await p.waitForTimeout(800);
  const sh = await p.evaluate(() => window.__sh);
  ok('E share opens with the smaller file', sh.length === 1 && sh[0] < 5e6, sh);
  await p.evaluate(() => { navigator.share = async () => { const e = new Error('Permission denied'); e.name = 'NotAllowedError'; throw e; }; });
  await p.click('[data-act=sharebackup]'); await p.waitForSelector('#dlgSel', { timeout: 30000 }); await p.click('#dlgOk'); await p.waitForTimeout(800);
  const shl = await p.evaluate(() => DL.buf.filter(x => /Sharing the profile failed/.test(x.m)).map(x => x.d));
  ok('E share refused: logged with the reason', shl.length === 1 && /NotAllowedError/.test(JSON.stringify(shl[0])), shl);
  R.errE = p.errs.slice(0, 5); await ctx.close();

  // ===== F. investments order on Carlos's data =====
  ({ ctx, p } = await newPage(b));
  await loadProfile(p, DATA + '/real.json');
  await p.evaluate(() => { UI.tab = 'dash'; render(); }); await p.waitForTimeout(1200); const ivc = await p.$('.ivl2'); if (ivc) await ivc.scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOTS + '/n-invest.png' }); R.invText = (await p.evaluate(() => document.querySelector('main, #app').innerText)).slice(0, 600); // v1.95: Investments left Overview for the Invest tab, so read the order there
  await p.evaluate(() => { UI.tab = 'invest'; render(); }); await p.waitForTimeout(800);
  const order = await p.$$eval('.ivh', x => x.map(e => e.textContent.replace(/^›/, '')));
  R.invOrder = order;
  const gi = n => /401|403/.test(n) ? 0 : /\bIRA\b/i.test(n) ? 1 : /Certificate|\bCD\b/i.test(n) ? 3 : 2, seq = order.map(gi);
  ok('F investments grouped: retirement, then cash management, then CDs', order.length >= 4 && seq.every((v, i) => !i || v >= seq[i - 1]), { order, seq });
  R.errF = p.errs.slice(0, 5); await ctx.close();

  console.log(JSON.stringify(R, null, 1));
  console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL NEW TESTS PASSED');
  await b.close();
})().catch(e => { console.error('CRASH', e); process.exit(1); });
