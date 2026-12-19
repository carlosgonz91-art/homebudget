const { APP, DATA, SHOTS, need } = require('./lib.js');
need('real.json');
// finds text that wraps onto a short last line (1-3 words), and text cut off inside its box, on every tab at Pixel 10 width
const { chromium } = require('playwright');
const { driveRoute, TOK } = require('./fake-drive.js');
const SCAN = () => {
  const out = []; const seen = new Set();
  const vis = el => { const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const blockish = el => { const d = getComputedStyle(el).display; return !/^inline($|-block)?$/.test(d) || el.matches('button,.btn,label,select,option'); };
  const all = [...document.querySelectorAll('main *, .dlgbox *, header *, nav *')];
  for (const el of all) {
    if (!vis(el) || el.closest('details:not([open]) > :not(summary)') || el.closest('svg,canvas,select,.chart,.spark')) continue;
    if (!blockish(el)) continue;
    // leaf block: no block children with text
    if ([...el.children].some(c => blockish(c) && c.textContent.trim())) continue;
    const text = el.innerText.replace(/\s+/g, ' ').trim(); if (!text || text.length < 3) continue;
    // words and their line positions
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const words = []; let n;
    while ((n = tw.nextNode())) { const t = n.textContent; const re = /\S+/g; let m; while ((m = re.exec(t))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const rc = [...r.getClientRects()].filter(x => x.width > 0); if (rc.length) words.push({ w: m[0], top: Math.round(rc[rc.length - 1].top) }); } }
    if (words.length < 2) continue;
    const lines = []; for (const w of words) { const L = lines[lines.length - 1]; if (L && Math.abs(L.top - w.top) < 6) L.n++; else lines.push({ top: w.top, n: 1, first: w.w }); }
    const cut = el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible';
    const last = lines[lines.length - 1];
    if ((lines.length >= 2 && last.n <= 3) || cut) {
      const key = text.slice(0, 60); if (seen.has(key)) continue; seen.add(key);
      out.push({ tag: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').slice(0, 2).join('.') : ''), lines: lines.length, lastWords: last.n, cut, text: text.slice(0, 110) });
    }
  }
  return out;
};
(async () => {
  const b = await chromium.launch();
  const width = +(process.argv[2] || 412);
  const ctx = await b.newContext({ viewport: { width, height: 915 }, deviceScaleFactor: 2.6, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.GD_TEST = true; });
  await driveRoute(ctx);
  const p = await ctx.newPage();
  await p.goto(APP); await p.waitForTimeout(800);
  await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
  await p.setInputFiles('#s-profile input[data-chg=restore]', DATA + '/real.json'); await p.waitForSelector('.dlgbox'); await p.click('#dlgOk'); await p.waitForTimeout(3500);
  await p.evaluate(async t => { localStorage.setItem('hb-gd', JSON.stringify({ cid: 'x', folder: { id: 'f', name: 'Statements' }, count: 123, last: Date.now() - 9 * 36e5, logs: { id: 'L', name: 'Budget logs', shared: ['hannah@example.com'] } }));
    localStorage.setItem('hb-gdtok', t); localStorage.setItem('hb-bk', JSON.stringify({ on: true, to: 'drive', pdfs: true, at: Date.now() - 600000, size: 43.7e6, folderId: 'L', fileId: 'X' })); localStorage.setItem('hb-device', 'Carlos Pixel 10');
    await kvSet('simplefin', 'https://u:p@beta-bridge.simplefin.org/simplefin'); await kvSet('simplefin-last', Math.floor(Date.now() / 1000) - 3600); S.lastBackup = Date.now() - 864e5; save(); }, TOK());
  await p.reload(); await p.waitForTimeout(2500);
  const res = {};
  for (const tab of ['dash', 'budgets', 'txns', 'invest', 'audit', 'settings']) {
    await p.evaluate(t => { UI.tab = t; render(); window.scrollTo(0, 0); }, tab); await p.waitForTimeout(900);
    res[tab] = await p.evaluate(SCAN);
  }
  // open every (i) on settings too
  await p.evaluate(() => { document.querySelectorAll('details').forEach(d => d.open = true); }); await p.waitForTimeout(300);
  res['settings-open'] = await p.evaluate(SCAN);
  // a few dialogs
  for (const [nm, fn] of [['bknow', () => ACT.bknow()], ['outask', () => outAsk('profile')], ['restore', () => ACT.bkrestore()], ['clearall', () => ACT.clearall()]]) {
    await p.evaluate(fn); await p.waitForTimeout(400); res['dlg-' + nm] = await p.evaluate(SCAN); await p.evaluate(() => { const n = document.getElementById('dlgNo'); n && n.click(); }); await p.waitForTimeout(200);
  }
  let total = 0; for (const k in res) { total += res[k].length; console.log('== ' + k + ' (' + res[k].length + ')'); res[k].forEach(x => console.log('  ' + (x.cut ? 'CUT ' : '') + x.lines + 'L/' + x.lastWords + 'w ' + x.tag + ' | ' + x.text)); }
  console.log('TOTAL', total);
  await b.close();
})();
