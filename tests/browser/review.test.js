// Review queue + tags. Demo data, no profile needed. Run with the server up: node review.test.js
const { APP } = require('./lib.js');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
  const ctx = await b.newContext({ viewport: { width: 375, height: 746 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await p.waitForTimeout(700); await p.click('[data-act=demo]'); await p.waitForTimeout(1200);
  // first run: history is not queued, only uncategorized rows and anything newer
  const q0 = await p.evaluate(() => { rvQueue(); return { base: S.rvBase, n: rvQueue().length, unc: S.txns.filter(t => t.cat === 'Uncategorized').length }; });
  ok(q0.n === q0.unc, 'queue is exactly the uncategorized rows (' + q0.n + '/' + q0.unc + ')');
  // add three new rows: one uncategorized, two categorized
  await p.evaluate(() => { const d = '9999-12-30'; S.txns.push({ id: 'r1', date: d, desc: 'NEW SHOP 123', amount: -12.5, cat: 'Uncategorized', acct: S.accounts[0].id }, { id: 'r2', date: d, desc: 'KROGER #555', amount: -40, cat: 'Groceries', acct: S.accounts[0].id }, { id: 'r3', date: d, desc: 'MYSTERY', amount: -5, cat: 'Uncategorized', acct: S.accounts[0].id }); save(); UI.tab = 'txns'; render(); });
  await p.waitForTimeout(300);
  const n1 = await p.evaluate(() => rvQueue().length);
  ok(n1 === q0.n + 2, 'only uncategorized rows join the queue (' + q0.n + ' → ' + n1 + ')');
  ok(await p.evaluate(() => !rvQueue().some(t => t.id === 'r2')), 'categorized rows are not queued');
  ok(await p.$('.rvban'), 'Activity shows the "to review" button');
  await p.click('.rvban'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.getElementById('dlg').classList.contains('show') && !!document.querySelector('.rvq')), 'review opens');
  // work through the queue: categorize uncategorized ones, approve the rest
  for (let i = 0; i < 40; i++) {
    const st = await p.evaluate(() => { const t = rvQueue()[0]; return t ? { id: t.id, cat: t.cat } : null; });
    if (!st) break;
    if (st.cat === 'Uncategorized') { await p.click('.rvg .cgc:not([data-act=rvmore])'); }
    else await p.click('[data-act=rvok]');
    await p.waitForTimeout(120);
  }
  const done = await p.evaluate(() => ({ left: rvQueue().length, r1: S.txns.find(t => t.id === 'r1'), r2: S.txns.find(t => t.id === 'r2'), title: (document.querySelector('.rvq h3') || {}).textContent }));
  ok(done.left === 0, 'queue empties (' + done.left + ' left)');
  ok(done.r1.cat !== 'Uncategorized' && done.r1.rv, 'tapping a category sets it and marks reviewed');
  ok(done.r2.cat === 'Groceries', 'categorized row left alone');
  ok(/caught up/i.test(done.title || ''), 'shows "All caught up" at the end');
  // skip: stays in the queue next time
  await p.evaluate(() => { S.txns.push({ id: 'r4', date: '9999-12-31', desc: 'LATER', amount: -3, cat: 'Uncategorized', acct: S.accounts[0].id }); save(); ACT.rvstart(); });
  await p.click('[data-act=rvskip]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !S.txns.find(t => t.id === 'r4').rv), 'Skip leaves the row unreviewed');
  await p.evaluate(() => ACT.bdclose());
  // tags: add in the popup, show on the row, find with #tag
  await p.evaluate(() => { UI.tab = 'txns'; UI.filters.q = ''; render(); });
  await p.waitForTimeout(300);
  await p.click('[data-act=txedit]'); await p.waitForTimeout(400);
  await p.fill('#txTags', 'Vacation, #gig , vacation'); await p.click('[data-act=txsave]'); await p.waitForTimeout(400);
  const tg = await p.evaluate(() => S.txns.find(t => t.tags) && S.txns.find(t => t.tags).tags);
  ok(JSON.stringify(tg) === '["vacation","gig"]', 'tags saved tidy and without repeats: ' + JSON.stringify(tg));
  ok(await p.evaluate(() => !!document.querySelector('.tg')), 'tags show on the row');
  await p.fill('input[data-inp=q]', '#gig'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => (document.querySelector('#fCount') || {}).textContent.trim().startsWith('1 ')), 'search "#gig" finds the tagged row: ' + await p.evaluate(() => (document.querySelector('#fCount') || {}).textContent));
  errs.forEach(e => fails.push('page error: ' + e));
  await b.close();
  if (fails.length) { console.log(fails.join('\n')); console.log('REVIEW TEST FAILED'); process.exit(1); }
  console.log('REVIEW TEST PASSED');
})();
