const { APP, DATA, SHOTS, need } = require('./lib.js');
need('p2.json');
// Automatic backup: functional tests against a fake Google Drive (every call is answered locally, nothing leaves this machine)
const { chromium } = require('playwright');
const fs = require('fs');
const U = APP;
const R = {}; const fail = []; const ok = (name, cond, info) => { R[name] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info || ''); if (!cond) fail.push(name); };

// ---- fake Drive ----
const D = { files: {}, n: 0, sessions: {}, puts: 0, crash: false };
const live = () => Object.values(D.files).filter(f => !f.trashed);
function driveRoute(ctx) {
  return ctx.route('https://www.googleapis.com/**', async r => {
    const req = r.request(), u = new URL(req.url()), m = req.method(), path = u.pathname;
    const H = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Location, Range', 'content-type': 'application/json' };
    const J = (o, st) => r.fulfill({ status: st || 200, headers: H, body: JSON.stringify(o) });
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: Object.assign({ 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, H) });
    if (path === '/drive/v3/about') return J({ user: { emailAddress: 'me@x.com' } });
    let mm;
    if (path.startsWith('/upload/session/')) {
      // Google's resumable protocol: pieces with Content-Range, 308 + Range while incomplete, the file only when all bytes are in
      const sid = path.split('/').pop(), ses = D.sessions[sid]; D.puts++;
      if (D.crash) return r.abort('connectionreset');            // the phone lost signal mid-upload: nothing is committed
      const cr = (req.headers()['content-range'] || ''), m1 = cr.match(/bytes (\d+)-(\d+)\/(\d+)/), m2 = cr.match(/bytes \*\/(\d+)/);
      ses.parts = ses.parts || []; ses.got = ses.got || 0;
      const R308 = () => r.fulfill({ status: 308, headers: Object.assign({}, H, ses.got ? { range: 'bytes=0-' + (ses.got - 1) } : {}), body: '' });
      const finish = () => { let f = ses.id ? D.files[ses.id] : null; const body = Buffer.concat(ses.parts);
        if (!f) { const id = 'F' + (++D.n); f = D.files[id] = Object.assign({ id, trashed: false, revisions: 0 }, ses.meta); } else if (ses.meta && ses.meta.name) f.name = ses.meta.name;
        f.content = body.toString('utf8'); f.size = body.length; f.revisions++; f.modifiedTime = new Date().toISOString(); ses.done = f.id;
        return J({ id: f.id, size: String(f.size), modifiedTime: f.modifiedTime }); };
      if (m2 && !m1) { const total = +m2[1]; if (ses.done) return J({ id: ses.done, size: String(total) }); return ses.got === total && total > 0 ? finish() : R308(); }
      if (!m1) { ses.parts = [req.postDataBuffer() || Buffer.alloc(0)]; ses.got = ses.parts[0].length; return finish(); } // a plain single PUT
      const a = +m1[1], total = +m1[3];
      if (D.dropAt != null && a >= D.dropAt) { D.dropAt = null; D.drops = (D.drops || 0) + 1; return r.abort('connectionreset'); } // signal lost once, mid-file
      D.chunks = (D.chunks || 0) + 1;
      if (a === ses.got) { const buf = req.postDataBuffer() || Buffer.alloc(0); ses.parts.push(buf); ses.got += buf.length; }
      return ses.got >= total ? finish() : R308();
    }
    if ((mm = path.match(/^\/upload\/drive\/v3\/files(?:\/([^/]+))?$/))) {
      const id = mm[1] || null; if (id && (!D.files[id] || D.files[id].trashed)) return J({ error: { message: 'File not found' } }, 404);
      const sid = 'S' + (++D.n); D.sessions[sid] = { id, meta: JSON.parse(req.postData() || '{}') };
      return r.fulfill({ status: 200, headers: Object.assign({}, H, { location: 'https://www.googleapis.com/upload/session/' + sid }), body: '' });
    }
    if ((mm = path.match(/^\/drive\/v3\/files\/([^/]+)$/))) {
      const f = D.files[mm[1]]; if (!f) return J({ error: { message: 'File not found' } }, 404);
      if (m === 'DELETE') { delete D.files[mm[1]]; return r.fulfill({ status: 204, headers: H, body: '' }); }
      if (u.searchParams.get('alt') === 'media') return r.fulfill({ status: 200, headers: H, body: f.content || '' });
      if (m === 'PATCH') { const ap = u.searchParams.get('addParents'), rp = u.searchParams.get('removeParents'); f.parents = f.parents || []; if (rp) f.parents = f.parents.filter(x => !rp.split(',').includes(x)); if (ap) f.parents.push(ap); try { Object.assign(f, JSON.parse(req.postData() || '{}')); } catch (e) {} D.patches = (D.patches || 0) + 1; }
      return J({ id: f.id, name: f.name, trashed: !!f.trashed, size: f.size, modifiedTime: f.modifiedTime, parents: f.parents || [] });
    }
    if (path === '/drive/v3/files' && m === 'POST') { const meta = JSON.parse(req.postData() || '{}'), id = 'F' + (++D.n); D.files[id] = Object.assign({ id, trashed: false, modifiedTime: new Date().toISOString() }, meta); return J({ id, name: meta.name }); }
    if (/^\/drive\/v3\/files\/[^/]+\/permissions$/.test(path)) return J({ permissions: [] });
    if (path === '/drive/v3/files' && m === 'GET') {
      const q = u.searchParams.get('q') || ''; const v = (q.match(/value='([^']*)'/) || [])[1]; let L;
      const inP = q.match(/'([^']+)' in parents/);
      if (q.startsWith('sharedWithMe')) L = [];
      else if (inP) L = live().filter(f => (f.parents || (inP[1] === 'root' && f.mimeType ? ['root'] : [])).includes(inP[1]) && (!q.includes("mimeType='application/vnd.google-apps.folder'") || f.mimeType === 'application/vnd.google-apps.folder'));
      else if (q.includes("name contains 'homebudget-profile'")) L = live().filter(f => f.mimeType !== 'application/vnd.google-apps.folder' && ((f.appProperties && (f.appProperties.hbBackup || f.appProperties.hbCopy)) || /homebudget-profile|HomeBudget backup/.test(f.name || '')));
      else L = live().filter(f => f.appProperties && f.appProperties.hbBackup && (q.includes("value!=''") || f.appProperties.hbBackup === v));
      L.sort((a, b) => (b.modifiedTime || '').localeCompare(a.modifiedTime || ''));
      return J({ files: L.map(f => ({ id: f.id, name: f.name, modifiedTime: f.modifiedTime || new Date().toISOString(), size: f.size, appProperties: f.appProperties, parents: f.parents })) });
    }
    return J({ error: { message: 'unhandled ' + m + ' ' + path } }, 404);
  });
}
const TOK = () => JSON.stringify({ t: 'TOK', exp: Date.now() + 36e5, sc: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file' });

async function newPage(b, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 412, height: 915 }, hasTouch: true, isMobile: true, acceptDownloads: true });
  await ctx.addInitScript(() => { window.GD_TEST = true; });
  await driveRoute(ctx);
  await ctx.route('https://accounts.google.com/**', r => r.fulfill({ status: 200, body: 'google sign-in' }));
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) p.errs.push(m.text()); });
  return { ctx, p };
}
async function loadProfile(p, file) {
  await p.goto(U); await p.waitForTimeout(800);
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  await p.setInputFiles('input[data-chg=restore]', file);
  await p.waitForSelector('.dlgbox', { timeout: 20000 }); await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(3500);
  await p.reload(); await p.waitForTimeout(2500);
}
const waitIdle = p => p.waitForFunction(() => !BK.busy, null, { timeout: 60000 });

(async () => {
  const b = await chromium.launch();
  // ============ 1. setup on Google Drive, with PDFs ============
  let { ctx, p } = await newPage(b);
  await loadProfile(p, DATA + '/p2.json');
  await p.evaluate(tok => { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x.apps.googleusercontent.com', folder: { id: 'stmt', name: 'statements' } })); localStorage.setItem('hb-gdtok', tok); localStorage.setItem('hb-device', 'Carlos Pixel 10'); }, TOK());
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(400);
  R.setupOptions = await p.$$eval('select[data-chg=bkto] option', o => o.map(x => x.textContent));
  await p.selectOption('select[data-chg=bkto]', 'drive'); await p.waitForTimeout(200);
  await p.selectOption('select[data-chg=bkpdf]', '1'); await p.waitForTimeout(200);
  const card0 = await p.$('#s-data'); await card0.scrollIntoViewIfNeeded(); await card0.screenshot({ path: SHOTS + '/bk-1-setup.png' });
  await p.click('[data-act=bkstart]'); await p.waitForTimeout(500); await waitIdle(p); await p.waitForTimeout(300);
  let cfg = await p.evaluate(() => bkCfg());
  const L1 = live().filter(f => f.appProperties);
  const pdfCount = await p.evaluate(() => new Set(S.files.map(f => f.blob || f.id)).size);
  const blobCount = await p.evaluate(async () => { let n = 0; for (const k of new Set(S.files.map(f => f.blob || f.id))) if (await blobGet(k)) n++; return n; });
  let parsed = L1[0] && JSON.parse(L1[0].content);
  ok('1 setup: one backup file in Drive', L1.length === 1, L1.map(f => f.name));
  ok('1 setup: in the one HomeBudget folder', L1[0] && D.files[L1[0].parents[0]] && D.files[L1[0].parents[0]].name === 'HomeBudget', L1[0] && D.files[L1[0].parents[0]]);
  ok('1 setup: named per device', L1[0] && L1[0].name === 'HomeBudget backup - Carlos Pixel 10.json', L1[0] && L1[0].name);
  ok('1 setup: holds all data', parsed && parsed.state.txns.length === (await p.evaluate(() => S.txns.length)) && parsed.state.accounts.length === (await p.evaluate(() => S.accounts.length)));
  ok('1 setup: holds every PDF on this device', parsed && parsed.files.length === blobCount && parsed.pdfs === true, { inFile: parsed && parsed.files.length, onDevice: blobCount, listed: pdfCount });
  ok('1 setup: says what is not included', parsed && parsed.notIncluded.some(x => /SimpleFIN/.test(x)));
  ok('1 setup: settings included (Google client id)', parsed && parsed.settings['hb-gd'].cid === 'x.apps.googleusercontent.com');
  ok('1 setup: last backup shown', !!cfg.at && /Backed up today/.test(await p.$eval('#s-data', e => e.innerText)));
  R.sizeMB = (L1[0].size / 1e6).toFixed(1);
  await (await p.$('#s-data')).screenshot({ path: SHOTS + '/bk-2-on.png' });

  // ============ 2. overwrite stays one file ============
  let puts = D.puts;
  await p.evaluate(() => bkRun(false)); await waitIdle(p);
  ok('2 nothing changed: skipped (no upload)', D.puts === puts, { before: puts, after: D.puts });
  await p.evaluate(() => { S.txns[0].nick = 'changed for test'; save(); }); await p.waitForTimeout(400);
  const timer = await p.evaluate(() => !!BK.timer);
  ok('2 a change schedules a backup', timer);
  await p.evaluate(() => bkRun(false)); await waitIdle(p);
  await p.click('[data-act=bknow]'); await p.waitForSelector('#dlgInput'); R.bknowName = await p.$eval('#dlgInput', e => e.value); await p.click('#dlgOk'); await p.waitForTimeout(300); await waitIdle(p);
  await p.evaluate(() => { S.txns[1].nick = 'second change'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  const L2 = live().filter(f => f.appProperties);
  ok('2 after 3 more saves: still one file', L2.length === 1 && L2[0].id === L1[0].id, L2.map(f => f.id));
  ok('2 the file was updated in place', L2[0].revisions >= 4, L2[0].revisions);
  ok('2 newest change is in it', JSON.parse(L2[0].content).state.txns[1].nick === 'second change');
  // reinstall-style: the app forgot the file id, but finds its own file instead of making a second one
  await p.evaluate(() => bkSet({ fileId: undefined, hash: undefined })); await p.evaluate(() => bkRun(true)); await waitIdle(p);
  ok('2 forgot the file id: found it, still one file', live().filter(f => f.appProperties).length === 1);
  // a stray second copy (e.g. from an old crash) gets cleaned up
  const dev = (await p.evaluate(() => bkCfg())).dev;
  D.files['STRAY'] = { id: 'STRAY', name: 'HomeBudget backup - Carlos Pixel 10.json', parents: L1[0].parents, appProperties: { hbBackup: dev }, content: '{}', size: 2, trashed: false, modifiedTime: '2020-01-01T00:00:00Z' };
  await p.evaluate(() => bkSet({ fileId: undefined, hash: undefined })); await p.evaluate(() => bkRun(true)); await waitIdle(p);
  ok('2 a stray second copy is removed', live().filter(f => f.appProperties).length === 1 && !D.files['STRAY']);

  // ============ 3. crash mid-save ============
  const before = live().filter(f => f.appProperties)[0], beforeContent = before.content;
  D.crash = true;
  await p.evaluate(() => { S.txns[2].nick = 'never saved'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  cfg = await p.evaluate(() => bkCfg());
  const afterCrash = live().filter(f => f.appProperties);
  ok('3 crash: old backup untouched', afterCrash.length === 1 && afterCrash[0].content === beforeContent);
  ok('3 crash: still a valid backup', !!JSON.parse(afterCrash[0].content).state);
  ok('3 crash: error recorded, not silent', cfg.err && cfg.err.kind === 'write', cfg.err);
  ok('3 crash: shown in the ! messages', (await p.evaluate(() => notesList().map(n => n.id))).includes('bkerr'));
  ok('3 crash: retry scheduled', await p.evaluate(() => !!BK.timer));
  D.crash = false;
  await p.evaluate(() => bkRun(false)); await waitIdle(p);
  cfg = await p.evaluate(() => bkCfg());
  ok('3 after the crash: next backup succeeds, error cleared', !cfg.err && JSON.parse(live().filter(f => f.appProperties)[0].content).state.txns[2].nick === 'never saved');

  // ============ 3b. signal drops halfway through a big upload: it resumes where it stopped ============
  D.chunks = 0; D.drops = 0; D.dropAt = 600 * 1024;
  await p.evaluate(() => { S.txns[3].nick = 'resumed'; save(); bkSet({ hash: undefined }); }); await p.evaluate(() => bkRun(true)); await waitIdle(p);
  cfg = await p.evaluate(() => bkCfg());
  const rb = live().filter(f => f.appProperties)[0];
  ok('3b drop mid-upload: resumed and finished', !cfg.err && D.drops === 1 && D.chunks > 2 && JSON.parse(rb.content).state.txns[3].nick === 'resumed', { err: cfg.err, drops: D.drops, chunks: D.chunks, size: rb.size });
  ok('3b drop mid-upload: complete file, same size as sent', +rb.size === cfg.size, { stored: rb.size, sent: cfg.size });
  ok('3b drop mid-upload: logged as resumed', (await p.evaluate(() => DL.buf.some(x => /resuming/.test(x.m)))));
  // the error message is plain English, not "Backup failed: Backup failed: Failed to fetch"
  D.crash = true; await p.evaluate(() => { S.txns[3].nick = 'x2'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p); D.crash = false;
  cfg = await p.evaluate(() => bkCfg());
  ok('3b lost signal: clear message', cfg.err && /connection dropped/.test(cfg.err.msg) && !/Backup failed/.test(cfg.err.msg), cfg.err);
  await p.evaluate(() => bkRun(false)); await waitIdle(p);

  // ============ 4. location lost ============
  const fid = (await p.evaluate(() => bkCfg())).fileId; D.files[fid].trashed = true;
  await p.evaluate(() => { S.txns[3].nick = 'after delete'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  cfg = await p.evaluate(() => bkCfg());
  ok('4 lost: error says the file was deleted', cfg.err && cfg.err.kind === 'lost' && /deleted|trash/.test(cfg.err.msg), cfg.err);
  ok('4 lost: no new file made behind your back', live().filter(f => f.appProperties).length === 0);
  const notes = await p.evaluate(() => notesList().filter(n => n.id === 'bkerr').map(n => [n.lvl, n.txt, n.lbl]));
  ok('4 lost: red message in ! with Fix', notes.length && notes[0][0] === 'bad' && notes[0][2] === 'Fix', notes);
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  const c4 = await p.$('#s-data'); await c4.scrollIntoViewIfNeeded(); await c4.screenshot({ path: SHOTS + '/bk-3-lost.png' });
  ok('4 lost: card offers "Save a new one there" and "Pick a new location"', (await p.$('[data-act=bkagain]')) && (await p.$('#s-data [data-act=bkchange]')));
  await p.click('[data-act=bkagain]'); await p.waitForTimeout(300); await waitIdle(p);
  ok('4 lost: saved again, one file', live().filter(f => f.appProperties).length === 1 && !(await p.evaluate(() => bkCfg().err)));
  // folder deleted too
  const c5 = await p.evaluate(() => bkCfg()); D.files[c5.folderId].trashed = true; D.files[c5.fileId].trashed = true;
  await p.evaluate(() => bkRun(true)); await waitIdle(p);
  ok('4 folder deleted: reported as lost', (await p.evaluate(() => bkCfg().err || {})).kind === 'lost');
  await p.evaluate(() => ACT.bkagain()); await waitIdle(p);
  ok('4 folder deleted: new folder + one file after "Save a new one"', live().filter(f => f.appProperties).length === 1);
  // Google sign-in expired: waiting, not silent
  await p.evaluate(() => localStorage.setItem('hb-gdtok', JSON.stringify({ t: 'old', exp: Date.now() - 1 })));
  await p.evaluate(() => { S.txns[4].nick = 'token gone'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  const nt = await p.evaluate(() => notesList().filter(n => n.id === 'bkerr').map(n => n.txt + ' / ' + n.lbl));
  ok('4 sign-in expired: ! says "sign in to Google"', nt.length && /sign in to Google/.test(nt[0]), nt);
  await p.evaluate(tok => localStorage.setItem('hb-gdtok', tok), TOK());
  await p.evaluate(() => bkRun(false)); await waitIdle(p);
  ok('4 signed in again: backed up, message gone', !(await p.evaluate(() => bkCfg().err)) && !(await p.evaluate(() => notesList().some(n => n.id === 'bkerr'))));
  const finalBackup = live().filter(f => f.appProperties)[0];
  fs.writeFileSync(SHOTS + '/bk-file.json', finalBackup.content);
  const srcCounts = await p.evaluate(() => ({ t: S.txns.length, a: S.accounts.length, f: S.files.length, ids: new Set(S.txns.map(t => t.id)).size }));
  R.errorsPhone1 = p.errs.slice(0, 5);
  await ctx.close();

  // ============ 5. restore on a fresh install ============
  ({ ctx, p } = await newPage(b));
  await p.goto(U); await p.waitForTimeout(1200);
  ok('5 fresh install: welcome screen offers "Restore a backup"', /Restore a backup/.test(await p.evaluate(() => document.body.innerText)));
  await p.setInputFiles('input[data-chg=restore]', SHOTS + '/bk-file.json');
  await p.waitForSelector('.dlgbox'); R.restoreDialog = await p.$eval('.dlgbox p', e => e.textContent);
  await (await p.$('.dlgbox')).screenshot({ path: SHOTS + '/bk-4-restore.png' });
  await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(4000); await p.reload(); await p.waitForTimeout(2500);
  let got = await p.evaluate(async () => { let n = 0; for (const k of new Set(S.files.map(f => f.blob || f.id))) if (await blobGet(k)) n++; return { t: S.txns.length, a: S.accounts.length, f: S.files.length, blobs: n, ids: new Set(S.txns.map(t => t.id)).size, nick: S.txns[4].nick, cid: gdCfg().cid }; });
  ok('5 fresh install: all transactions and accounts back', got.t === srcCounts.t && got.a === srcCounts.a, { got, srcCounts });
  ok('5 fresh install: no duplicates', got.ids === got.t);
  ok('5 fresh install: statement PDFs back', got.blobs === JSON.parse(finalBackup.content).files.length && got.blobs > 0, got);
  ok('5 fresh install: latest change included', got.nick === 'token gone');
  ok('5 fresh install: settings back (Google client id)', got.cid === 'x.apps.googleusercontent.com');
  // restoring the same backup again doesn't double anything
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  await p.setInputFiles('#s-profile input[data-chg=restore]', SHOTS + '/bk-file.json'); await p.waitForSelector('.dlgbox'); await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(3500);
  got = await p.evaluate(() => ({ t: S.txns.length, ids: new Set(S.txns.map(t => t.id)).size }));
  ok('5 restored twice: still no duplicates', got.t === srcCounts.t && got.ids === got.t, got);
  // restore from Google Drive on a fresh install (after entering the client id)
  await ctx.close(); ({ ctx, p } = await newPage(b));
  await p.goto(U); await p.waitForTimeout(800);
  await p.evaluate(tok => { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x.apps.googleusercontent.com' })); localStorage.setItem('hb-gdtok', tok); }, TOK());
  await p.evaluate(() => ACT.bkfind()); await p.waitForSelector('.dlgbox'); R.findList = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent));
  await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForSelector('.dlgbox p:has-text("Restore this backup")', { timeout: 20000 }); await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(4000);
  got = await p.evaluate(() => ({ t: S.txns.length, a: S.accounts.length }));
  ok('5 fresh install: "Restore from Google Drive" finds and restores it', got.t === srcCounts.t && got.a === srcCounts.a, got);
  R.errorsFresh = p.errs.slice(0, 5);
  await ctx.close();

  // ============ 6. this phone, without PDFs ============
  ({ ctx, p } = await newPage(b));
  await loadProfile(p, DATA + '/p2.json');
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  R.optionsNoDrive = await p.$$eval('select[data-chg=bkto] option', o => o.map(x => x.textContent));
  await p.selectOption('select[data-chg=bkto]', 'device'); await p.selectOption('select[data-chg=bkpdf]', '0'); await p.waitForTimeout(200);
  await p.click('[data-act=bkstart]'); await p.waitForTimeout(500); await waitIdle(p);
  let dv = await p.evaluate(async () => { const x = await BKIO.get('backup'); const o = JSON.parse(x.text); return { size: x.size, files: o.files.length, pdfs: o.pdfs, t: o.state.txns.length, not: o.notIncluded }; });
  ok('6 phone: backup stored on the phone without PDFs', dv.files === 0 && dv.pdfs === false && dv.not.includes('statement PDFs'), dv);
  // a failed write keeps the old copy
  const old = await p.evaluate(async () => (await BKIO.get('backup')).text.length);
  await p.evaluate(() => { window.__kvSet = BKIO.set; BKIO.set = async () => false; S.txns[0].nick = 'x'; save(); });
  await p.evaluate(() => bkRun(false)); await waitIdle(p);
  ok('6 phone: failed write reported, old copy kept', (await p.evaluate(() => (bkCfg().err || {}).kind)) === 'write' && (await p.evaluate(async () => (await BKIO.get('backup')).text.length)) === old);
  await p.evaluate(() => { BKIO.set = window.__kvSet; }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  // restore from the phone copy keeps this phone's PDFs
  const pdfsBefore = await p.evaluate(async () => { let n = 0; for (const k of new Set(S.files.map(f => f.blob || f.id))) if (await blobGet(k)) n++; return n; });
  await p.evaluate(() => { S.txns = S.txns.slice(0, 10); save(); });
  await p.evaluate(() => ACT.bkrestore()); await p.waitForSelector('#dlgSel'); R.restoreChoices = await p.$$eval('#dlgSel option', o => o.map(x => x.textContent)); await p.click('#dlgOk'); await p.waitForSelector('.dlgbox p:has-text("Restore this backup")'); R.phoneRestoreDialog = await p.$eval('.dlgbox p', e => e.textContent);
  await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(3000);
  const pr = await p.evaluate(async () => { let n = 0; for (const k of new Set(S.files.map(f => f.blob || f.id))) if (await blobGet(k)) n++; return { t: S.txns.length, blobs: n }; });
  ok('6 phone: restore brings all transactions back', pr.t === dv.t, pr);
  ok('6 phone: PDFs already on the phone are kept', pr.blobs === pdfsBefore && pdfsBefore > 0, { pr, pdfsBefore });
  R.errorsPhone2 = p.errs.slice(0, 5);
  await ctx.close();

  // ============ 7. a picked file (computer) ============
  ({ ctx, p } = await newPage(b, { width: 1280, height: 900 }));
  await ctx.addInitScript(() => {
    window.__F = { content: null, writes: 0, perm: 'granted', fail: false, gone: false };
    window.showSaveFilePicker = async () => ({ name: 'HomeBudget backup.json', kind: 'file',
      queryPermission: async () => window.__F.perm, requestPermission: async () => (window.__F.perm = 'granted'),
      getFile: async () => { if (window.__F.gone) { const e = new Error('gone'); e.name = 'NotFoundError'; throw e; } return new Blob([window.__F.content || '']); },
      createWritable: async () => { if (window.__F.gone) { const e = new Error('gone'); e.name = 'NotFoundError'; throw e; } let buf = null; return { write: async b => { if (window.__F.fail) throw new Error('disk full'); buf = await b.text(); }, close: async () => { window.__F.content = buf; window.__F.writes++; }, abort: async () => { buf = null; } }; } });
  });
  await loadProfile(p, DATA + '/p1.json');
  // the handle can't be cloned into IndexedDB in this test, so keep it in memory for the run
  await p.evaluate(() => { const g = BKIO.get, s2 = BKIO.set; let H = null; BKIO.get = async k => k === 'bk-handle' ? H : g(k); BKIO.set = async (k, v) => k === 'bk-handle' ? (H = v, true) : s2(k, v); });
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  R.optionsDesktop = await p.$$eval('select[data-chg=bkto] option', o => o.map(x => x.textContent));
  await p.selectOption('select[data-chg=bkto]', 'file'); await p.waitForTimeout(200); await p.click('[data-act=bkstart]'); await p.waitForTimeout(500); await waitIdle(p);
  let F = await p.evaluate(() => ({ writes: __F.writes, ok: !!__F.content && JSON.parse(__F.content).state.txns.length === S.txns.length }));
  ok('7 file: written and complete', F.writes === 1 && F.ok, F);
  const goodLen = await p.evaluate(() => __F.content.length);
  await p.evaluate(() => { __F.fail = true; S.txns[0].nick = 'y'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  ok('7 file: failed write keeps the old file whole', (await p.evaluate(() => __F.content.length)) === goodLen && (await p.evaluate(() => (bkCfg().err || {}).kind)) === 'write');
  await p.evaluate(() => { __F.fail = false; __F.perm = 'prompt'; }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  ok('7 file: permission needed again → asks, not silent', (await p.evaluate(() => (bkCfg().err || {}).kind)) === 'auth');
  await p.evaluate(() => bkRun(true)); await waitIdle(p);
  ok('7 file: "Allow and back up" works', !(await p.evaluate(() => bkCfg().err)) && (await p.evaluate(() => __F.writes)) === 2);
  await p.evaluate(() => { __F.gone = true; S.txns[0].nick = 'z'; save(); }); await p.evaluate(() => bkRun(false)); await waitIdle(p);
  ok('7 file: file moved/deleted → reported as lost', (await p.evaluate(() => (bkCfg().err || {}).kind)) === 'lost');
  R.errorsDesktop = p.errs.slice(0, 5);
  await ctx.close();

  console.log(JSON.stringify(R, null, 1));
  console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL BACKUP TESTS PASSED');
  await b.close();
})().catch(e => { console.error('CRASH', e); process.exit(1); });
