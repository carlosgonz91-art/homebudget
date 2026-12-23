// Money check: every total the app shows must agree with the raw transactions.
// For each profile (real ones from data/, plus a built-in synthetic one with refunds, save-up budgets, excluded rows,
// uncategorized spending and an outlier), and for EVERY month in it, this:
//   1. works out spending, income, net and budget-left on its own from S.txns (not with the app's functions),
//   2. reads the numbers off the screen (Overview hero, donut, budgets; Budgets tab; Trends),
//   3. fails if any number disagrees, or if a list doesn't add up to its own total.
// Run with the server up: node money.check.js   (prints MONEY CHECK PASSED or the mismatches)
const fs = require('fs'), path = require('path');
const { APP, DATA, SHOTS } = require('./lib.js');
const { chromium } = require('playwright');

// ---- synthetic profile: tricky cases the real data may not have (no household data, safe for a public repo) ----
function synthetic() {
  const acc = [{ id: 'c1', name: 'Test Checking', type: 'checking' }, { id: 'k1', name: 'Test Card', type: 'credit' }, { id: 'v1', name: 'Test 401k', type: 'brokerage' }];
  const tx = []; let n = 0; const add = (date, desc, amount, cat, acct, extra) => tx.push(Object.assign({ id: 's' + (n++), date, desc, amount, cat, acct: acct || 'c1' }, extra || {}));
  const today = new Date(), ym = (k) => { const d = new Date(today.getFullYear(), today.getMonth() - k, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  for (let k = 4; k >= 0; k--) {
    const m = ym(k), day = (d) => m + '-' + String(Math.min(d, k === 0 ? Math.max(1, today.getDate()) : 28)).padStart(2, '0');
    add(day(1), 'PAYROLL ACME', 3000, 'Income'); add(day(15), 'PAYROLL ACME', 3000, 'Income');
    add(day(2), 'INTEREST EARNED', 4.17, 'Interest');
    add(day(3), 'MORTGAGE CO', -2000, 'Housing'); add(day(8), 'CITY ELECTRIC', -(90 + k * 7), 'Bills & Utilities');
    add(day(5), 'KROGER', -143.27, 'Groceries', 'k1'); add(day(12), 'KROGER', -88.10, 'Groceries', 'k1');
    add(day(6), 'TACO SPOT', -23.45, 'Dining', 'k1');
    add(day(9), 'AMAZON.COM*2K4L9', -120.99, 'Shopping', 'k1'); add(day(10), 'AMAZON.COM REFUND', 150.00, 'Shopping', 'k1'); // refund > spend: negative category
    add(day(11), 'MYSTERY CHARGE', -41.00, 'Uncategorized', 'k1');
    add(day(4), 'TRANSFER TO SAVINGS', -500, 'Transfer'); add(day(4), 'CARD PAYMENT THANK YOU', 400, 'Transfer', 'k1');
    add(day(7), 'contribution', 250, 'Investing', 'v1');
    add(day(13), 'AIRLINE', -(k === 1 ? 900 : 0.01), 'Travel & Vacation', 'k1'); // save-up budget category
    add(day(14), 'HOA PAYMENT', k % 3 === 0 ? -300 : -0.01, 'HOA', 'c1');
    add(day(16), 'SPLIT DINNER (friend paid me back)', -60, 'Dining', 'k1', { excl: true }); // left out of spending
    add(day(17), 'WORK TRAVEL', -75, 'Work reimbursement', 'k1');
    if (k === 0) add(day(1), 'BIG ONE-OFF REFUND', 25000, 'Uncategorized', 'c1'); // outlier
  }
  const first = ym(4) ;
  return { accounts: acc, txns: tx, customCats: ['HOA'], catGroup: { HOA: 'Home & Bills' },
    budgets: { Groceries: { [first]: 300 }, Dining: { [first]: 100 }, Housing: { [first]: 2000 }, 'Bills & Utilities': { [first]: 120 }, Shopping: { [first]: 50 }, 'Travel & Vacation': { [first]: 200 }, HOA: { [first]: 100 }, Income: { [first]: 6000 } },
    rollover: { 'Travel & Vacation': true, HOA: true } };
}

const profiles = [];
for (const [tag, f] of [['carlos', 'real.json'], ['hannah', 'hprofile.json']]) if (fs.existsSync(path.join(DATA, f))) profiles.push([tag, path.join(DATA, f)]);
const sp = path.join(SHOTS, 'synthetic-money.json'); fs.writeFileSync(sp, JSON.stringify(synthetic())); profiles.push(['synthetic', sp]);

(async () => {
  const b = await chromium.launch(); const fails = []; let checks = 0;
  for (const [tag, file] of profiles) {
    for (const vp of [{ width: 412, height: 915 }, { width: 375, height: 746 }]) {
      const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto(APP); await p.waitForTimeout(700);
      await p.evaluate(() => { UI.tab = 'settings'; render(); }); await p.waitForTimeout(300);
      await p.setInputFiles('input[data-chg=restore]', file);
      await p.waitForSelector('.dlgbox'); await p.click('.dlgbox .btn:not(.ghost)'); await p.waitForTimeout(2500);
      const res = await p.evaluate(async () => {
        const out = [], money = s => { if (s == null) return null; const t = String(s).replace(/[\s,]/g, ''), m = t.match(/([−-]?)\$?(\d+(?:\.\d+)?)(K)?/); if (!m) return null; let v = +m[2] * (m[3] ? 1000 : 1); return m[1] ? -v : v; };
        const EXCL = ['Transfer', 'Lending & paybacks', 'Work reimbursement', 'Investing'], INC = ['Income', 'Interest'];
        const bOf = (c, m) => { const x = (S.budgets || {})[c]; if (!x) return 0; let best = null; for (const k in x) if (k <= m && (best === null || k > best)) best = k; return best === null ? 0 : x[best]; };
        // independent totals for one month
        const calc = m => { let spend = 0, income = 0; const by = {}; for (const t of S.txns) { if (t.date.slice(0, 7) !== m || EXCL.includes(t.cat) || t.excl) continue; if (INC.includes(t.cat)) { income += t.amount; continue; } spend -= t.amount; by[t.cat] = (by[t.cat] || 0) - t.amount; } return { spend, income, by }; };
        const cats = [...new Set(S.txns.map(t => t.cat).concat(Object.keys(S.budgets || {})))].filter(c => !EXCL.includes(c) && !INC.includes(c));
        const left = (m, x) => { let planned = 0, saveSp = 0; for (const c of cats) { if ((S.rollover || {})[c]) { saveSp += x.by[c] || 0; continue; } const b = bOf(c, m); if (b > 0) planned += b; } return { planned, left: planned - (x.spend - saveSp) }; };
        const near = (name, got, want, tol) => { tol = tol == null ? 1 : tol; if (got == null || Math.abs(got - want) > tol) out.push({ name, got, want: Math.round(want * 100) / 100 }); return 1; };
        const months = [...new Set(S.txns.map(t => t.date.slice(0, 7)))].filter(m => m <= todayISO().slice(0, 7)).sort().reverse().slice(0, 14);
        let n = 0; const wait = () => new Promise(r => setTimeout(r, 30));
        for (const m of months) {
          const x = calc(m), L = left(m, x); UI.month = m; UI.tab = 'dash'; UI.wt = Object.assign(UI.wt || {}, { spend: 'cat' }); render(); await wait();
          const q = s => document.querySelector(s), tile = k => { const e = q('.hxt[data-k=' + k + '] b'); return e ? money(e.textContent) : null; };
          if (q('.hxt')) {
            n += near(m + ' hero income', tile('in'), x.income);
            n += near(m + ' hero spending', tile('out'), x.spend);
            const hn = q('.hxn'); n += near(m + ' hero net', hn ? money(hn.textContent) : null, x.income - x.spend);
            const lt = q('.hxt[data-k=left]'); if (L.planned > 0 && lt) { const lab = lt.querySelector('span').textContent, v = money(lt.querySelector('b').textContent) * (/Over/.test(lab) ? -1 : 1); n += near(m + ' hero budget left', v, L.left); }
          }
          const dv = q('.dn .dv'); if (dv) {
            n += near(m + ' donut center = spending', money(dv.textContent), x.spend);
            const rows = [...document.querySelectorAll('.dn .dl .lg b')].map(e => money(e.textContent)), sum = rows.reduce((a, v) => a + v, 0);
            n += near(m + ' donut rows add up to center', sum, money(dv.textContent), rows.length * 0.5 + 1);
          }
          const bw = document.querySelector('.bwt b'); if (bw && L.planned > 0) { const lab = bw.parentElement.textContent; n += near(m + ' overview budgets left', money(bw.textContent) * (/over/.test(lab) ? -1 : 1), L.left); }
          // People view: the rows add up to the month's spending
          if (!(S.people || []).length) { S.people = ['Test', 'Carlos', 'Hannah']; }
          UI.wt.spend = 'who'; render(); await wait();
          const wt = q('.whot b'); if (wt) { n += near(m + ' people: spent = spending', money(wt.textContent), x.spend); const pr = [...document.querySelectorAll('.whot ~ .cr .crh b')].map(e => money(e.textContent)); n += near(m + ' people rows add up', pr.reduce((a, v) => a + v, 0), x.spend, pr.length * 0.5 + 1); }
          UI.wt.spend = 'cat';
          // Month in review (finished months): income and spent match the transactions
          const mr = q('.mrev'); if (mr) { const st = [...mr.querySelectorAll('.stile')].map(e => [((e.querySelector('small')||{}).firstChild||{textContent:''}).textContent.trim(), money(e.querySelector('b').textContent)]); const g = k => (st.find(z => z[0] === k) || [])[1];
            n += near(m + ' review income', g('Income'), x.income); n += near(m + ' review spent', g('Spent'), x.spend); n += near(m + ' review saved/short', g('Saved') != null ? g('Saved') : -g('Short'), x.income - x.spend); }
          // Budgets tab
          UI.tab = 'budgets'; render(); await wait();
          const big = q('.big'); if (big && L.planned > 0) { const lab = (q('.bth') || big.previousElementSibling || {}).textContent || ''; n += near(m + ' budgets tab left', money(big.textContent) * (/Over/.test(lab) ? -1 : 1), L.left); }
          const ag = q('.agbig'); if (ag) { n += near(m + ' budgets month spending', money(ag.textContent), x.spend); const s2 = [...document.querySelectorAll('.agsum')].map(e => money(e.textContent)).reduce((a, v) => a + v, 0); n += near(m + ' month groups add up', s2, x.spend, 3); }
          const gh = [...document.querySelectorAll('.bgrp .ghd .sub')].map(e => money(e.textContent)).filter(v => v != null);
          if (gh.length && L.planned > 0) n += near(m + ' budget groups add up to spending', gh.reduce((a, v) => a + v, 0), x.spend, gh.length * 0.5 + 1);
        }
        // Trends: "+$X net over N months" = sum of each shown month's income minus spending
        UI.tab = 'dash'; UI.month = months[0]; render(); await wait();
        const tn = [...document.querySelectorAll('p,div,span')].find(e => /net over \d+ months?/.test(e.textContent) && e.children.length === 0);
        if (tn) { const k = +tn.textContent.match(/over (\d+)/)[1], ms = trendMonths().slice(-k); const want = ms.reduce((a, m) => { const y = calc(m); return a + y.income - y.spend; }, 0); n += near('trends net over ' + k + ' months', money(tn.textContent), want, 2); }
        // Gig income: this week and this year = the gig deposits, found on their own here
        const GRE = /door ?dash|dasher|instacart|maplebear|spark ?driver|walmart ?spark|\bspark\b|amazon ?flex|amzn ?flex|\bfavor\b|\buber\b|\blyft\b|grubhub|shipt|roadie|veho/i;
        const gig = S.txns.filter(t => t.amount > 0 && INC.includes(t.cat) && t.cat !== 'Interest' && !t.excl && GRE.test(t.desc));
        const gsec = document.querySelector('.gigc'); if (gsec) { const T = todayISO(), sun = new Date(Date.parse(T + 'T00:00:00Z') - new Date(T + 'T12:00:00').getDay() * 864e5).toISOString().slice(0, 10);
          const wk = gig.filter(t => t.date >= sun && t.date <= T).reduce((a, t) => a + t.amount, 0), yr = gig.filter(t => t.date.startsWith(T.slice(0, 4))).reduce((a, t) => a + t.amount, 0);
          const rd = () => [...document.querySelector('.gigc').querySelectorAll('.stile')].map(e => [((e.querySelector('small') || {}).firstChild || { textContent: '' }).textContent.trim(), money(e.querySelector('b').textContent)]);
          let tl2 = rd(); n += near('gig this week', (tl2.find(z => z[0] === 'Earned') || [])[1], wk);
          const pct = S.gigTax == null ? 25 : S.gigTax; n += near('gig tax set-aside', (tl2.find(z => z[0] === 'Taxes owed') || [])[1], wk * pct / 100);
          const bars = [...document.querySelectorAll('.gigc .gbc i')].length; n += near('gig week has 7 days', bars, 7, 0);
          UI.gigP = 'year'; render(); await wait(); tl2 = rd(); n += near('gig this year', (tl2.find(z => z[0] === 'Earned') || [])[1], yr);
          UI.gigP = 'week'; render(); await wait(); }
        // Cash flow: After = Cash now - Going out
        const cf = [...document.querySelectorAll('section')].find(e => /Cash flow/.test((e.querySelector('h2') || {}).textContent || ''));
        if (cf) { const v = [...cf.querySelectorAll('.stile')].map(e => [((e.querySelector('small')||{}).firstChild||{textContent:''}).textContent.trim(), money(e.querySelector('b').textContent)]), g = k => (v.find(z => z[0] === k) || [])[1]; n += near('cash flow: after = cash - going out', g('After'), g('Cash now') - g('Going out'), 1.5); }
        // Bills: Paid + Still due = This month
        const tl = [...document.querySelectorAll('.stiles .stile')].map(e => [((e.querySelector('small')||{}).firstChild||{textContent:''}).textContent.trim(), money(e.querySelector('b').textContent)]);
        const tv = k => (tl.find(x => x[0] === k) || [])[1];
        if (tv('This month') != null) n += near('bills: paid + still due = this month', tv('Paid') + tv('Still due'), tv('This month'), 1.5);
        // Accounts: net worth = assets - owed
        const nw = document.querySelector('.agnwv'), lg = [...document.querySelectorAll('.agleg b')].map(e => money(e.textContent));
        if (nw && lg.length === 2) n += near('net worth = assets - owed', money(nw.textContent), lg[0] - lg[1], 1.5);
        // Invest: total = positions + ready to invest = the mix rows
        UI.tab = 'invest'; UI.ivMode = 'inv'; render(); await wait();
        const it = document.querySelector('.invtot');
        if (it) { const T = money(it.textContent), st = [...document.querySelectorAll('.ivst > div')].map(e => [((e.querySelector('small')||{}).firstChild||{textContent:''}).textContent.trim(), money(e.querySelector('b').textContent)]), sv = k => (st.find(x => x[0] === k) || [])[1] || 0;
          n += near('invest total = positions + ready to invest', sv('In positions') + sv('Ready to invest'), T, 1.5);
          const mx = [...document.querySelectorAll('.ivml small')].map(e => money(e.textContent)); if (mx.length) n += near('invest mix adds up to total', mx.reduce((a, v) => a + v, 0), T, mx.length * 0.5 + 1); }
        return { out, n, months: months.length };
      });
      checks += res.n;
      res.out.forEach(o => fails.push(tag + ' @' + vp.width + 'px: ' + o.name + ': screen ' + o.got + ', transactions ' + o.want));
      errs.forEach(e => fails.push(tag + ' @' + vp.width + 'px: page error: ' + e));
      console.log(tag, vp.width + 'px', res.months + ' months', res.n + ' checks', res.out.length + ' mismatches');
      await ctx.close();
    }
  }
  await b.close();
  if (fails.length) { console.log(fails.slice(0, 60).join('\n')); console.log('MONEY CHECK FAILED (' + fails.length + ' of ' + checks + ')'); process.exit(1); }
  console.log('MONEY CHECK PASSED (' + checks + ' checks)');
})();
